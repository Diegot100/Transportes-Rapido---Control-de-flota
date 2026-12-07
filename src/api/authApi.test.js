import { beforeEach, describe, expect, it, vi } from "vitest"
import { authApi } from "./authApi"
import { request } from "./http"

vi.mock("./http", () => ({
  request: vi.fn(),
}))

describe("authApi", () => {
  beforeEach(() => {
    request.mockReset()
    request.mockResolvedValue({})
  })

  it("inicia sesión por /api/acceso/login sin enviar token", async () => {
    await authApi.login("admin", "clave")

    expect(request).toHaveBeenCalledWith("/api/acceso/login", {
      method: "POST",
      body: { username: "admin", password: "clave" },
      auth: false,
    })
  })

  it("cierra sesión enviando el refresh token", async () => {
    await authApi.logout("refresco-123")

    expect(request).toHaveBeenCalledWith("/api/acceso/logout", {
      method: "POST",
      body: { refreshToken: "refresco-123" },
      auth: false,
    })
  })

  it("consulta el usuario autenticado con /api/acceso/me", async () => {
    await authApi.me()

    expect(request).toHaveBeenCalledWith("/api/acceso/me")
  })
})
