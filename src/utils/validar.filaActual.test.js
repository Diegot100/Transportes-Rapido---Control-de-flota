import { describe, expect, it, vi } from "vitest"
import { validar } from "./validar"

describe("validar - tercer argumento filaActual", () => {
  const campos = [
    {
      nombre: "password",
      etiqueta: "Contraseña",
      tipo: "password",
      validarCampo: (val, _vals, filaActual) =>
        !filaActual && !String(val || "").trim() ? "La contraseña es obligatoria al crear un usuario." : null,
    },
  ]

  it("exige la contraseña al crear (sin fila actual)", () => {
    expect(validar({ password: "" }, campos)).toEqual({
      password: "La contraseña es obligatoria al crear un usuario.",
    })
  })

  it("permite dejar la contraseña vacía al editar (con fila actual)", () => {
    expect(validar({ password: "" }, campos, { id: 2 })).toEqual({})
  })

  it("le pasa la fila actual a validarCampo", () => {
    const validarCampo = vi.fn().mockReturnValue(null)
    const fila = { id: 9 }

    validar({ codigo: "abc" }, [{ nombre: "codigo", tipo: "text", validarCampo }], fila)

    expect(validarCampo).toHaveBeenCalledWith("abc", { codigo: "abc" }, fila)
  })
})
