import { describe, expect, it } from "vitest"
import { validar } from "./validar"

describe("validar", () => {
  it("valida campos de texto requeridos, min, max, patron y validarCampo", () => {
    const campos = [
      {
        nombre: "patente",
        etiqueta: "Patente",
        tipo: "text",
        requerido: true,
        min: 5,
        max: 8,
        patron: /^[A-Za-z0-9]{5,8}$/,
        mensajePatron: "La patente debe tener entre 5 y 8 caracteres alfanuméricos.",
      },
      {
        nombre: "nota",
        etiqueta: "Nota",
        tipo: "text",
        requerido: false,
        validarCampo: (val) => (val === "prohibido" ? "No permitido" : ""),
      },
    ]

    expect(validar({}, campos)).toEqual({
      patente: "Patente es obligatorio.",
    })

    expect(validar({ patente: "AB" }, campos)).toEqual({
      patente: "Patente debe tener al menos 5 caracteres.",
    })

    expect(validar({ patente: "ABCDEFGHI" }, campos)).toEqual({
      patente: "Patente no puede superar los 8 caracteres.",
    })

    expect(validar({ patente: "AB-123" }, campos)).toEqual({
      patente: "La patente debe tener entre 5 y 8 caracteres alfanuméricos.",
    })

    expect(validar({ patente: "ABCD12", nota: "prohibido" }, campos)).toEqual({
      nota: "No permitido",
    })

    expect(validar({ patente: "ABCD12", nota: "ok" }, campos)).toEqual({})
  })

  it("valida campos numéricos (obligatorio, inválido, min, max, patron)", () => {
    const campos = [
      {
        nombre: "anio",
        etiqueta: "Año",
        tipo: "number",
        requerido: true,
        min: 1990,
        max: 2100,
      },
      {
        nombre: "opcionalNum",
        etiqueta: "Opcional",
        tipo: "number",
        requerido: false,
        min: 0,
      },
    ]

    expect(validar({}, campos)).toEqual({
      anio: "Año es obligatorio.",
    })

    expect(validar({ anio: "abc" }, campos)).toEqual({
      anio: "Año debe ser un número válido.",
    })

    expect(validar({ anio: 1980 }, campos)).toEqual({
      anio: "Año debe ser mayor o igual a 1990.",
    })

    expect(validar({ anio: 2150 }, campos)).toEqual({
      anio: "Año debe ser menor o igual a 2100.",
    })

    expect(validar({ anio: 2024 }, campos)).toEqual({})
  })

  it("valida campos checkbox requeridos", () => {
    const campos = [
      {
        nombre: "activo",
        etiqueta: "Activo",
        tipo: "checkbox",
        requerido: true,
      },
    ]

    expect(validar({ activo: false }, campos)).toEqual({
      activo: "Debes marcar activo.",
    })

    expect(validar({ activo: true }, campos)).toEqual({})
  })
})