import { afterEach, beforeEach, describe, it, expect, vi } from "vitest"
import { ApiError, registrarAlExpirar, request } from "./http"
import { sessionStore } from "../auth/sessionStore"

const respuesta = (status, cuerpo = null) => ({
  status,
  ok: status >= 200 && status < 300,
  json: async () => cuerpo,
})

const sesion = { accessToken: "acceso-1", refreshToken: "refresco-1", usuario: { id: 1, rol: "ADMIN" } }

describe("cliente HTTP", () => {
  let fetchMock
  let alExpirar

  beforeEach(() => {
    window.sessionStorage.clear()
    fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    alExpirar = vi.fn()
    registrarAlExpirar(alExpirar)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("envía el access token en el header Authorization", async () => {
    sessionStore.guardar(sesion)
    fetchMock.mockResolvedValueOnce(respuesta(200, [{ id: 1 }]))

    const datos = await request("/api/despachos")

    expect(datos).toEqual([{ id: 1 }])
    const [url, opciones] = fetchMock.mock.calls[0]
    expect(url).toMatch(/\/api\/despachos$/)
    expect(opciones.headers.Authorization).toBe("Bearer acceso-1")
  })

  it("no envía el token en las rutas públicas", async () => {
    sessionStore.guardar(sesion)
    fetchMock.mockResolvedValueOnce(respuesta(200, {}))

    await request("/api/acceso/login", { method: "POST", body: { username: "a", password: "b" }, auth: false })

    const [, opciones] = fetchMock.mock.calls[0]
    expect(opciones.headers.Authorization).toBeUndefined()
    expect(opciones.headers["Content-Type"]).toBe("application/json")
    expect(opciones.body).toBe(JSON.stringify({ username: "a", password: "b" }))
  })

  it("devuelve null cuando la respuesta no tiene contenido", async () => {
    sessionStore.guardar(sesion)
    fetchMock.mockResolvedValueOnce(respuesta(204))

    expect(await request("/api/despachos/1", { method: "DELETE" })).toBeNull()
  })

  it("lanza un ApiError con el mensaje que entrega el backend", async () => {
    sessionStore.guardar(sesion)
    fetchMock.mockResolvedValueOnce(respuesta(409, { mensaje: "El vehículo no está disponible", detalles: ["x"] }))

    await expect(request("/api/despachos/1/asignar", { method: "PATCH", body: {} })).rejects.toMatchObject({
      name: "ApiError",
      status: 409,
      message: "El vehículo no está disponible",
      detalles: ["x"],
    })
  })

  it("renueva el token cuando recibe un 401 y reintenta la petición", async () => {
    sessionStore.guardar(sesion)
    fetchMock
      .mockResolvedValueOnce(respuesta(401, { mensaje: "expirado" }))
      .mockResolvedValueOnce(
        respuesta(200, { accessToken: "acceso-2", refreshToken: "refresco-2", usuario: { id: 1, rol: "ADMIN" } })
      )
      .mockResolvedValueOnce(respuesta(200, [{ id: 7 }]))

    const datos = await request("/api/despachos")

    expect(datos).toEqual([{ id: 7 }])
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(fetchMock.mock.calls[1][0]).toMatch(/\/api\/acceso\/refresh$/)
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ refreshToken: "refresco-1" })
    expect(fetchMock.mock.calls[2][1].headers.Authorization).toBe("Bearer acceso-2")
    expect(sessionStore.leer()).toMatchObject({ accessToken: "acceso-2", refreshToken: "refresco-2" })
  })

  it("renueva el token una sola vez aunque varias peticiones fallen a la vez", async () => {
    sessionStore.guardar(sesion)
    let renovaciones = 0
    fetchMock.mockImplementation(async (url, opciones) => {
      if (String(url).endsWith("/api/acceso/refresh")) {
        renovaciones += 1
        return respuesta(200, { accessToken: "acceso-2", refreshToken: "refresco-2", usuario: { id: 1 } })
      }
      return opciones.headers.Authorization === "Bearer acceso-2" ? respuesta(200, []) : respuesta(401)
    })

    await Promise.all([request("/api/despachos"), request("/api/flota")])

    expect(renovaciones).toBe(1)
  })

  it("cierra la sesión local si no se puede renovar el token", async () => {
    sessionStore.guardar(sesion)
    fetchMock.mockResolvedValueOnce(respuesta(401)).mockResolvedValueOnce(respuesta(401))

    await expect(request("/api/despachos")).rejects.toMatchObject({ status: 401 })

    expect(sessionStore.leer()).toBeNull()
    expect(alExpirar).toHaveBeenCalledTimes(1)
  })

  it("informa un error de conexión sin cerrar la sesión", async () => {
    sessionStore.guardar(sesion)
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"))

    const error = await request("/api/despachos").catch((e) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(0)
    expect(sessionStore.leer()).not.toBeNull()
  })
})