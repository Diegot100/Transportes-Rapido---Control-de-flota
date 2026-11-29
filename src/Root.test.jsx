import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, useLocation } from "react-router-dom"
import { describe, it, expect, vi } from "vitest"
import Root from "./Root"
import { AuthContext } from "./auth/authContext"

vi.mock("./context/FleetProvider", async () => {
  const { MemoryFleetProvider } = await import("./testing/MemoryFleetProvider")
  return { FleetProvider: MemoryFleetProvider }
})

const usuarioDe = (rol, extra = {}) => ({
  id: 1,
  username: rol.toLowerCase(),
  nombre: `Usuario ${rol}`,
  rol,
  clienteId: null,
  conductorId: null,
  ...extra,
})

const CLIENTE = usuarioDe("CLIENTE", { clienteId: 1 })
const CONDUCTOR = usuarioDe("CONDUCTOR", { conductorId: 1 })

function Ubicacion() {
  const { pathname } = useLocation()
  return <p data-testid="ruta">{pathname}</p>
}

const renderRoot = ({ usuario = null, verificando = false, ruta = "/", logout = vi.fn() } = {}) =>
  render(
    <AuthContext.Provider value={{ usuario, verificando, login: vi.fn(), logout }}>
      <MemoryRouter initialEntries={[ruta]}>
        <Root />
        <Ubicacion />
      </MemoryRouter>
    </AuthContext.Provider>
  )

describe("Root: sesión y rutas protegidas", () => {
  it("manda al inicio de sesión cuando no hay sesión", () => {
    renderRoot({ ruta: "/supervisor" })

    expect(screen.getByRole("button", { name: "Ingresar" })).toBeInTheDocument()
    expect(screen.getByTestId("ruta")).toHaveTextContent("/login")
  })

  it("espera a verificar la sesión guardada antes de decidir qué mostrar", () => {
    renderRoot({ verificando: true })

    expect(screen.getByRole("status")).toHaveTextContent("Verificando sesión")
    expect(screen.queryByRole("button", { name: "Ingresar" })).not.toBeInTheDocument()
  })

  it.each([
    [CLIENTE, "/cliente", "Portal del cliente"],
    [CONDUCTOR, "/conductor", "App del conductor"],
    [usuarioDe("SUPERVISOR"), "/supervisor", "Tablero de despacho"],
    [usuarioDe("JEFE"), "/jefe", "Panorama de flota"],
    [usuarioDe("MANTENIMIENTO"), "/mantenimiento", "Mantenimiento de flota"],
    [usuarioDe("ADMIN"), "/admin", "Reportes de gestión"],
  ])("al entrar a la raíz lleva a cada rol a su propio panel (%#)", (usuario, ruta, titulo) => {
    renderRoot({ usuario })

    expect(screen.getByRole("heading", { name: titulo })).toBeInTheDocument()
    expect(screen.getByTestId("ruta")).toHaveTextContent(ruta)
  })

  it("redirige al panel si alguien con sesión abre el inicio de sesión", () => {
    renderRoot({ usuario: usuarioDe("JEFE"), ruta: "/login" })

    expect(screen.getByRole("heading", { name: "Panorama de flota" })).toBeInTheDocument()
    expect(screen.getByTestId("ruta")).toHaveTextContent("/jefe")
  })

  it("un cliente no puede abrir el panel de administración", () => {
    renderRoot({ usuario: CLIENTE, ruta: "/admin" })

    expect(screen.getByRole("heading", { name: "No tienes permiso para ver esta página" })).toBeInTheDocument()
    expect(screen.getByTestId("ruta")).toHaveTextContent("/sin-permiso")
    expect(screen.queryByRole("heading", { name: "Reportes de gestión" })).not.toBeInTheDocument()
  })

  it("desde la página de sin permiso se vuelve al panel propio", async () => {
    const user = userEvent.setup()
    renderRoot({ usuario: CLIENTE, ruta: "/admin" })

    await user.click(screen.getByRole("link", { name: "Ir a mi panel" }))

    expect(screen.getByRole("heading", { name: "Portal del cliente" })).toBeInTheDocument()
    expect(screen.getByTestId("ruta")).toHaveTextContent("/cliente")
  })

  it.each([
    [CONDUCTOR, "/supervisor"],
    [usuarioDe("SUPERVISOR"), "/admin"],
    [usuarioDe("SUPERVISOR"), "/jefe"],
    [usuarioDe("JEFE"), "/mantenimiento"],
    [usuarioDe("MANTENIMIENTO"), "/supervisor"],
    [usuarioDe("ADMIN"), "/cliente"],
    [usuarioDe("ADMIN"), "/conductor"],
  ])("bloquea el acceso por URL a una vista que el rol no tiene (%#)", (usuario, ruta) => {
    renderRoot({ usuario, ruta })

    expect(screen.getByTestId("ruta")).toHaveTextContent("/sin-permiso")
  })

  it("el administrador puede abrir los paneles de gestión", () => {
    renderRoot({ usuario: usuarioDe("ADMIN"), ruta: "/jefe" })

    expect(screen.getByRole("heading", { name: "Panorama de flota" })).toBeInTheDocument()
    expect(screen.getByTestId("ruta")).toHaveTextContent("/jefe")
  })

  it("el administrador navega entre sus paneles desde el menú", async () => {
    const user = userEvent.setup()
    renderRoot({ usuario: usuarioDe("ADMIN"), ruta: "/admin" })

    await user.click(screen.getByRole("button", { name: "Mantenimiento" }))

    expect(screen.getByRole("heading", { name: "Mantenimiento de flota" })).toBeInTheDocument()
  })

  it("muestra la página de no encontrada para una ruta que no existe", () => {
    renderRoot({ usuario: usuarioDe("JEFE"), ruta: "/algo-que-no-existe" })

    expect(screen.getByRole("heading", { name: "Página no encontrada" })).toBeInTheDocument()
  })

  it("el cliente ve solo su portal, sin selector de otros clientes", () => {
    renderRoot({ usuario: CLIENTE })

    expect(screen.queryByRole("combobox", { name: "Cliente" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Administrador" })).not.toBeInTheDocument()
  })

  it("el cliente puede solicitar un viaje y recibe un aviso", async () => {
    const user = userEvent.setup()
    renderRoot({ usuario: CLIENTE })

    await user.type(screen.getByLabelText(/Origen/), "Santiago")
    await user.type(screen.getByLabelText(/Destino/), "Concepción")
    await user.type(screen.getByLabelText(/Descripción de la carga/), "Repuestos")
    await user.click(screen.getByRole("button", { name: "Solicitar viaje" }))

    expect(await screen.findByText("Solicitud de viaje enviada.")).toBeVisible()
  })

  it("el conductor solo ve sus propios viajes", () => {
    renderRoot({ usuario: CONDUCTOR })

    expect(screen.getAllByRole("button", { name: "Iniciar viaje (marcar en tránsito)" })).toHaveLength(1)
    expect(screen.queryByRole("combobox", { name: "Conductor" })).not.toBeInTheDocument()
  })

  it("al cerrar sesión se llama a logout", async () => {
    const user = userEvent.setup()
    const logout = vi.fn()
    renderRoot({ usuario: usuarioDe("ADMIN"), logout })

    await user.click(screen.getByText("Cerrar sesión"))

    expect(logout).toHaveBeenCalledTimes(1)
  })
})
