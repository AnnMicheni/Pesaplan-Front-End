/**
 * categories.js - built-in and custom categories from GET /api/categories.
 * Backend classes: Category, TransactionType.
 */
import { http, query } from "./client.js";

export const categoryApi = {
  /** type: "INCOME", "EXPENSE" or undefined. Returns [{ id, name, type, builtIn }] */
  list(type) {
    return http.get(`/categories${query({ type })}`);
  },
};