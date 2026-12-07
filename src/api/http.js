import { sessionStore } from "../auth/sessionStore"

export const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8080").replace(/\/$/, "")

export class ApiError extends Error {
  constructor(status, message, detalles = []) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.detalles = detalles
  }
}

let alExpirar = () => {}
let renovacionEnCurso = null

export function registrarAlExpirar(callback) {
  alExpirar = callback
}

async function conectar(url, opciones) {
  try {
    return await fetch(url, opciones)
  } catch {
    throw new ApiError(0, "No se pudo conectar con el servidor. Revisa tu conexión.")
  }
}

function renovarSesion() {
  if (!renovacionEnCurso) {
    renovacionEnCurso = (async () => {
      const sesion = sessionStore.leer()
      if (!sesion?.refreshToken) throw new ApiError(401, "Sesión expirada")
      const res = await conectar(`${API_URL}/api/acceso/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ refreshToken: sesion.refreshToken }),
      })
      if (!res.ok) throw new ApiError(res.status, "Sesión expirada")
      const data = await res.json()
      sessionStore.guardar({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        usuario: data.usuario,
      })
      return data
    })().finally(() => {
      renovacionEnCurso = null
    })
  }
  return renovacionEnCurso
}

export async function request(path, { method = "GET", body, auth = true } = {}) {
  const ejecutar = () => {
    const headers = { Accept: "application/json" }
    if (body !== undefined) headers["Content-Type"] = "application/json"
    if (auth) {
      const sesion = sessionStore.leer()
      if (sesion?.accessToken) headers.Authorization = `Bearer ${sesion.accessToken}`
    }
    return conectar(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  }

  let res = await ejecutar()

  if (res.status === 401 && auth) {
    try {
      await renovarSesion()
    } catch (error) {
      if (error instanceof ApiError && error.status === 0) throw error
      sessionStore.limpiar()
      alExpirar()
      throw new ApiError(401, "Tu sesión expiró. Vuelve a iniciar sesión.")
    }
    res = await ejecutar()
  }

  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    throw new ApiError(res.status, data?.mensaje ?? "Ocurrió un error inesperado", data?.detalles ?? [])
  }
  return data
}
