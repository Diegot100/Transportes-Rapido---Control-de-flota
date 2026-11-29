import { request } from "./http"

export const authApi = {
  login: (username, password) =>
    request("/api/auth/login", { method: "POST", body: { username, password }, auth: false }),
  logout: (refreshToken) =>
    request("/api/auth/logout", { method: "POST", body: { refreshToken }, auth: false }),
  me: () => request("/api/auth/me"),
}
