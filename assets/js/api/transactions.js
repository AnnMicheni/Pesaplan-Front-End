import { http, query } from "./client.js";

export const transactionApi = {
  list(filters = {}) {
    const backendFilters = {
      type: filters.type,
      categoryId: filters.categoryId,
      fromDate: filters.from,
      toDate: filters.to,
    };

    return http.get(`/transactions${query(backendFilters)}`);
  },

  get(id) {
    return http.get(`/transactions/${id}`);
  },

  create(transaction) {
    return http.post("/transactions", transaction);
  },

  update(id, transaction) {
    return http.put(`/transactions/${id}`, transaction);
  },

  remove(id) {
    return http.del(`/transactions/${id}`);
  },
};

export const PAYMENT_METHODS = [
  "M-PESA",
  "Cash",
  "Bank transfer",
  "Debit card",
  "Credit card",
];
