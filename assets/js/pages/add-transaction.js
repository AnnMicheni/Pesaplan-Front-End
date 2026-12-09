import { initLayout } from "../components/layout.js";
import { $, esc } from "../utils/dom.js";
import { todayIso, money } from "../utils/format.js";
import { toast, toastError } from "../components/ui.js";
import { transactionApi, PAYMENT_METHODS } from "../api/transactions.js";
import { categoryApi } from "../api/categories.js";

const user = await initLayout("transactions");
const form = $("#tx-form");
const editId = new URLSearchParams(location.search).get("id");

let categories = [];

if (user && form) await init();

async function init() {
  $("#currency-addon").textContent = user.currency || "KES";

  form.elements.paymentMethod.innerHTML =
    '<option value="">Choose account</option>' +
    PAYMENT_METHODS.map((method) =>
      `<option value="${esc(method)}">${esc(method)}</option>`
    ).join("");

  form.elements.date.value = todayIso();
  form.elements.date.max = todayIso();

  await fillCategories();

  if (editId) await loadForEdit();

  form.addEventListener("change", async (event) => {
    if (event.target.name === "type") await fillCategories();
    updateSummary();
  });

  form.addEventListener("input", updateSummary);
  form.addEventListener("submit", save);
  updateSummary();
}

async function fillCategories(selectedId = "") {
  const type = form.querySelector('input[name="type"]:checked')?.value || "EXPENSE";
  const select = form.elements.categoryId;
  const previousValue = selectedId || select.value;

  try {
    categories = await categoryApi.list(type);
    select.innerHTML =
      '<option value="">Choose category</option>' +
      categories.map((category) =>
        `<option value="${Number(category.id)}">${esc(category.name)}</option>`
      ).join("");

    if (categories.some((category) => String(category.id) === String(previousValue))) {
      select.value = String(previousValue);
    }
  } catch (error) {
    select.innerHTML = '<option value="">Categories could not be loaded</option>';
    toastError(error);
  }
}

function updateSummary() {
  const data = Object.fromEntries(new FormData(form).entries());
  const currency = user.currency || "KES";
  const amount = Number(data.amount || 0);
  const selectedCategory = categories.find((category) => String(category.id) === String(data.categoryId));

  $("#sum-type").textContent = data.type === "INCOME" ? "Income" : "Expense";
  $("#sum-type").className = `badge ${data.type === "INCOME" ? "success" : "danger"}`;
  $("#sum-amount").textContent = money(amount, { currency });
  $("#sum-category").textContent = selectedCategory?.name || "Not chosen";
  $("#sum-method").textContent = data.paymentMethod || "Not chosen";
  $("#sum-date").textContent = data.date || "Today";
  $("#sum-balance").textContent = "Unavailable";
}

async function loadForEdit() {
  try {
    const transaction = await transactionApi.get(editId);
    const typeInput = form.querySelector(`input[name="type"][value="${transaction.type}"]`);
    if (typeInput) typeInput.checked = true;

    form.elements.amount.value = transaction.amount;
    form.elements.date.value = transaction.transactionDate || transaction.date || todayIso();
    form.elements.description.value = transaction.description || "";
    if (transaction.paymentMethod) form.elements.paymentMethod.value = transaction.paymentMethod;

    await fillCategories(transaction.categoryId);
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
    categoryId: Number(data.categoryId),
    description: data.description || "",
    transactionDate: data.date,
    paymentMethod: data.paymentMethod,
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
      window.location.href = new URL("transactions.html", window.location.href).href;
    }, 700);
  } catch (error) {
    toastError(error);
    saveButton.disabled = false;
    saveButton.textContent = "Save Transaction";
  }
}
