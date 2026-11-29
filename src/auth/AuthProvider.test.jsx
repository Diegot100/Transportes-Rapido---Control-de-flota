import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, it, expect, vi } from "vitest"
import { AuthProvider } from "./AuthProvider"
import { useAuth } from "./useAuth"
import { sessionStore } from "./sessionStore"
import { authApi } from "../api/authApi"

vi.mock("../api/authApi", () => ({
  authApi: { login: vi.fn(), logout: vi.fn(), me: vi.fn() },
}))

const usuario = { id: 2, username: "marcela", nombre: "Marcela Toro", rol: "CONDUCTOR", clienteId: null, conductorId: 2 }
const tokens = { accessToken: "acceso", refreshToken: "refresco", tokenType: "Bearer", expiresIn: 900, usuario }

function Panel() {
  const { usuario: actual, verificando, login, logout } = useAuth()
  return (
    <div>
      <p>{verificando ? "verificando" : "listo"}</p>
      <p>{actual ? `sesión: ${actual.nombre}` : "sin sesión"}</p>
      <button onClick={() => login("marcela", "clave").catch(() => {})}>entrar</button>
      <button onClick={() => logout()}>salir</button>
    </div>
  )
}

const renderPanel = () =>
  render(
    <AuthProvider>
      <Panel />
    </AuthProvider>
  )

describe("AuthProvider", () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    vi.clearAllMocks()
  })

  it("empieza sin sesión cuando no hay nada guardado", () => {
    renderPanel()

    expect(screen.getByText("listo")).toBeInTheDocument()
    expect(screen.getByText("sin sesión")).toBeInTheDocument()
    expect(authApi.me).not.toHaveBeenCalled()
  })

  it("guarda la sesión al iniciar sesión", async () => {
    authApi.login.mockResolvedValueOnce(tokens)
    const user = userEvent.setup()
    renderPanel()

    await user.click(screen.getByRole("button", { name: "entrar" }))

    expect(await screen.findByText("sesión: Marcela Toro")).toBeInTheDocument()
    expect(authApi.login).toHaveBeenCalledWith("marcela", "clave")
    expect(sessionStore.leer()).toEqual({ accessToken: "acceso", refreshToken: "refresco", usuario })
  })

  it("no inicia sesión si las credenciales son incorrectas", async () => {
    authApi.login.mockRejectedValueOnce(new Error("Credenciales inválidas"))
    const user = userEvent.setup()
    renderPanel()

    await user.click(screen.getByRole("button", { name: "entrar" }))

    await waitFor(() => expect(authApi.login).toHaveBeenCalled())
    expect(screen.getByText("sin sesión")).toBeInTheDocument()
    expect(sessionStore.leer()).toBeNull()
  })

  it("restaura la sesión al recargar la página", async () => {
    sessionStore.guardar({ accessToken: "acceso", refreshToken: "refresco", usuario })
    authApi.me.mockResolvedValueOnce(usuario)

    renderPanel()

    expect(screen.getByText("verificando")).toBeInTheDocument()
    expect(await screen.findByText("sesión: Marcela Toro")).toBeInTheDocument()
    expect(screen.getByText("listo")).toBeInTheDocument()
  })

  it("descarta la sesión guardada si el servidor ya no la acepta", async () => {
    sessionStore.guardar({ accessToken: "vencido", refreshToken: "revocado", usuario })
    authApi.me.mockRejectedValueOnce(new Error("Sesión expirada"))

    renderPanel()

    expect(await screen.findByText("listo")).toBeInTheDocument()
    expect(screen.getByText("sin sesión")).toBeInTheDocument()
    expect(sessionStore.leer()).toBeNull()
  })

  it("cierra la sesión local y revoca el refresh token en el servidor", async () => {
    sessionStore.guardar({ accessToken: "acceso", refreshToken: "refresco", usuario })
    authApi.me.mockResolvedValueOnce(usuario)
    authApi.logout.mockResolvedValueOnce(null)
    const user = userEvent.setup()
    renderPanel()
    await screen.findByText("sesión: Marcela Toro")

    await user.click(screen.getByRole("button", { name: "salir" }))

    expect(screen.getByText("sin sesión")).toBeInTheDocument()
    expect(sessionStore.leer()).toBeNull()
    expect(authApi.logout).toHaveBeenCalledWith("refresco")
  })

  it("cierra la sesión local aunque el servidor no responda", async () => {
    sessionStore.guardar({ accessToken: "acceso", refreshToken: "refresco", usuario })
    authApi.me.mockResolvedValueOnce(usuario)
    authApi.logout.mockRejectedValueOnce(new Error("sin conexión"))
    const user = userEvent.setup()
    renderPanel()
    await screen.findByText("sesión: Marcela Toro")

    await user.click(screen.getByRole("button", { name: "salir" }))

    expect(screen.getByText("sin sesión")).toBeInTheDocument()
    expect(sessionStore.leer()).toBeNull()
  })

  it("lanza un error claro si useAuth se usa fuera del proveedor", () => {
    const consola = vi.spyOn(console, "error").mockImplementation(() => {})

    expect(() => render(<Panel />)).toThrow("useAuth debe usarse dentro de AuthProvider")

    consola.mockRestore()
  })
})
