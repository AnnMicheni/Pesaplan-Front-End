
import { initLayout } from "../components/layout.js";
import { $, esc } from "../utils/dom.js";
import { todayIso, money } from "../utils/format.js";
import { toast, toastError } from "../components/ui.js";
import { transactionApi, PAYMENT_METHODS } from "../api/transactions.js";

const user = await initLayout("transactions");

const form = $("#tx-form");
const editId = new URLSearchParams(location.search).get("id");

const TRANSACTION_CATEGORIES = {
  EXPENSE: [
    "Food",
    "Transport",
    "Housing",
    "Utilities",
    "Shopping",
    "Health",
    "Education",
    "Entertainment",
    "Other",
  ],
  INCOME: [
    "Salary",
    "Business",
    "Freelance",
    "Investments",
    "Gifts",
    "Other",
  ],
};

if (user && form) {
  await init();
}

async function init() {
  $("#currency-addon").textContent = user.currency || "KES";

  form.elements.paymentMethod.innerHTML =
    '<option value="">Choose account</option>' +
    PAYMENT_METHODS.map(
      (method) =>
        `<option value="${esc(method)}">${esc(method)}</option>`
    ).join("");

  form.elements.date.value = todayIso();
  form.elements.date.max = todayIso();

  fillCategories();

  if (editId) {
    await loadForEdit();
  }

  form.addEventListener("change", (event) => {
    if (event.target.name === "type") {
      fillCategories();
    }
    updateSummary();
  });

  form.addEventListener("input", updateSummary);
  form.addEventListener("submit", save);

  updateSummary();
}

function fillCategories() {
  const type = form.elements.type.value;
  const select = form.elements.categoryId;
  const previousValue = select.value;

  const categories = TRANSACTION_CATEGORIES[type] || [];

  select.innerHTML =
    '<option value="">Choose category</option>' +
    categories
      .map(
        (category) =>
          `<option value="${esc(category)}">${esc(category)}</option>`
      )
      .join("");

  if (categories.includes(previousValue)) {
    select.value = previousValue;
  }
}

function updateSummary() {
  const data = Object.fromEntries(new FormData(form).entries());
  const currency = user.currency || "KES";
  const amount = Number(data.amount || 0);

  $("#sum-type").textContent =
    data.type === "INCOME" ? "Income" : "Expense";

  $("#sum-type").className =
    `badge ${data.type === "INCOME" ? "success" : "danger"}`;

  $("#sum-amount").textContent = money(amount, { currency });

  $("#sum-category").textContent =
    data.categoryId || "Not chosen";

  $("#sum-method").textContent =
    data.paymentMethod || "Not chosen";

  $("#sum-date").textContent =
    data.date || "Today";

  // The backend does not currently provide a dashboard balance endpoint.
  $("#sum-balance").textContent = "Unavailable";
}

async function loadForEdit() {
  try {
    const transaction = await transactionApi.get(editId);

    const typeInput = form.querySelector(
      `input[name="type"][value="${transaction.type}"]`
    );

    if (typeInput) {
      typeInput.checked = true;
    }

    form.elements.amount.value = transaction.amount;
    form.elements.date.value =
      transaction.transactionDate || todayIso();

    form.elements.description.value =
      transaction.description || "";

    fillCategories();

    const category = transaction.category || "";
    const select = form.elements.categoryId;

    if (
      category &&
      ![...select.options].some((option) => option.value === category)
    ) {
      select.add(new Option(category, category));
    }

    select.value = category;

    updateSummary();
  } catch (error) {
    toastError(error);
  }
}

async function save(event) {
  event.preventDefault();

  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const data = Object.fromEntries(new FormData(form).entries());

  if (!data.categoryId) {
    toastError("Please choose a category.");
    return;
  }

  const payload = {
    type: data.type,
    amount: Number(data.amount),
    category: data.categoryId,
    description: data.description || "",
    transactionDate: data.date,
  };

  const saveButton = $("#save-btn");

  try {
    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    if (editId) {
      await transactionApi.update(editId, payload);
      toast("Transaction updated successfully.");
    } else {
      await transactionApi.create(payload);
      toast("Transaction added successfully.");
    }

    setTimeout(() => {
      window.location.href = new URL(
        "transactions.html",
        window.location.href
      ).href;
    }, 700);

  } catch (error) {
    toastError(error);
    saveButton.disabled = false;
    saveButton.textContent = "Save Transaction";
  }
}
