import { render, screen } from "@testing-library/react"
import { describe, it, expect } from "vitest"
import ClienteView from "./ClienteView"
import ConductorView from "./ConductorView"
import { MemoryFleetProvider } from "../testing/MemoryFleetProvider"

describe("vistas con usuario autenticado", () => {
  it("el portal del cliente no ofrece ver como otro cliente", () => {
    render(
      <MemoryFleetProvider>
        <ClienteView clienteId={1} />
      </MemoryFleetProvider>
    )

    expect(screen.queryByRole("combobox", { name: "Cliente" })).not.toBeInTheDocument()
    expect(screen.queryByText("Viendo como")).not.toBeInTheDocument()
  })

  it("la app del conductor no ofrece ver como otro conductor", () => {
    render(
      <MemoryFleetProvider>
        <ConductorView conductorId={1} />
      </MemoryFleetProvider>
    )

    expect(screen.queryByRole("combobox", { name: "Conductor" })).not.toBeInTheDocument()
    expect(screen.queryByText("Viendo como")).not.toBeInTheDocument()
  })
})
