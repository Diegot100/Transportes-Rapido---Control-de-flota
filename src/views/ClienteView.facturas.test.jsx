import { render, screen } from "@testing-library/react"
import { describe, it, expect, vi, beforeEach } from "vitest"
import ClienteView from "./ClienteView"
import { MemoryFleetProvider as FleetProvider } from "../testing/MemoryFleetProvider"
import { fleetApi } from "../api/fleetApi"

vi.mock("../api/fleetApi", async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    fleetApi: {
      ...actual.fleetApi,
      listarFacturas: vi.fn(),
    },
  }
})

describe("ClienteView - Mis facturas", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("muestra las facturas asociadas al cliente y oculta las de otros clientes", async () => {
    fleetApi.listarFacturas.mockResolvedValue([
      {
        id: 101,
        folio: "F-1001",
        clienteId: 1,
        viajeCodigo: "V-0001",
        total: 1450000,
        estado: "EMITIDA",
        fecha: "2026-11-10",
      },
      {
        id: 102,
        folio: "F-1002",
        clienteId: 2,
        viajeCodigo: "V-0002",
        total: 890000,
        estado: "EMITIDA",
        fecha: "2026-11-12",
      },
    ])

    render(
      <FleetProvider>
        <ClienteView clienteId={1} onChangeCliente={vi.fn()} />
      </FleetProvider>
    )

    expect(await screen.findByText("F-1001")).toBeInTheDocument()
    expect(screen.queryByText("F-1002")).not.toBeInTheDocument()
  })
})