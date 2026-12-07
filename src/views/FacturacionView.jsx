import { useEffect, useState } from "react"
import { Alert, Button, Card, Col, Form, Modal, Row, Table } from "react-bootstrap"
import { useFleet } from "../context/useFleet"
import { fleetApi } from "../api/fleetApi"
import RoleHead from "../components/RoleHead"
import Badge from "../components/Badge"
import { fmtCLP } from "../utils/format"

const ESTADO_FACTURA_CLASE = {
  BORRADOR: "b-solicitado",
  EMITIDA: "b-disponible",
  ANULADA: "b-cancelado",
}

function FacturacionView() {
  const { trips, clientes } = useFleet()

  const [facturas, setFacturas] = useState([])
  const [notasCredito, setNotasCredito] = useState([])
  const [filtroEstado, setFiltroEstado] = useState("")
  const [mensajeError, setMensajeError] = useState("")
  const [mensajeOk, setMensajeOk] = useState("")

  const [formNueva, setFormNueva] = useState({
    viajeId: "",
    descuentoPct: 0,
    formaPago: "Transferencia",
    observacion: "",
  })

  const [editando, setEditando] = useState(null)
  const [formEdit, setFormEdit] = useState({
    descuentoPct: 0,
    formaPago: "Transferencia",
    observacion: "",
  })

  const [aEliminar, setAEliminar] = useState(null)
  const [aAnular, setAAnular] = useState(null)
  const [motivoAnulacion, setMotivoAnulacion] = useState("")

  const cargarDatos = async (estadoFiltro = filtroEstado) => {
    setMensajeError("")
    try {
      const [facs, ncs] = await Promise.all([
        fleetApi.listarFacturas(estadoFiltro || undefined),
        fleetApi.listarNotasCredito(),
      ])
      setFacturas(Array.isArray(facs) ? facs : [])
      setNotasCredito(Array.isArray(ncs) ? ncs : [])
    } catch (err) {
      setMensajeError(err?.message || "No se pudieron cargar las facturas.")
    }
  }

  useEffect(() => {
    cargarDatos(filtroEstado)
  }, [filtroEstado])

  useEffect(() => {
    if (!formNueva.viajeId && trips.length > 0) {
      setFormNueva((prev) => ({ ...prev, viajeId: trips[0].id }))
    }
  }, [trips, formNueva.viajeId])

  const handleCrearFactura = async (e) => {
    e.preventDefault()
    setMensajeError("")
    setMensajeOk("")
    if (!formNueva.viajeId) {
      setMensajeError("Debes seleccionar un viaje para generar la factura.")
      return
    }
    try {
      await fleetApi.crearFactura({
        viajeId: formNueva.viajeId,
        descuentoPct: Number(formNueva.descuentoPct) || 0,
        formaPago: formNueva.formaPago,
        observacion: formNueva.observacion.trim(),
      })
      setMensajeOk("Factura creada en estado borrador.")
      setFormNueva((prev) => ({ ...prev, descuentoPct: 0, observacion: "" }))
      await cargarDatos()
    } catch (err) {
      setMensajeError(err?.message || "Error al crear la factura.")
    }
  }

  const abrirEditar = (fac) => {
    setEditando(fac)
    setFormEdit({
      descuentoPct: fac.descuentoPct ?? 0,
      formaPago: fac.formaPago ?? "Transferencia",
      observacion: fac.observacion ?? "",
    })
  }

  const guardarEdicion = async (e) => {
    e.preventDefault()
    if (!editando) return
    setMensajeError("")
    setMensajeOk("")
    try {
      await fleetApi.actualizarFactura(editando.id ?? editando.numero, {
        descuentoPct: Number(formEdit.descuentoPct) || 0,
        formaPago: formEdit.formaPago,
        observacion: formEdit.observacion.trim(),
      })
      setEditando(null)
      setMensajeOk("Borrador de factura actualizado.")
      await cargarDatos()
    } catch (err) {
      setMensajeError(err?.message || "Error al actualizar la factura.")
    }
  }

  const handleEmitir = async (fac) => {
    setMensajeError("")
    setMensajeOk("")
    try {
      await fleetApi.emitirFactura(fac.id ?? fac.numero)
      setMensajeOk("Factura emitida correctamente.")
      await cargarDatos()
    } catch (err) {
      setMensajeError(err?.message || "No se pudo emitir la factura.")
    }
  }

  const confirmarEliminar = async () => {
    if (!aEliminar) return
    setMensajeError("")
    setMensajeOk("")
    try {
      await fleetApi.eliminarFactura(aEliminar.id ?? aEliminar.numero)
      setAEliminar(null)
      setMensajeOk("Borrador de factura eliminado.")
      await cargarDatos()
    } catch (err) {
      setMensajeError(err?.message || "No se pudo eliminar la factura.")
    }
  }

  const abrirAnular = (fac) => {
    setAAnular(fac)
    setMotivoAnulacion("")
  }

  const confirmarAnular = async (e) => {
    e.preventDefault()
    if (!aAnular) return
    if (!motivoAnulacion.trim()) {
      setMensajeError("Debes indicar un motivo para anular la factura.")
      return
    }
    setMensajeError("")
    setMensajeOk("")
    try {
      await fleetApi.anularFactura(aAnular.id ?? aAnular.numero, { motivo: motivoAnulacion.trim() })
      setAAnular(null)
      setMotivoAnulacion("")
      setMensajeOk("Factura anulada y nota de crédito emitida.")
      await cargarDatos()
    } catch (err) {
      setMensajeError(err?.message || "No se pudo anular la factura.")
    }
  }

  const nombreCliente = (fac) => {
    if (fac.clienteNombre) return fac.clienteNombre
    const cli = clientes.find((c) => c.id === fac.clienteId)
    return cli?.nombre ?? fac.clienteId ?? "—"
  }

  const montoDe = (fac) => fac.total ?? fac.montoTotal ?? fac.monto ?? 0

  return (
    <>
      <RoleHead
        title="Facturación y cobranza"
        description="Crea borradores desde viajes, edita antes de emitir, emite facturas, anula con nota de crédito y revisa el historial."
      />

      {mensajeError && (
        <Alert variant="danger" dismissible onClose={() => setMensajeError("")}>
          {mensajeError}
        </Alert>
      )}
      {mensajeOk && (
        <Alert variant="success" dismissible onClose={() => setMensajeOk("")}>
          {mensajeOk}
        </Alert>
      )}

      <Row className="g-4">
        <Col lg={4}>
          <Card>
            <Card.Body>
              <Card.Title as="h3">Nueva factura (borrador)</Card.Title>
              <Form onSubmit={handleCrearFactura}>
                <Form.Group className="mb-3" controlId="fac-viaje">
                  <Form.Label>Viaje</Form.Label>
                  <Form.Select
                    value={formNueva.viajeId}
                    onChange={(e) => setFormNueva((p) => ({ ...p, viajeId: e.target.value }))}
                    required
                  >
                    {trips.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.id} — {t.origen} → {t.destino} ({fmtCLP(t.costo)})
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3" controlId="fac-descuento">
                  <Form.Label>Descuento (%)</Form.Label>
                  <Form.Control
                    type="number"
                    min={0}
                    max={100}
                    value={formNueva.descuentoPct}
                    onChange={(e) => setFormNueva((p) => ({ ...p, descuentoPct: e.target.value }))}
                  />
                </Form.Group>

                <Form.Group className="mb-3" controlId="fac-pago">
                  <Form.Label>Forma de pago</Form.Label>
                  <Form.Select
                    value={formNueva.formaPago}
                    onChange={(e) => setFormNueva((p) => ({ ...p, formaPago: e.target.value }))}
                  >
                    <option value="Transferencia">Transferencia</option>
                    <option value="Crédito 30 días">Crédito 30 días</option>
                    <option value="Efectivo">Efectivo</option>
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3" controlId="fac-obs">
                  <Form.Label>Observación</Form.Label>
                  <Form.Control
                    value={formNueva.observacion}
                    onChange={(e) => setFormNueva((p) => ({ ...p, observacion: e.target.value }))}
                    placeholder="Opcional"
                  />
                </Form.Group>

                <Button type="submit" className="w-100">
                  Guardar borrador
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={8}>
          <Card>
            <Card.Body>
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <Card.Title as="h3" className="mb-0">
                  Facturas
                </Card.Title>
                <Form.Select
                  size="sm"
                  style={{ maxWidth: 200 }}
                  aria-label="Filtrar facturas por estado"
                  value={filtroEstado}
                  onChange={(e) => setFiltroEstado(e.target.value)}
                >
                  <option value="">Todos los estados</option>
                  <option value="BORRADOR">Borrador</option>
                  <option value="EMITIDA">Emitida</option>
                  <option value="ANULADA">Anulada</option>
                </Form.Select>
              </div>

              {facturas.length === 0 ? (
                <div className="empty">No hay facturas para el filtro seleccionado.</div>
              ) : (
                <Table responsive hover size="sm" className="align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Folio / ID</th>
                      <th>Cliente</th>
                      <th>Viaje</th>
                      <th>Total</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {facturas.map((fac) => {
                      const estado = fac.estado ?? "BORRADOR"
                      const idFac = fac.id ?? fac.numero
                      return (
                        <tr key={idFac}>
                          <td>{fac.folio ?? idFac}</td>
                          <td>{nombreCliente(fac)}</td>
                          <td>{fac.viajeCodigo ?? fac.viajeId ?? "—"}</td>
                          <td>{fmtCLP(montoDe(fac))}</td>
                          <td>
                            <Badge clase={ESTADO_FACTURA_CLASE[estado] ?? "b-solicitado"}>{estado}</Badge>
                          </td>
                          <td>
                            <div className="d-flex flex-wrap gap-1">
                              {estado === "BORRADOR" && (
                                <>
                                  <Button size="sm" variant="primary" onClick={() => handleEmitir(fac)}>
                                    Emitir
                                  </Button>
                                  <Button size="sm" variant="outline-secondary" onClick={() => abrirEditar(fac)}>
                                    Editar
                                  </Button>
                                  <Button size="sm" variant="outline-danger" onClick={() => setAEliminar(fac)}>
                                    Eliminar
                                  </Button>
                                </>
                              )}
                              {estado === "EMITIDA" && (
                                <Button size="sm" variant="outline-danger" onClick={() => abrirAnular(fac)}>
                                  Anular
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <h3 className="section-title">Notas de crédito</h3>
      <Card>
        <Card.Body>
          {notasCredito.length === 0 ? (
            <div className="empty">No hay notas de crédito registradas.</div>
          ) : (
            <Table responsive hover size="sm" className="align-middle mb-0">
              <thead>
                <tr>
                  <th>Folio / ID</th>
                  <th>Factura</th>
                  <th>Motivo</th>
                  <th>Monto</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {notasCredito.map((nc, idx) => (
                  <tr key={nc.id ?? nc.folio ?? idx}>
                    <td>{nc.folio ?? nc.id ?? idx + 1}</td>
                    <td>{nc.facturaFolio ?? nc.facturaId ?? "—"}</td>
                    <td>{nc.motivo ?? "—"}</td>
                    <td>{fmtCLP(nc.monto ?? nc.total ?? 0)}</td>
                    <td>{nc.fecha ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      <Modal show={Boolean(editando)} onHide={() => setEditando(null)} centered>
        <Form onSubmit={guardarEdicion}>
          <Modal.Header closeButton>
            <Modal.Title>Editar borrador de factura</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group className="mb-3" controlId="fe-descuento">
              <Form.Label>Descuento (%)</Form.Label>
              <Form.Control
                type="number"
                min={0}
                max={100}
                value={formEdit.descuentoPct}
                onChange={(e) => setFormEdit((p) => ({ ...p, descuentoPct: e.target.value }))}
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="fe-pago">
              <Form.Label>Forma de pago</Form.Label>
              <Form.Select
                value={formEdit.formaPago}
                onChange={(e) => setFormEdit((p) => ({ ...p, formaPago: e.target.value }))}
              >
                <option value="Transferencia">Transferencia</option>
                <option value="Crédito 30 días">Crédito 30 días</option>
                <option value="Efectivo">Efectivo</option>
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3" controlId="fe-obs">
              <Form.Label>Observación</Form.Label>
              <Form.Control
                value={formEdit.observacion}
                onChange={(e) => setFormEdit((p) => ({ ...p, observacion: e.target.value }))}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button type="button" variant="secondary" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary">
              Guardar cambios
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <Modal show={Boolean(aEliminar)} onHide={() => setAEliminar(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Confirmar eliminación</Modal.Title>
        </Modal.Header>
        <Modal.Body>¿Seguro que deseas eliminar este borrador de factura?</Modal.Body>
        <Modal.Footer>
          <Button type="button" variant="secondary" onClick={() => setAEliminar(null)}>
            Cancelar
          </Button>
          <Button type="button" variant="danger" onClick={confirmarEliminar}>
            Eliminar
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal show={Boolean(aAnular)} onHide={() => setAAnular(null)} centered>
        <Form onSubmit={confirmarAnular}>
          <Modal.Header closeButton>
            <Modal.Title>Anular factura (genera nota de crédito)</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group controlId="fa-motivo">
              <Form.Label>Motivo de anulación</Form.Label>
              <Form.Control
                value={motivoAnulacion}
                onChange={(e) => setMotivoAnulacion(e.target.value)}
                placeholder="Ej: Error en tarifa o servicio cancelado"
                required
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button type="button" variant="secondary" onClick={() => setAAnular(null)}>
              Cancelar
            </Button>
            <Button type="submit" variant="danger">
              Anular y emitir nota de crédito
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  )
}

export default FacturacionView