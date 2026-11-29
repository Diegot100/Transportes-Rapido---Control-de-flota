import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, it, expect, vi } from "vitest"
import LoginView from "./LoginView"

const login = vi.hoisted(() => vi.fn())

vi.mock("../auth/useAuth", () => ({ useAuth: () => ({ login }) }))

describe("LoginView", () => {
  beforeEach(() => {
    login.mockReset()
  })

  it("muestra el formulario de inicio de sesión", () => {
    render(<LoginView />)

    expect(screen.getByRole("heading", { name: "Ruta Control" })).toBeInTheDocument()
    expect(screen.getByLabelText("Usuario")).toBeInTheDocument()
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("type", "password")
    expect(screen.getByRole("button", { name: "Ingresar" })).toBeInTheDocument()
  })

  it("exige usuario y contraseña antes de llamar al servidor", async () => {
    const user = userEvent.setup()
    render(<LoginView />)

    await user.click(screen.getByRole("button", { name: "Ingresar" }))

    expect(screen.getByText("Ingresa tu usuario y tu contraseña.")).toBeInTheDocument()
    expect(login).not.toHaveBeenCalled()
  })

  it("envía las credenciales ingresadas", async () => {
    login.mockResolvedValueOnce({})
    const user = userEvent.setup()
    render(<LoginView />)

    await user.type(screen.getByLabelText("Usuario"), "supervisor")
    await user.type(screen.getByLabelText("Contraseña"), "clave-segura")
    await user.click(screen.getByRole("button", { name: "Ingresar" }))

    expect(login).toHaveBeenCalledWith("supervisor", "clave-segura")
  })

  it("avisa cuando las credenciales son incorrectas", async () => {
    login.mockRejectedValueOnce(Object.assign(new Error("Credenciales inválidas"), { status: 401 }))
    const user = userEvent.setup()
    render(<LoginView />)

    await user.type(screen.getByLabelText("Usuario"), "supervisor")
    await user.type(screen.getByLabelText("Contraseña"), "mala")
    await user.click(screen.getByRole("button", { name: "Ingresar" }))

    expect(await screen.findByText("Usuario o contraseña incorrectos.")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Ingresar" })).toBeEnabled()
  })

  it("muestra el mensaje del error cuando no hay conexión", async () => {
    login.mockRejectedValueOnce(Object.assign(new Error("No se pudo conectar con el servidor."), { status: 0 }))
    const user = userEvent.setup()
    render(<LoginView />)

    await user.type(screen.getByLabelText("Usuario"), "admin")
    await user.type(screen.getByLabelText("Contraseña"), "clave")
    await user.click(screen.getByRole("button", { name: "Ingresar" }))

    expect(await screen.findByText("No se pudo conectar con el servidor.")).toBeInTheDocument()
  })
})
