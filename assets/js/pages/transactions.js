
import { initLayout } from "../components/layout.js";
import { transactionApi } from "../api/transactions.js";
import { categoryApi } from "../api/categories.js";
import { icon } from "../components/icons.js";
import {
  confirmDialog,
  emptyState,
  skeletonRows,
  toast,
  toastError,
} from "../components/ui.js";
import { $, esc, formData } from "../utils/dom.js";
import { money, formatDate } from "../utils/format.js";
import { categoryEmoji } from "../utils/categories.js";

const user = await initLayout("transactions");
const form = $("#filters");
const body = $("#tx-body");

let categories = [];
let allRows = [];
let shown = 0;

const PAGE_SIZE = 25;

if (user) {
  try {
    categories = [
      ...(await categoryApi.list("INCOME")),
      ...(await categoryApi.list("EXPENSE")),
    ];
    fillCategorySelect();
    readFiltersFromUrl();

    await load();

    let timer;

    form.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(applyFilters, 250);
    });

    form.addEventListener("change", applyFilters);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
    });

    $("#clear-filters").addEventListener("click", () => {
      setTimeout(applyFilters);
    });

    body.addEventListener("click", onRowAction);
  } catch (error) {
    toastError(error);
  }
}

function fillCategorySelect() {
  const select = form.elements.categoryId;
  const current = select.value;

  const options = categories
    .map(
      (category) =>
        `<option value="${esc(category.id)}">${esc(category.name)}</option>`
    )
    .join("");

  select.innerHTML = `<option value="">All categories</option>${options}`;

  if ([...select.options].some((option) => option.value === current)) {
    select.value = current;
  }
}

function readFiltersFromUrl() {
  const params = new URLSearchParams(location.search);

  for (const name of ["q", "type", "from", "to"]) {
    if (params.has(name)) {
      form.elements[name].value = params.get(name);
    }
  }

  fillCategorySelect();

  if (params.has("categoryId")) {
    form.elements.categoryId.value = params.get("categoryId");
  }
}

function applyFilters() {
  fillCategorySelect();

  const filters = formData(form);
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }

  history.replaceState(
    null,
    "",
    params.toString() ? `?${params}` : location.pathname
  );

  load();
}

async function load() {
  body.innerHTML = `<tr><td colspan="7">${skeletonRows(5)}</td></tr>`;

  try {
    const filters = formData(form);

    if (filters.from && filters.to && filters.from > filters.to) {
      body.innerHTML = `<tr><td colspan="7">${emptyState(
        "The From date must be before the To date.",
        "📅"
      )}</td></tr>`;

      $("#tx-footer").textContent = "";
      return;
    }

    let rows = await transactionApi.list(filters);

    // Search is performed locally because the backend has no q parameter.
    const search = (filters.q || "").trim().toLowerCase();

    if (search) {
      rows = rows.filter((transaction) =>
        [
          transaction.description,
          transaction.categoryName || transaction.category,
          transaction.type,
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(search))
      );
    }

    allRows = rows;
    shown = PAGE_SIZE;

    render();
  } catch (error) {
    toastError(error);
    body.innerHTML = "";
  }
}

function render() {
  const list = allRows.slice(0, shown);

  if (!list.length) {
    body.innerHTML = `<tr><td colspan="7">${emptyState(
      "No transactions match these filters.",
      "🔍"
    )}</td></tr>`;

    $("#tx-footer").textContent = "";
    return;
  }

  body.innerHTML = list
    .map((transaction) => {
      const income = transaction.type === "INCOME";
      const category = transaction.categoryName || transaction.category || "Other";

      return `<tr>
        <td class="muted">${formatDate(transaction.transactionDate || transaction.date)}</td>

        <td>
          <div class="desc">
            <span class="emoji-tile round">${categoryEmoji(category)}</span>
            ${esc(transaction.description || category)}
          </div>
        </td>

        <td>${esc(category)}</td>

        <td class="muted">—</td>

        <td>
          <span class="badge ${income ? "" : "danger"}">
            ${income ? "Income" : "Expense"}
          </span>
        </td>

        <td class="right num ${income ? "text-success" : "text-danger"}">
          <strong>${money(transaction.amount, {
            sign: true,
            type: transaction.type,
          })}</strong>
        </td>

        <td class="right">
          <div class="row-actions">
            <a class="icon-btn"
               href="add-transaction.html?id=${transaction.id}"
               aria-label="Edit transaction">
              ${icon("edit")}
            </a>

            <button class="icon-btn"
                    data-delete="${transaction.id}"
                    aria-label="Delete transaction">
              ${icon("trash")}
            </button>
          </div>
        </td>
      </tr>`;
    })
    .join("");

  const income = allRows
    .filter((transaction) => transaction.type === "INCOME")
    .reduce((sum, transaction) => sum + Number(transaction.amount), 0);

  const expenses = allRows
    .filter((transaction) => transaction.type === "EXPENSE")
    .reduce((sum, transaction) => sum + Number(transaction.amount), 0);

  const more = allRows.length - list.length;

  $("#tx-footer").innerHTML = `
    <span>
      Showing ${list.length} of ${allRows.length} transactions
    </span>

    ${
      more > 0
        ? `<button class="btn" id="show-more">
             Show ${Math.min(more, PAGE_SIZE)} more
           </button>`
        : ""
    }

    <span>
      In <strong class="text-success">${money(income)}</strong>
      &nbsp; Out <strong class="text-danger">${money(expenses)}</strong>
    </span>
  `;

  $("#show-more")?.addEventListener("click", () => {
    shown += PAGE_SIZE;
    render();
  });
}

async function onRowAction(event) {
  const button = event.target.closest("[data-delete]");

  if (!button) return;

  const ok = await confirmDialog({
    title: "Delete transaction?",
    message:
      "This removes it from your history, budgets and reports. This cannot be undone.",
  });

  if (!ok) return;

  try {
    await transactionApi.remove(button.dataset.delete);
    toast("Transaction deleted");
    await load();
  } catch (error) {
    toastError(error);
  }
}
