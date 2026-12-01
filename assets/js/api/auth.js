/**
 * auth.js - Epic 1 (User Management): register, log in, log out, reset password.
 * Backend class: FinanceApp (register, login, logout, resetPassword).
 */
import { http } from "./client.js";
import { session } from "../core/session.js";
import { toFrontendUser, toFullName } from "./adapters.js";

function startSession(result) {
  const token = result.token ?? result.accessToken;
  const user = toFrontendUser(result.user ?? result);
  session.start(token, user);
  return user;
}

export const authApi = {
  /** Returns { token, user } and starts the session. */
  async login(email, password) {
    const result = await http.post("/auth/login", { email, password });
    return startSession(result);
  },

  async register({ firstName, lastName, email, password }) {
    const result = await http.post("/auth/register", {
      fullName: toFullName(firstName, lastName),
      email,
      password,
      currencyPreference: "KES",
    });
    return startSession(result);
  },

  async logout() {
    try {
      await http.post("/auth/logout");
    } finally {
      session.clear();
      location.replace("login.html");
    }
  },

  requestPasswordReset(email) {
    return http.post("/auth/reset-password", { email });
  },
};
