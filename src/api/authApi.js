import { request } from "./http"

export const authApi = {
  login: (username, password) =>
    request("/api/acceso/login", { method: "POST", body: { username, password }, auth: false }),
  logout: (refreshToken) =>
    request("/api/acceso/logout", { method: "POST", body: { refreshToken }, auth: false }),
  me: () => request("/api/acceso/me"),
}