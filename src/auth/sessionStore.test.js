import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { sessionStore } from "./sessionStore"

const SESION = {
  accessToken: "token-acceso",
  refreshToken: "token-refresco",
  usuario: { id: 1, username: "admin", rol: "ADMIN" },
}

describe("sessionStore", () => {
  beforeEach(() => {
    window.sessionStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("devuelve null cuando no hay sesión guardada", () => {
    expect(sessionStore.leer()).toBeNull()
  })

  it("guarda y vuelve a leer la sesión (sobrevive a una recarga)", () => {
    sessionStore.guardar(SESION)

    expect(sessionStore.leer()).toEqual(SESION)
  })

  it("limpia la sesión al cerrar sesión", () => {
    sessionStore.guardar(SESION)
    sessionStore.limpiar()

    expect(sessionStore.leer()).toBeNull()
  })

  it("devuelve null si el contenido guardado está corrupto", () => {
    window.sessionStorage.setItem("rutacontrol.sesion", "{no es json")

    expect(sessionStore.leer()).toBeNull()
  })

  it("no rompe la app si el navegador bloquea el almacenamiento", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado")
    })
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("bloqueado")
    })
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("bloqueado")
    })

    expect(sessionStore.leer()).toBeNull()
    expect(() => sessionStore.guardar(SESION)).not.toThrow()
    expect(() => sessionStore.limpiar()).not.toThrow()
  })
})
