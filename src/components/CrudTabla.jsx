import { useEffect, useState } from "react"
import { Button, Col, Form, Modal, Row, Table } from "react-bootstrap"
import { validar } from "../utils/validar"

const valoresIniciales = (campos = [], fila = null) => {
  const base = {}
  for (const campo of campos) {
    if (fila && fila[campo.nombre] !== undefined && fila[campo.nombre] !== null) {
      base[campo.nombre] = fila[campo.nombre]
    } else if (campo.valorInicial !== undefined) {
      base[campo.nombre] = campo.valorInicial
    } else if (campo.tipo === "checkbox") {
      base[campo.nombre] = false
    } else if (campo.tipo === "select" && campo.opciones?.length) {
      base[campo.nombre] = campo.opciones[0].valor ?? campo.opciones[0]
    } else {
      base[campo.nombre] = ""
    }
  }
  return base
}

export default function CrudTabla({
  titulo,
  columnas = [],
  filas = [],
  campos = [],
  idDe = (fila) => fila.id,
  onCrear,
  onEditar,
  onEliminar,
  puedeEditar = () => true,
  puedeEliminar = () => true,
}) {
  const [modalAbierto, setModalAbierto] = useState(false)
  const [filaEditando, setFilaEditando] = useState(null)
  const [valores, setValores] = useState(() => valoresIniciales(campos))
  const [errores, setErrores] = useState({})
  const [enviando, setEnviando] = useState(false)

  const [filaAEliminar, setFilaAEliminar] = useState(null)
  const [eliminando, setEliminando] = useState(false)

  useEffect(() => {
    if (!modalAbierto) return
    setValores(valoresIniciales(campos, filaEditando))
    setErrores({})
    setEnviando(false)
  }, [modalAbierto, filaEditando, campos])

  const abrirNuevo = () => {
    setFilaEditando(null)
    setModalAbierto(true)
  }

  const abrirEditar = (fila) => {
    setFilaEditando(fila)
    setModalAbierto(true)
  }

  const cerrarModal = () => {
    if (enviando) return
    setModalAbierto(false)
    setFilaEditando(null)
    setErrores({})
  }

  const handleCambio = (campo, evento) => {
    const { nombre, tipo } = campo
    const nuevoValor =
      tipo === "checkbox"
        ? evento.target.checked
        : tipo === "number"
          ? evento.target.value === ""
            ? ""
            : Number(evento.target.value)
          : evento.target.value

    setValores((prev) => ({ ...prev, [nombre]: nuevoValor }))
    if (errores[nombre]) {
      setErrores((prev) => {
        const copia = { ...prev }
        delete copia[nombre]
        return copia
      })
    }
  }

  const handleSubmit = async (evento) => {
    evento.preventDefault()
    const camposActivos = campos.filter((c) => (typeof c.visible === "function" ? c.visible(valores) : true))
    const nuevosErrores = validar(valores, camposActivos, filaEditando)
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores)
      return
    }

    setEnviando(true)
    try {
      const resultado = filaEditando ? await onEditar?.(filaEditando, valores) : await onCrear?.(valores)
      if (resultado !== false) {
        setModalAbierto(false)
        setFilaEditando(null)
        setErrores({})
      }
    } finally {
      setEnviando(false)
    }
  }

  const confirmarEliminar = async () => {
    if (!filaAEliminar) return
    setEliminando(true)
    try {
      await onEliminar?.(filaAEliminar)
      setFilaAEliminar(null)
    } finally {
      setEliminando(false)
    }
  }

  const renderizarCampo = (campo) => {
    if (typeof campo.visible === "function" && !campo.visible(valores)) {
      return null
    }

    const inputId = `crud-${campo.nombre}`
    const errorMsg = errores[campo.nombre]
    const esInvalido = Boolean(errorMsg)

    if (campo.tipo === "checkbox") {
      return (
        <Form.Group key={campo.nombre} className="mb-3" controlId={inputId}>
          <Form.Check
            type="checkbox"
            label={campo.etiqueta}
            checked={Boolean(valores[campo.nombre])}
            onChange={(e) => handleCambio(campo, e)}
            isInvalid={esInvalido}
          />
          {esInvalido && <Form.Control.Feedback type="invalid">{errorMsg}</Form.Control.Feedback>}
        </Form.Group>
      )
    }

    if (campo.tipo === "select") {
      return (
        <Form.Group key={campo.nombre} className="mb-3" controlId={inputId}>
          <Form.Label htmlFor={inputId}>{campo.etiqueta}</Form.Label>
          <Form.Select
            value={valores[campo.nombre] ?? ""}
            onChange={(e) => handleCambio(campo, e)}
            required={Boolean(campo.requerido)}
            isInvalid={esInvalido}
          >
            {(campo.opciones ?? []).map((op) => {
              const val = typeof op === "object" ? op.valor : op
              const lbl = typeof op === "object" ? op.etiqueta : op
              return (
                <option key={String(val)} value={val}>
                  {lbl}
                </option>
              )
            })}
          </Form.Select>
          {esInvalido && <Form.Control.Feedback type="invalid">{errorMsg}</Form.Control.Feedback>}
        </Form.Group>
      )
    }

    return (
      <Form.Group key={campo.nombre} className="mb-3" controlId={inputId}>
        <Form.Label htmlFor={inputId}>{campo.etiqueta}</Form.Label>
        <Form.Control
          type={campo.tipo || "text"}
          value={valores[campo.nombre] ?? ""}
          onChange={(e) => handleCambio(campo, e)}
          required={Boolean(campo.requerido)}
          autoComplete={campo.autoComplete}
          min={campo.tipo === "number" ? campo.min : undefined}
          max={campo.tipo === "number" ? campo.max : undefined}
          maxLength={campo.tipo !== "number" ? campo.max : undefined}
          isInvalid={esInvalido}
        />
        {esInvalido && <Form.Control.Feedback type="invalid">{errorMsg}</Form.Control.Feedback>}
      </Form.Group>
    )
  }

  const mostrarAcciones = Boolean(onEditar || onEliminar)
  const camposVisibles = campos.filter((c) => (typeof c.visible === "function" ? c.visible(valores) : true))

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 className="h5 mb-0">{titulo}</h3>
        {onCrear && (
          <Button type="button" variant="primary" onClick={abrirNuevo}>
            Nuevo
          </Button>
        )}
      </div>

      <Table responsive striped bordered hover size="sm">
        <thead>
          <tr>
            {columnas.map((col) => (
              <th key={col.clave}>{col.etiqueta}</th>
            ))}
            {mostrarAcciones && <th>Acciones</th>}
          </tr>
        </thead>
        <tbody>
          {filas.length === 0 ? (
            <tr>
              <td colSpan={columnas.length + (mostrarAcciones ? 1 : 0)} className="text-center text-secondary py-3">
                No hay registros para mostrar.
              </td>
            </tr>
          ) : (
            filas.map((fila) => {
              const key = idDe(fila)
              const editarHabilitado = puedeEditar(fila)
              const eliminarHabilitado = puedeEliminar(fila)
              return (
                <tr key={key}>
                  {columnas.map((col) => (
                    <td key={col.clave}>{typeof col.render === "function" ? col.render(fila) : fila[col.clave]}</td>
                  ))}
                  {mostrarAcciones && (
                    <td>
                      <div className="d-flex gap-2">
                        {onEditar && editarHabilitado && (
                          <Button type="button" size="sm" variant="outline-secondary" onClick={() => abrirEditar(fila)}>
                            Editar
                          </Button>
                        )}
                        {onEliminar && eliminarHabilitado && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-danger"
                            onClick={() => setFilaAEliminar(fila)}
                          >
                            Eliminar
                          </Button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              )
            })
          )}
        </tbody>
      </Table>

      <Modal show={modalAbierto} onHide={cerrarModal} centered>
        <Form noValidate onSubmit={handleSubmit}>
          <Modal.Header closeButton>
            <Modal.Title>{filaEditando ? `Editar ${titulo}` : `Nuevo ${titulo}`}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row>
              {camposVisibles.map((campo) => (
                <Col key={campo.nombre} xs={12} md={campo.anchoMd ?? 12}>
                  {renderizarCampo(campo)}
                </Col>
              ))}
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button type="button" variant="secondary" onClick={cerrarModal} disabled={enviando}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={enviando}>
              {enviando ? "Guardando..." : "Guardar"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <Modal show={Boolean(filaAEliminar)} onHide={() => !eliminando && setFilaAEliminar(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Confirmar eliminación</Modal.Title>
        </Modal.Header>
        <Modal.Body>¿Seguro que deseas eliminar este registro?</Modal.Body>
        <Modal.Footer>
          <Button type="button" variant="secondary" onClick={() => setFilaAEliminar(null)} disabled={eliminando}>
            Cancelar
          </Button>
          <Button type="button" variant="danger" onClick={confirmarEliminar} disabled={eliminando}>
            {eliminando ? "Eliminando..." : "Eliminar"}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  )
}