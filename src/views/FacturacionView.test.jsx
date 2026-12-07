import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi, beforeEach } from "vitest"
import FacturacionView from "./FacturacionView"
import { MemoryFleetProvider as FleetProvider } from "../testing/MemoryFleetProvider"
import { fleetApi } from "../api/fleetApi"

vi.mock("../api/fleetApi", async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    fleetApi: {
      ...actual.fleetApi,
      listarFacturas: vi.fn(),
      listarNotasCredito: vi.fn(),
      crearFactura: vi.fn(),
      actualizarFactura: vi.fn(),
      emitirFactura: vi.fn(),
      anularFactura: vi.fn(),
    },
  }
})

const FACTURAS_MUESTRA = [
  {
    id: 1,
    folio: "FAC-0001",
    viajeCodigo: "V-0001",
    clienteNombre: "Andes",
    total: 150000,
    estado: "BORRADOR",
    descuentoPct: 0,
    formaPago: "TRANSFERENCIA",
    observacion: "",
  },
  {
    id: 2,
    folio: "FAC-0002",
    viajeCodigo: "V-0002",
    clienteNombre: "Sur",
    total: 240000,
    estado: "EMITIDA",
  },
  {
    id: 3,
    folio: "FAC-0003",
    viajeCodigo: "V-0003",
    clienteNombre: "Robles",
    total: 95000,
    estado: "ANULADA",
  },
]

const NOTAS_MUESTRA = [
  {
    id: 10,
    folio: "NC-0001",
    facturaFolio: "FAC-0003",
    motivo: "Error en monto",
    monto: 95000,
  },
]

describe("FacturacionView", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fleetApi.listarFacturas.mockResolvedValue(FACTURAS_MUESTRA)
    fleetApi.listarNotasCredito.mockResolvedValue(NOTAS_MUESTRA)
    fleetApi.crearFactura.mockResolvedValue({})
    fleetApi.actualizarFactura.mockResolvedValue({})
    fleetApi.emitirFactura.mockResolvedValue({})
    fleetApi.anularFactura.mockResolvedValue({})
  })

  it("renderiza facturas, notas de crédito y muestra acciones según el estado", async () => {
    render(
      <FleetProvider>
        <FacturacionView />
      </FleetProvider>
    )

    const [tablaFacturas, tablaNotas] = await screen.findAllByRole("table")
    expect(within(tablaFacturas).getByText("FAC-0001")).toBeInTheDocument()
    expect(within(tablaFacturas).getByText("FAC-0002")).toBeInTheDocument()
    expect(within(tablaFacturas).getByText("FAC-0003")).toBeInTheDocument()
    expect(within(tablaNotas).getByText("NC-0001")).toBeInTheDocument()
    expect(within(tablaNotas).getByText("FAC-0003")).toBeInTheDocument()

    const filaBorrador = within(tablaFacturas).getByText("FAC-0001").closest("tr")
    expect(within(filaBorrador).getByRole("button", { name: "Emitir" })).toBeInTheDocument()
    expect(within(filaBorrador).getByRole("button", { name: "Editar" })).toBeInTheDocument()

    const filaEmitida = within(tablaFacturas).getByText("FAC-0002").closest("tr")
    expect(within(filaEmitida).getByRole("button", { name: "Anular" })).toBeInTheDocument()
    expect(within(filaEmitida).queryByRole("button", { name: "Emitir" })).not.toBeInTheDocument()

    const filaAnulada = within(tablaFacturas).getByText("FAC-0003").closest("tr")
    expect(within(filaAnulada).queryByRole("button", { name: "Emitir" })).not.toBeInTheDocument()
    expect(within(filaAnulada).queryByRole("button", { name: "Anular" })).not.toBeInTheDocument()
  })

  it("emite una factura en BORRADOR y anula una EMITIDA con motivo", async () => {
    const user = userEvent.setup()

    render(
      <FleetProvider>
        <FacturacionView />
      </FleetProvider>
    )

    const [tablaFacturas] = await screen.findAllByRole("table")
    const filaBorrador = within(tablaFacturas).getByText("FAC-0001").closest("tr")
    await user.click(within(filaBorrador).getByRole("button", { name: "Emitir" }))
    expect(fleetApi.emitirFactura).toHaveBeenCalledWith(1)

    const filaEmitida = within(tablaFacturas).getByText("FAC-0002").closest("tr")
    await user.click(within(filaEmitida).getByRole("button", { name: "Anular" }))

    const inputMotivo = await screen.findByLabelText("Motivo de anulación")
    await user.type(inputMotivo, "Cliente canceló servicio")
    await user.click(screen.getByRole("button", { name: "Confirmar anulación" }))

    expect(fleetApi.anularFactura).toHaveBeenCalledWith(2, { motivo: "Cliente canceló servicio" })
  })
})