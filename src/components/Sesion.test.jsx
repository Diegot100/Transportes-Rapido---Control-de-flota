import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, vi } from "vitest"
import Sidebar from "./Sidebar"
import Topbar from "./Topbar"
import { ROLES } from "./roles.jsx"

describe("Sidebar con sesión", () => {
  it("puede mostrar solo los roles que recibe", () => {
    render(<Sidebar currentRole="jefe" roles={ROLES.filter((r) => r.id === "jefe")} onLogout={vi.fn()} />)

    expect(screen.getByRole("button", { name: "Jefe de flota" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Cliente" })).not.toBeInTheDocument()
  })

  it("no falla al elegir un rol cuando no hay onChange", async () => {
    const user = userEvent.setup()
    render(<Sidebar currentRole="jefe" roles={ROLES.filter((r) => r.id === "jefe")} />)

    await user.click(screen.getByRole("button", { name: "Jefe de flota" }))

    expect(screen.getByRole("button", { name: "Jefe de flota" })).toHaveClass("active")
  })

  it("cierra la sesión desde el menú lateral", async () => {
    const user = userEvent.setup()
    const onLogout = vi.fn()
    render(<Sidebar currentRole="admin" onLogout={onLogout} />)

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }))

    expect(onLogout).toHaveBeenCalledTimes(1)
  })

  it("cierra la sesión desde el panel móvil", async () => {
    const user = userEvent.setup()
    const onLogout = vi.fn()
    render(<Sidebar currentRole="admin" onLogout={onLogout} />)

    await user.click(screen.getByRole("button", { name: "Abrir menú" }))
    const panel = await screen.findByRole("dialog")
    await user.click(within(panel).getByRole("button", { name: /Cerrar sesión/ }))

    expect(onLogout).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())
  })

  it("no muestra el botón de cerrar sesión si no se entrega la acción", () => {
    render(<Sidebar currentRole="admin" />)

    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).not.toBeInTheDocument()
  })
})

describe("Topbar con sesión", () => {
  const usuario = { nombre: "Marcela Toro", rol: "CONDUCTOR" }

  it("muestra el nombre, el rol y las iniciales del usuario", () => {
    render(<Topbar usuario={usuario} onLogout={vi.fn()} />)

    expect(screen.getByText("Marcela Toro")).toBeInTheDocument()
    expect(screen.getByText("Conductor")).toBeInTheDocument()
    expect(screen.getByText("MT")).toBeInTheDocument()
  })

  it("cierra la sesión desde el botón", async () => {
    const user = userEvent.setup()
    const onLogout = vi.fn()
    render(<Topbar usuario={usuario} onLogout={onLogout} />)

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }))

    expect(onLogout).toHaveBeenCalledTimes(1)
  })

  it("sin usuario muestra el avatar genérico y no ofrece cerrar sesión", () => {
    render(<Topbar />)

    expect(screen.getByText("TR")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).not.toBeInTheDocument()
  })
})

describe("Sidebar en páginas sin un rol activo", () => {
  it("no falla cuando la ruta actual no corresponde a ninguna vista", () => {
    render(<Sidebar currentRole={undefined} roles={ROLES.filter((r) => r.id === "jefe")} onLogout={vi.fn()} />)

    expect(screen.getByText("Ruta Control")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Jefe de flota" })).not.toHaveClass("active")
  })
})
