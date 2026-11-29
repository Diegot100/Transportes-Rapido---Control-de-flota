import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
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

const renderApp = (usuario, logout = vi.fn()) =>
  render(
    <AuthContext.Provider value={{ usuario, logout }}>
      <MemoryFleetProvider>
        <App />
      </MemoryFleetProvider>
    </AuthContext.Provider>
  )

describe("App", () => {
  it.each([
    [usuarioDe("CLIENTE", { clienteId: 1 }), "Portal del cliente"],
    [usuarioDe("CONDUCTOR", { conductorId: 1 }), "App del conductor"],
    [usuarioDe("SUPERVISOR"), "Tablero de despacho"],
    [usuarioDe("JEFE"), "Panorama de flota"],
    [usuarioDe("MANTENIMIENTO"), "Mantenimiento de flota"],
    [usuarioDe("ADMIN"), "Reportes de gestión"],
  ])("muestra solo la vista que corresponde al rol %#", (usuario, titulo) => {
    renderApp(usuario)

    expect(screen.getByRole("heading", { name: titulo })).toBeInTheDocument()
  })

  it("no ofrece cambiar a otros roles", () => {
    renderApp(usuarioDe("SUPERVISOR"))

    expect(screen.getByRole("button", { name: "Supervisor de ruta" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Administrador" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Cliente" })).not.toBeInTheDocument()
  })

  it("muestra el nombre y el rol de quien inició sesión", () => {
    renderApp(usuarioDe("JEFE", { nombre: "Camila Díaz" }))

    expect(screen.getByText("Camila Díaz")).toBeInTheDocument()
    expect(screen.getAllByText("Jefe de flota").length).toBeGreaterThan(0)
  })

  it("cierra la sesión desde el botón de la barra superior", async () => {
    const user = userEvent.setup()
    const logout = vi.fn()
    renderApp(usuarioDe("ADMIN"), logout)

    await user.click(screen.getByText("Cerrar sesión"))

    expect(logout).toHaveBeenCalledTimes(1)
  })

  it("el cliente no puede elegir ver como otro cliente", () => {
    renderApp(usuarioDe("CLIENTE", { clienteId: 1 }))

    expect(screen.queryByRole("combobox", { name: "Cliente" })).not.toBeInTheDocument()
  })

  it("muestra un aviso al solicitar un viaje", async () => {
    const user = userEvent.setup()
    renderApp(usuarioDe("CLIENTE", { clienteId: 1 }))

    await user.type(screen.getByLabelText(/Origen/), "Santiago")
    await user.type(screen.getByLabelText(/Destino/), "Concepción")
    await user.type(screen.getByLabelText(/Descripción de la carga/), "Repuestos")
    await user.click(screen.getByRole("button", { name: "Solicitar viaje" }))

    expect(await screen.findByText("Solicitud de viaje enviada.")).toBeVisible()
  })

  it("el conductor solo ve sus propios viajes", () => {
    renderApp(usuarioDe("CONDUCTOR", { conductorId: 1 }))

    expect(screen.getAllByRole("button", { name: "Iniciar viaje (marcar en tránsito)" })).toHaveLength(1)
    expect(screen.queryByRole("combobox", { name: "Conductor" })).not.toBeInTheDocument()
  })
})
