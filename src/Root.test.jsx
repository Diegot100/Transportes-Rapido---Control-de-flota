import { render, screen } from "@testing-library/react"
import { beforeEach, describe, it, expect, vi } from "vitest"
import Root from "./Root"

const auth = vi.hoisted(() => ({ valor: { usuario: null, verificando: false, login: () => {} } }))

vi.mock("./auth/useAuth", () => ({ useAuth: () => auth.valor }))
vi.mock("./context/FleetProvider", () => ({ FleetProvider: ({ children }) => <div data-testid="flota">{children}</div> }))
vi.mock("./App", () => ({ default: () => <p>aplicación</p> }))

describe("Root", () => {
  beforeEach(() => {
    auth.valor = { usuario: null, verificando: false, login: () => {} }
  })

  it("muestra el inicio de sesión cuando no hay sesión", () => {
    render(<Root />)

    expect(screen.getByRole("button", { name: "Ingresar" })).toBeInTheDocument()
    expect(screen.queryByText("aplicación")).not.toBeInTheDocument()
  })

  it("espera a verificar la sesión guardada antes de decidir qué mostrar", () => {
    auth.valor = { usuario: null, verificando: true, login: () => {} }
    render(<Root />)

    expect(screen.getByRole("status")).toHaveTextContent("Verificando sesión")
    expect(screen.queryByRole("button", { name: "Ingresar" })).not.toBeInTheDocument()
  })

  it("muestra la aplicación dentro del proveedor de flota cuando hay sesión", () => {
    auth.valor = { usuario: { id: 1, rol: "ADMIN" }, verificando: false, login: () => {} }
    render(<Root />)

    expect(screen.getByTestId("flota")).toContainElement(screen.getByText("aplicación"))
    expect(screen.queryByRole("button", { name: "Ingresar" })).not.toBeInTheDocument()
  })
})
