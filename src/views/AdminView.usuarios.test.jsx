import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import AdminView from "./AdminView"
import { MemoryFleetProvider as FleetProvider } from "../testing/MemoryFleetProvider"
import { fleetApi } from "../api/fleetApi"

vi.mock("../api/fleetApi", async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    fleetApi: {
      ...actual.fleetApi,
      listarUsuarios: vi.fn(),
      crearUsuario: vi.fn(),
      actualizarUsuario: vi.fn(),
      eliminarUsuario: vi.fn(),
    },
  }
})

const USUARIOS = [
  { id: 1, username: "admin", nombre: "Administrador del sistema", rol: "ADMIN", activo: true },
  { id: 2, username: "hector", nombre: "Héctor Rojas", rol: "CONDUCTOR", conductorId: 1, activo: true },
]

async function abrirPestanaUsuarios(user) {
  render(
    <FleetProvider>
      <AdminView />
    </FleetProvider>
  )
  await user.click(screen.getByRole("tab", { name: "Usuarios" }))
  await screen.findByText("hector")
  const titulo = screen.getByRole("heading", { name: "Usuarios" })
  return titulo.parentElement
}

describe("AdminView - pestaña Usuarios", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fleetApi.listarUsuarios.mockResolvedValue(USUARIOS)
    fleetApi.crearUsuario.mockResolvedValue({})
    fleetApi.actualizarUsuario.mockResolvedValue({})
    fleetApi.eliminarUsuario.mockResolvedValue(null)
  })

  it("lista los usuarios que entrega el backend", async () => {
    const user = userEvent.setup()
    await abrirPestanaUsuarios(user)

    expect(within(screen.getByText("hector").closest("table")).getByText("admin")).toBeInTheDocument()
    expect(within(screen.getByText("hector").closest("tr")).getByText("Héctor Rojas")).toBeInTheDocument()
    expect(fleetApi.listarUsuarios).toHaveBeenCalled()
  })

  it("filtra los usuarios por rol consultando al backend", async () => {
    const user = userEvent.setup()
    await abrirPestanaUsuarios(user)

    await user.selectOptions(screen.getByLabelText("Filtrar usuarios por rol"), "CONDUCTOR")

    expect(fleetApi.listarUsuarios).toHaveBeenLastCalledWith("CONDUCTOR")
  })

  it("ofrece solo los roles que existen en el backend", async () => {
    const user = userEvent.setup()
    const cabecera = await abrirPestanaUsuarios(user)

    await user.click(within(cabecera).getByRole("button", { name: "Nuevo" }))
    const dialogo = await screen.findByRole("dialog")
    const valores = within(dialogo)
      .getByLabelText("Rol")
      .querySelectorAll("option")
    expect([...valores].map((o) => o.value)).toEqual([
      "ADMIN",
      "JEFE",
      "SUPERVISOR",
      "MANTENIMIENTO",
      "CONDUCTOR",
      "CLIENTE",
    ])
  })

  it("crea un usuario nuevo", async () => {
    const user = userEvent.setup()
    const cabecera = await abrirPestanaUsuarios(user)

    await user.click(within(cabecera).getByRole("button", { name: "Nuevo" }))
    const dialogo = await screen.findByRole("dialog")

    await user.type(within(dialogo).getByLabelText("Usuario"), "pedro.test")
    await user.type(within(dialogo).getByLabelText("Nombre completo"), "Pedro Soto")
    await user.type(within(dialogo).getByLabelText("Contraseña"), "Prueba1234")
    await user.selectOptions(within(dialogo).getByLabelText("Rol"), "SUPERVISOR")
    await user.click(within(dialogo).getByRole("button", { name: "Guardar" }))

    expect(fleetApi.crearUsuario).toHaveBeenCalledWith(
      expect.objectContaining({
        username: "pedro.test",
        nombre: "Pedro Soto",
        password: "Prueba1234",
        rol: "SUPERVISOR",
        activo: true,
      })
    )
  })

  it("no envía el formulario vacío y muestra los errores en el campo", async () => {
    const user = userEvent.setup()
    const cabecera = await abrirPestanaUsuarios(user)

    await user.click(within(cabecera).getByRole("button", { name: "Nuevo" }))
    const dialogo = await screen.findByRole("dialog")
    await user.click(within(dialogo).getByRole("button", { name: "Guardar" }))

    expect(await within(dialogo).findByText("Usuario es obligatorio.")).toBeInTheDocument()
    expect(within(dialogo).getByText("Nombre completo es obligatorio.")).toBeInTheDocument()
    expect(within(dialogo).getByText("La contraseña es obligatoria al crear un usuario.")).toBeInTheDocument()
    expect(fleetApi.crearUsuario).not.toHaveBeenCalled()
  })

  it("rechaza un usuario con caracteres no permitidos", async () => {
    const user = userEvent.setup()
    const cabecera = await abrirPestanaUsuarios(user)

    await user.click(within(cabecera).getByRole("button", { name: "Nuevo" }))
    const dialogo = await screen.findByRole("dialog")
    await user.type(within(dialogo).getByLabelText("Usuario"), "pedro soto")
    await user.click(within(dialogo).getByRole("button", { name: "Guardar" }))

    expect(
      await within(dialogo).findByText("El usuario solo puede contener letras, números, puntos, guiones o guion bajo.")
    ).toBeInTheDocument()
    expect(fleetApi.crearUsuario).not.toHaveBeenCalled()
  })

  it("edita un usuario sin pedir la contraseña de nuevo", async () => {
    const user = userEvent.setup()
    await abrirPestanaUsuarios(user)

    const fila = screen.getByText("hector").closest("tr")
    await user.click(within(fila).getByRole("button", { name: "Editar" }))
    const dialogo = await screen.findByRole("dialog")

    const nombre = within(dialogo).getByLabelText("Nombre completo")
    await user.clear(nombre)
    await user.type(nombre, "Héctor R.")
    await user.click(within(dialogo).getByRole("button", { name: "Guardar" }))

    expect(fleetApi.actualizarUsuario).toHaveBeenCalledTimes(1)
    const [id, payload] = fleetApi.actualizarUsuario.mock.calls[0]
    expect(id).toBe(2)
    expect(payload).toEqual(expect.objectContaining({ nombre: "Héctor R.", rol: "CONDUCTOR" }))
    expect(payload).not.toHaveProperty("password")
  })

  it("elimina un usuario después de confirmar", async () => {
    const user = userEvent.setup()
    await abrirPestanaUsuarios(user)

    const fila = screen.getByText("hector").closest("tr")
    await user.click(within(fila).getByRole("button", { name: "Eliminar" }))
    const dialogo = await screen.findByRole("dialog")
    await user.click(within(dialogo).getByRole("button", { name: "Eliminar" }))

    expect(fleetApi.eliminarUsuario).toHaveBeenCalledWith(2)
  })
})
