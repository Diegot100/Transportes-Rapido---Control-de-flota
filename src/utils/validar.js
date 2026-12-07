const textoVacio = (valor) => valor === undefined || valor === null || String(valor).trim() === ""

const esNumeroInvalido = (valor) => {
  if (valor === "" || valor === null || valor === undefined) return true
  const num = Number(valor)
  return Number.isNaN(num) || !Number.isFinite(num)
}

export function validar(valores = {}, campos = [], filaActual = null) {
  const errores = {}

  for (const campo of campos) {
    const {
      nombre,
      etiqueta = nombre,
      tipo = "text",
      requerido = false,
      min,
      max,
      patron,
      mensajePatron,
      validarCampo,
    } = campo

    const valor = valores[nombre]

    if (tipo === "checkbox") {
      if (requerido && !valor) {
        errores[nombre] = `Debes marcar ${etiqueta.toLowerCase()}.`
      }
      continue
    }

    if (tipo === "number") {
      if (textoVacio(valor)) {
        if (requerido) {
          errores[nombre] = `${etiqueta} es obligatorio.`
        }
        continue
      }

      if (esNumeroInvalido(valor)) {
        errores[nombre] = `${etiqueta} debe ser un número válido.`
        continue
      }

      const num = Number(valor)
      if (min !== undefined && num < min) {
        errores[nombre] = `${etiqueta} debe ser mayor o igual a ${min}.`
        continue
      }
      if (max !== undefined && num > max) {
        errores[nombre] = `${etiqueta} debe ser menor o igual a ${max}.`
        continue
      }
      if (patron) {
        const regex = patron instanceof RegExp ? patron : new RegExp(patron)
        if (!regex.test(String(valor).trim())) {
          errores[nombre] = mensajePatron || `${etiqueta} no cumple el formato requerido.`
          continue
        }
      }
      if (typeof validarCampo === "function") {
        const msg = validarCampo(valor, valores, filaActual)
        if (msg) errores[nombre] = msg
      }
      continue
    }

    const texto = valor === undefined || valor === null ? "" : String(valor)
    const limpio = texto.trim()

    if (requerido && limpio === "") {
      errores[nombre] = `${etiqueta} es obligatorio.`
      continue
    }

    if (limpio === "") {
      if (typeof validarCampo === "function") {
        const msg = validarCampo(valor, valores, filaActual)
        if (msg) errores[nombre] = msg
      }
      continue
    }

    if (min !== undefined && limpio.length < min) {
      errores[nombre] = `${etiqueta} debe tener al menos ${min} caracteres.`
      continue
    }

    if (max !== undefined && limpio.length > max) {
      errores[nombre] = `${etiqueta} no puede superar los ${max} caracteres.`
      continue
    }

    if (patron) {
      const regex = patron instanceof RegExp ? patron : new RegExp(patron)
      if (!regex.test(limpio)) {
        errores[nombre] = mensajePatron || `${etiqueta} no cumple el formato requerido.`
        continue
      }
    }

    if (typeof validarCampo === "function") {
      const msg = validarCampo(valor, valores, filaActual)
      if (msg) errores[nombre] = msg
    }
  }

  return errores
}