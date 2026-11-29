import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom"
import { describe, it, expect, vi } from "vitest"
import App from "./App"
import { AuthContext } from "./auth/authContext"
import { MemoryFleetProvider } from "./testing/MemoryFleetProvider"

const usuarioDe = (rol, extra = {}) => ({
  id: 1,
  username: rol.toLowerCase(),
  nombre: `Usuario ${rol}`,
  rol,
  clienteId: null,
  conductorId: null,
  ...extra,
})

function Ubicacion() {
  const { pathname } = useLocation()
  return <p data-testid="ruta">{pathname}</p>
}

const renderApp = (usuario, { ruta = "/", logout = vi.fn() } = {}) =>
  render(
    <AuthContext.Provider value={{ usuario, logout }}>
      <MemoryFleetProvider>
        <MemoryRouter initialEntries={[ruta]}>
          <Routes>
            <Route element={<App />}>
              <Route path="*" element={<p>contenido de la ruta</p>} />
            </Route>
          </Routes>
          <Ubicacion />
        </MemoryRouter>
      </MemoryFleetProvider>
    </AuthContext.Provider>
  )

describe("App (estructura con sesión)", () => {
  it("muestra el contenido de la ruta actual", () => {
    renderApp(usuarioDe("JEFE"), { ruta: "/jefe" })

    expect(screen.getByText("contenido de la ruta")).toBeInTheDocument()
  })

  it("un rol operativo solo ve su propia opción en el menú", () => {
    renderApp(usuarioDe("SUPERVISOR"), { ruta: "/supervisor" })

    expect(screen.getByRole("button", { name: "Supervisor de ruta" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Administrador" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Cliente" })).not.toBeInTheDocument()
  })

  it("el administrador ve los paneles de gestión y no los de cliente ni conductor", () => {
    renderApp(usuarioDe("ADMIN"), { ruta: "/admin" })

    for (const nombre of ["Supervisor de ruta", "Jefe de flota", "Mantenimiento", "Administrador"]) {
      expect(screen.getByRole("button", { name: nombre })).toBeInTheDocument()
    }
    expect(screen.queryByRole("button", { name: "Cliente" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Conductor" })).not.toBeInTheDocument()
  })

  it("marca como activa la opción de la ruta actual", () => {
    renderApp(usuarioDe("ADMIN"), { ruta: "/jefe" })

    expect(screen.getByRole("button", { name: "Jefe de flota" })).toHaveClass("active")
    expect(screen.getByRole("button", { name: "Administrador" })).not.toHaveClass("active")
  })

  it("navega a otra vista permitida desde el menú", async () => {
    const user = userEvent.setup()
    renderApp(usuarioDe("ADMIN"), { ruta: "/admin" })

    await user.click(screen.getByRole("button", { name: "Mantenimiento" }))

    expect(screen.getByTestId("ruta")).toHaveTextContent("/mantenimiento")
  })

  it("muestra el nombre y el rol de quien inició sesión", () => {
    renderApp(usuarioDe("JEFE", { nombre: "Camila Díaz" }), { ruta: "/jefe" })

    expect(screen.getByText("Camila Díaz")).toBeInTheDocument()
    expect(screen.getAllByText("Jefe de flota").length).toBeGreaterThan(0)
  })

  it("cierra la sesión desde el botón de la barra superior", async () => {
    const user = userEvent.setup()
    const logout = vi.fn()
    renderApp(usuarioDe("ADMIN"), { ruta: "/admin", logout })

    await user.click(screen.getByText("Cerrar sesión"))

    expect(logout).toHaveBeenCalledTimes(1)
  })
})
