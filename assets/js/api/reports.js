
/**
 * reports.js - Dashboard and Reports API.
 * Converts backend dashboard data into the structure expected by the frontend.
 */
import { http, query, requestFile } from "./client.js";

export const dashboardApi = {
  /**
   * Retrieves dashboard data and adapts the backend response
   * to the structure expected by dashboard.js.
   */
  async summary(period) {
    const data = await http.get("/dashboard");

    const totalExpenses = Number(data.totalExpenses ?? 0);

    return {
      ...data,

      // Financial summary
      savings: data["totalSavingsContributions"] ?? 0,

      // Backend does not currently calculate period-to-period changes.
      // Null prevents the frontend from displaying misleading percentages.
      changes: {
        income: null,
        expenses: null,
        balance: null,
        savings: null,
      },

      period,

      // Backend provides monthly summaries, not weekly summaries.
      // Keep the property name expected by the existing dashboard page.
      weekly: (data["monthlySummary"]?? []).map((item) => ({
        label: item.month,
        income: item.income,
        expenses: item.expenses,
      })),

      // Convert backend expense breakdown fields.
      expenseBreakdown: (data.expenseBreakdown ?? []).map((item) => {
        const amount = Number(item.total ?? 0);

        return {
          categoryName: item.category,
          amount,
          percent: totalExpenses > 0
              ? (amount / totalExpenses) * 100
              : 0,
        };
      }),

      // Convert recent transaction fields.
      recentTransactions: (data.recentTransactions ?? []).map((item) => ({
        ...item,
        date: item.transactionDate,
        categoryName: item.category,
      })),

      // Convert savings goal fields.
      goals: (data["savingsGoals"] ?? []).map((item) => ({
        ...item,
        progress: item.progressPercentage,
      })),

      // Budgets are already returned in the expected structure.
      budgets: data.budgets ?? [],
    };
  },
};

export const reportApi = {
  /** months: how many months back, including the current one. */
  summary(months = 6) {
    return http.get(`/reports/summary${query({ months })}`);
  },

  /** Downloads the report as a CSV file. */
  async export(months = 6, format = "csv") {
    const { blob, filename } = await requestFile(
        `/reports/export${query({ months, format })}`
    );

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = filename;

    document.body.appendChild(a);
    a.click();
    a.remove();

    URL.revokeObjectURL(url);
  },
};
