import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, it, expect, vi } from "vitest"
import { FleetProvider } from "./FleetProvider"
import { useFleet } from "./useFleet"
import { fleetApi } from "../api/fleetApi"

const sesion = vi.hoisted(() => ({ usuario: null }))

vi.mock("../auth/useAuth", () => ({ useAuth: () => ({ usuario: sesion.usuario }) }))

vi.mock("../api/fleetApi", () => ({
  fleetApi: {
    listarViajes: vi.fn(),
    listarVehiculos: vi.fn(),
    listarConductores: vi.fn(),
    listarClientes: vi.fn(),
    listarMantenciones: vi.fn(),
    listarCombustible: vi.fn(),
    solicitarViaje: vi.fn(),
    asignarViaje: vi.fn(),
    cancelarViaje: vi.fn(),
    avanzarViaje: vi.fn(),
    agregarNovedad: vi.fn(),
    actualizarUbicacion: vi.fn(),
    registrarCombustible: vi.fn(),
    registrarMantencion: vi.fn(),
    cerrarMantencion: vi.fn(),
  },
}))

const viajes = [
  { id: "V-0001", clienteId: 1, clienteNombre: "Comercial Andes SpA", conductorId: 3, conductorNombre: "Iván Peña", estado: "Entregado" },
  { id: "V-0002", clienteId: 1, clienteNombre: "Comercial Andes SpA", conductorId: 3, conductorNombre: "Iván Peña", estado: "En tránsito" },
  { id: "V-0004", clienteId: 2, clienteNombre: "Distribuidora Sur Ltda.", conductorId: null, conductorNombre: null, estado: "Solicitado" },
]

function Panel() {
  const { trips, vehiculos, conductores, clientes, maintenance, fuelLogs, toast, asignarViaje, cancelarViaje, registrarMantencion } = useFleet()
  return (
    <div>
      <p>viajes: {trips.length}</p>
      <p>vehiculos: {vehiculos.length}</p>
      <p>conductores: {conductores.map((c) => c.nombre).join(",") || "ninguno"}</p>
      <p>clientes: {clientes.map((c) => c.nombre).join(",") || "ninguno"}</p>
      <p>mantenciones: {maintenance.length}</p>
      <p>cargas: {fuelLogs.length}</p>
      <p>aviso: {toast?.msg ?? "ninguno"}</p>
      <button onClick={() => asignarViaje("V-0004", "EF9012", 2)}>asignar</button>
      <button onClick={() => cancelarViaje("V-0004")}>cancelar</button>
      <button onClick={() => registrarMantencion({ vehiculo: "EF9012", tipo: "Preventivo", detalle: "Aceite", fecha: "2999-01-01" })}>
        programar
      </button>
    </div>
  )
}

const renderPanel = (rol, extra = {}) => {
  sesion.usuario = { id: 1, nombre: "Usuario", rol, clienteId: 1, conductorId: 2, ...extra }
  return render(
    <FleetProvider>
      <Panel />
    </FleetProvider>
  )
}

