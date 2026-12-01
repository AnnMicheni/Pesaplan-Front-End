/**
 * adapters.js - converts between the backend's field names and the frontend's.
 * Backend User: { fullName, currencyPreference, ... }
 * Frontend user: { firstName, lastName, currency, ... }
 */

export function toFrontendUser(user = {}) {
  const parts = (user.fullName || "").trim().split(/\s+/);
  return {
    ...user,
    firstName: user.firstName ?? parts[0] ?? "",
    lastName: user.lastName ?? parts.slice(1).join(" "),
    currency: user.currency ?? user.currencyPreference ?? "KES",
  };
}

export function toFullName(firstName, lastName) {
  return `${firstName || ""} ${lastName || ""}`.trim();
}