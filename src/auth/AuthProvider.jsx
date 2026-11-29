import { useCallback, useEffect, useMemo, useState } from "react"
import { AuthContext } from "./authContext"
import { authApi } from "../api/authApi"
import { registrarAlExpirar } from "../api/http"
import { sessionStore } from "./sessionStore"

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [verificando, setVerificando] = useState(() => sessionStore.leer() !== null)

  useEffect(() => {
    registrarAlExpirar(() => setUsuario(null))
    if (!sessionStore.leer()) return undefined

    let activo = true
    authApi
      .me()
      .then((datos) => {
        if (activo) setUsuario(datos)
      })
      .catch(() => sessionStore.limpiar())
      .finally(() => {
        if (activo) setVerificando(false)
      })
    return () => {
      activo = false
    }
  }, [])

  const login = useCallback(async (username, password) => {
    const datos = await authApi.login(username.trim(), password)
    sessionStore.guardar({
      accessToken: datos.accessToken,
      refreshToken: datos.refreshToken,
      usuario: datos.usuario,
    })
    setUsuario(datos.usuario)
    return datos.usuario
  }, [])

  const logout = useCallback(async () => {
    const sesion = sessionStore.leer()
    sessionStore.limpiar()
    setUsuario(null)
    if (sesion?.refreshToken) {
      try {
        await authApi.logout(sesion.refreshToken)
      } catch {
        return
      }
    }
  }, [])

  const valor = useMemo(() => ({ usuario, verificando, login, logout }), [usuario, verificando, login, logout])

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