describe("FleetProvider con la API", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fleetApi.listarViajes.mockResolvedValue(viajes)
    fleetApi.listarVehiculos.mockResolvedValue([{ patente: "EF9012" }, { patente: "AB1234" }])
    fleetApi.listarConductores.mockResolvedValue([{ id: 2, nombre: "Marcela Toro" }])
    fleetApi.listarClientes.mockResolvedValue([{ id: 1, nombre: "Comercial Andes SpA" }])
    fleetApi.listarMantenciones.mockResolvedValue([{ id: "M-001" }])
    fleetApi.listarCombustible.mockResolvedValue([])
  })

  it("muestra un mensaje de carga y luego entrega los datos", async () => {
    renderPanel("SUPERVISOR")

    expect(screen.getByRole("status")).toHaveTextContent("Cargando datos de la flota")
    expect(await screen.findByText("viajes: 3")).toBeInTheDocument()
    expect(screen.getByText("vehiculos: 2")).toBeInTheDocument()
    expect(screen.getByText("conductores: Marcela Toro")).toBeInTheDocument()
  })

  it("el supervisor solo pide los recursos que su rol puede leer", async () => {
    renderPanel("SUPERVISOR")
    await screen.findByText("viajes: 3")

    expect(fleetApi.listarViajes).toHaveBeenCalled()
    expect(fleetApi.listarVehiculos).toHaveBeenCalled()
    expect(fleetApi.listarConductores).toHaveBeenCalled()
    expect(fleetApi.listarClientes).toHaveBeenCalled()
    expect(fleetApi.listarMantenciones).not.toHaveBeenCalled()
    expect(fleetApi.listarCombustible).not.toHaveBeenCalled()
  })

  it("el cliente solo pide sus viajes y deriva conductores y clientes desde ellos", async () => {
    renderPanel("CLIENTE")

    expect(await screen.findByText("viajes: 3")).toBeInTheDocument()
    expect(fleetApi.listarVehiculos).not.toHaveBeenCalled()
    expect(fleetApi.listarConductores).not.toHaveBeenCalled()
    expect(fleetApi.listarClientes).not.toHaveBeenCalled()
    expect(screen.getByText("conductores: Iván Peña")).toBeInTheDocument()
    expect(screen.getByText("clientes: Comercial Andes SpA,Distribuidora Sur Ltda.")).toBeInTheDocument()
  })

  it("el conductor pide sus viajes y sus cargas de combustible", async () => {
    renderPanel("CONDUCTOR")
    await screen.findByText("viajes: 3")

    expect(fleetApi.listarViajes).toHaveBeenCalled()
    expect(fleetApi.listarCombustible).toHaveBeenCalled()
    expect(fleetApi.listarVehiculos).not.toHaveBeenCalled()
  })

  it("mantenimiento pide vehículos y mantenciones pero no viajes", async () => {
    renderPanel("MANTENIMIENTO")

    expect(await screen.findByText("mantenciones: 1")).toBeInTheDocument()
    expect(fleetApi.listarViajes).not.toHaveBeenCalled()
    expect(screen.getByText("viajes: 0")).toBeInTheDocument()
  })

  it("llama a la API, recarga los datos y avisa al asignar un viaje", async () => {
    fleetApi.asignarViaje.mockResolvedValueOnce({})
    const user = userEvent.setup()
    renderPanel("SUPERVISOR")
    await screen.findByText("viajes: 3")

    await user.click(screen.getByRole("button", { name: "asignar" }))

    expect(fleetApi.asignarViaje).toHaveBeenCalledWith("V-0004", "EF9012", 2)
    expect(await screen.findByText("aviso: Viaje V-0004 asignado a EF9012 / Marcela Toro.")).toBeInTheDocument()
    expect(fleetApi.listarViajes).toHaveBeenCalledTimes(2)
  })

  it("muestra el mensaje del servidor cuando una acción es rechazada", async () => {
    fleetApi.cancelarViaje.mockRejectedValueOnce(new Error("Solo se puede cancelar un viaje SOLICITADO o ASIGNADO"))
    const user = userEvent.setup()
    renderPanel("SUPERVISOR")
    await screen.findByText("viajes: 3")

    await user.click(screen.getByRole("button", { name: "cancelar" }))

    expect(
      await screen.findByText("aviso: Solo se puede cancelar un viaje SOLICITADO o ASIGNADO")
    ).toBeInTheDocument()
    expect(fleetApi.listarViajes).toHaveBeenCalledTimes(1)
  })

  it("avisa que la mantención quedó programada cuando la fecha es futura", async () => {
    fleetApi.registrarMantencion.mockResolvedValueOnce({})
    const user = userEvent.setup()
    renderPanel("MANTENIMIENTO")
    await screen.findByText("mantenciones: 1")

    await user.click(screen.getByRole("button", { name: "programar" }))

    expect(await screen.findByText("aviso: Mantención programada.")).toBeInTheDocument()
  })

  it("permite reintentar cuando la carga inicial falla", async () => {
    fleetApi.listarViajes.mockRejectedValueOnce(new Error("No se pudo conectar con el servidor."))
    const user = userEvent.setup()
    renderPanel("SUPERVISOR")

    expect(await screen.findByText("No se pudo conectar con el servidor.")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Reintentar" }))

    await waitFor(() => expect(screen.getByText("viajes: 3")).toBeInTheDocument())
  })

  it("lanza un error claro si useFleet se usa fuera del proveedor", () => {
    const consola = vi.spyOn(console, "error").mockImplementation(() => {})

    expect(() => render(<Panel />)).toThrow("useFleet debe usarse dentro de FleetProvider")

    consola.mockRestore()
  })
})
