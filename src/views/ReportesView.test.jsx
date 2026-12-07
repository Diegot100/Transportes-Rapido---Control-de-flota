import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi, beforeEach } from "vitest"
import ReportesView from "./ReportesView"
import { fleetApi } from "../api/fleetApi"

vi.mock("../api/fleetApi", async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    fleetApi: {
      ...actual.fleetApi,
      listarReportesGuardados: vi.fn(),
      reporteVentas: vi.fn(),
      reporteOperacion: vi.fn(),
      guardarReporte: vi.fn(),
      obtenerReporteGuardado: vi.fn(),
      renombrarReporte: vi.fn(),
      eliminarReporte: vi.fn(),
    },
  }
})

const REPORTES_GUARDADOS = [
  {
    id: 1,
    titulo: "Cierre Octubre",
    desde: "2026-10-01",
    hasta: "2026-10-31",
    totalVentas: 1200000,
    totalFacturas: 8,
  },
]

describe("ReportesView", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fleetApi.listarReportesGuardados.mockResolvedValue(REPORTES_GUARDADOS)
    fleetApi.reporteVentas.mockResolvedValue({
      totalVentas: 850000,
      totalFacturas: 5,
    })
    fleetApi.reporteOperacion.mockResolvedValue({
      totalViajes: 12,
      kmTotales: 1450,
    })
    fleetApi.guardarReporte.mockResolvedValue({})
    fleetApi.obtenerReporteGuardado.mockResolvedValue({
      id: 1,
      titulo: "Cierre Octubre",
      desde: "2026-10-01",
      hasta: "2026-10-31",
      totalVentas: 1200000,
    })
    fleetApi.renombrarReporte.mockResolvedValue({})
    fleetApi.eliminarReporte.mockResolvedValue({})
  })

  it("renderiza el historial de reportes guardados y consulta ventas y operación", async () => {
    const user = userEvent.setup()
    render(<ReportesView />)

    expect(await screen.findByText("Cierre Octubre")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Reporte de ventas" }))
    expect(await screen.findByRole("heading", { name: "Reporte de ventas" })).toBeInTheDocument()
    expect(fleetApi.reporteVentas).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Reporte de operación" }))
    expect(await screen.findByRole("heading", { name: "Reporte de operación" })).toBeInTheDocument()
    expect(fleetApi.reporteOperacion).toHaveBeenCalledTimes(1)
  })

  it("guarda, renombre y elimina un reporte del historial", async () => {
    const user = userEvent.setup()
    render(<ReportesView />)

    const inputTitulo = await screen.findByLabelText("Guardar snapshot en historial")
    await user.type(inputTitulo, "Cierre Noviembre")
    await user.click(screen.getByRole("button", { name: "Guardar reporte" }))
    expect(fleetApi.guardarReporte).toHaveBeenCalledWith(
      expect.objectContaining({ titulo: "Cierre Noviembre" })
    )

    const filaReporte = screen.getByText("Cierre Octubre").closest("tr")
    await user.click(within(filaReporte).getByRole("button", { name: "Renombrar" }))
    const inputRenombrar = await screen.findByLabelText("Nuevo título")
    await user.clear(inputRenombrar)
    await user.type(inputRenombrar, "Cierre Octubre Editado")
    await user.click(screen.getByRole("button", { name: "Guardar" }))
    expect(fleetApi.renombrarReporte).toHaveBeenCalledWith(1, { titulo: "Cierre Octubre Editado" })

    await user.click(within(filaReporte).getByRole("button", { name: "Eliminar" }))
    const dialog = await screen.findByRole("dialog")
    await user.click(within(dialog).getByRole("button", { name: "Eliminar" }))
    expect(fleetApi.eliminarReporte).toHaveBeenCalledWith(1)
  })
})