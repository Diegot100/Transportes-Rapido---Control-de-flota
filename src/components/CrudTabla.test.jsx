import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import CrudTabla from "./CrudTabla"

describe("CrudTabla", () => {
  const columnas = [{ clave: "nombre", etiqueta: "Nombre" }]
  const campos = [
    {
      nombre: "nombre",
      etiqueta: "Nombre",
      tipo: "text",
      requerido: true,
      min: 2,
      max: 100,
    },
  ]
  const filas = [{ id: 1, nombre: "Andes Cargo" }]

  it("muestra las filas, valida campos vacíos y crea cuando los datos son válidos", async () => {
    const user = userEvent.setup()
    const onCrear = vi.fn().mockResolvedValue(true)

    render(
      <CrudTabla
        titulo="Clientes"
        columnas={columnas}
        campos={campos}
        filas={filas}
        idDe={(f) => f.id}
        onCrear={onCrear}
      />
    )

    expect(screen.getByText("Andes Cargo")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /nuevo/i }))
    await user.click(screen.getByRole("button", { name: /guardar/i }))

    expect(onCrear).not.toHaveBeenCalled()
    expect(screen.getByText(/obligatorio/i)).toBeInTheDocument()

    const input = screen.getByLabelText(/nombre/i)
    await user.clear(input)
    await user.type(input, "Sur Logística")
    await user.click(screen.getByRole("button", { name: /guardar/i }))

    expect(onCrear).toHaveBeenCalledTimes(1)
    expect(onCrear).toHaveBeenCalledWith(expect.objectContaining({ nombre: "Sur Logística" }))
  })

  it("precarga los valores al editar y pide confirmación antes de eliminar", async () => {
    const user = userEvent.setup()
    const onEditar = vi.fn().mockResolvedValue(true)
    const onEliminar = vi.fn().mockResolvedValue(true)

    render(
      <CrudTabla
        titulo="Clientes"
        columnas={columnas}
        campos={campos}
        filas={filas}
        idDe={(f) => f.id}
        onEditar={onEditar}
        onEliminar={onEliminar}
      />
    )

    await user.click(screen.getByRole("button", { name: /editar/i }))
    const input = screen.getByLabelText(/nombre/i)
    expect(input).toHaveValue("Andes Cargo")

    await user.clear(input)
    await user.type(input, "Andes Actualizado")
    await user.click(screen.getByRole("button", { name: /guardar/i }))

    expect(onEditar).toHaveBeenCalledTimes(1)
    expect(onEditar).toHaveBeenCalledWith(
      filas[0],
      expect.objectContaining({ nombre: "Andes Actualizado" })
    )

    await user.click(screen.getByRole("button", { name: /eliminar/i }))
    const dialog = await screen.findByRole("dialog")
    await user.click(within(dialog).getByRole("button", { name: /eliminar|confirmar/i }))

    expect(onEliminar).toHaveBeenCalledTimes(1)
    expect(onEliminar).toHaveBeenCalledWith(filas[0])
  })
})