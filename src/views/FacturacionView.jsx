import { useEffect, useMemo, useState } from "react"
import { Alert, Button, Card, Col, Form, Modal, Row, Table } from "react-bootstrap"
import { fleetApi } from "../api/fleetApi"
import { useFleet } from "../context/useFleet"
import RoleHead from "../components/RoleHead"
import Badge from "../components/Badge"
import { fmtCLP } from "../utils/format"

const FORM_INICIAL = {
  viajeId: "",
  descuentoPct: 0,
  formaPago: "TRANSFERENCIA",
  observacion: "",
}

function FacturacionView() {
  const { trips, clientes } = useFleet()

  const [facturas, setFacturas] = useState([])
  const [notasCredito, setNotasCredito] = useState([])
  const [filtroEstado, setFiltroEstado] = useState("")

  const [form, setForm] = useState(FORM_INICIAL)
  const [editando, setEditando] = useState(null)
  const [editForm, setEditForm] = useState({ descuentoPct: 0, formaPago: "TRANSFERENCIA", observacion: "" })

  const [aAnular, setAAnular] = useState(null)
  const [motivoAnulacion, setMotivoAnulacion] = useState("")

  const [mensajeError, setMensajeError] = useState("")
  const [mensajeOk, setMensajeOk] = useState("")

  const viajesDisponibles = useMemo(() => {
    return trips.filter((t) => t.estado !== "Cancelado")
  }, [trips])

  useEffect(() => {
    if (!form.viajeId && viajesDisponibles.length > 0) {
      setForm((prev) => ({ ...prev, viajeId: viajesDisponibles[0].id }))
    }
  }, [viajesDisponibles, form.viajeId])

  const cargarDatos = async (estadoActual = filtroEstado) => {
    try {
      const [listaFacturas, listaNotas] = await Promise.all([
        fleetApi.listarFacturas(estadoActual || undefined),
        fleetApi.listarNotasCredito(),
      ])
      setFacturas(Array.isArray(listaFacturas) ? listaFacturas : [])
      setNotasCredito(Array.isArray(listaNotas) ? listaNotas : [])
    } catch (err) {
      setMensajeError(err?.message || "No se pudieron cargar las facturas.")
    }
  }

  useEffect(() => {
    cargarDatos(filtroEstado)
  }, [filtroEstado])

  const handleCrearBorrador = async (e) => {
    e.preventDefault()
    setMensajeError("")
    setMensajeOk("")
    if (!form.viajeId) {
      setMensajeError("Selecciona un viaje para crear el borrador de factura.")
      return
    }
    try {
      await fleetApi.crearFactura({
        viajeId: form.viajeId,
        descuentoPct: Number(form.descuentoPct) || 0,
        formaPago: form.formaPago,
        observacion: form.observacion.trim(),
      })
      setForm((prev) => ({ ...FORM_INICIAL, viajeId: prev.viajeId }))
      setMensajeOk("Factura borrador creada correctamente.")
      await cargarDatos()
    } catch (err) {
      setMensajeError(err?.message || "No se pudo crear la factura borrador.")
    }
  }

  const abrirEditar = (fac) => {
    setEditando(fac)
    setEditForm({
      descuentoPct: fac.descuentoPct ?? 0,
      formaPago: fac.formaPago ?? "TRANSFERENCIA",
      observacion: fac.observacion ?? "",
    })
  }

  const handleGuardarEdicion = async (e) => {
    e.preventDefault()
    if (!editando) return
    setMensajeError("")
    setMensajeOk("")
    try {
      await fleetApi.actualizarFactura(editando.id, {
        descuentoPct: Number(editForm.descuentoPct) || 0,
        formaPago: editForm.formaPago,
        observacion: editForm.observacion.trim(),
      })
      setEditando(null)
      setMensajeOk("Borrador de factura actualizado.")
      await cargarDatos()
    } catch (err) {
      setMensajeError(err?.message || "No se pudo actualizar la factura.")
    }
  }

  const handleEmitir = async (fac) => {
    setMensajeError("")
    setMensajeOk("")
    try {
      await fleetApi.emitirFactura(fac.id)
      setMensajeOk("Factura emitida correctamente.")
      await cargarDatos()
    } catch (err) {
      setMensajeError(err?.message || "No se pudo emitir la factura.")
    }
  }

  const abrirAnular = (fac) => {
    setAAnular(fac)
    setMotivoAnulacion("")
  }

  const handleConfirmarAnulacion = async (e) => {
    e.preventDefault()
    if (!aAnular) return
    if (!motivoAnulacion.trim()) {
      setMensajeError("Debes indicar un motivo de anulación.")
      return
    }
    setMensajeError("")
    setMensajeOk("")
    try {
      await fleetApi.anularFactura(aAnular.id, { motivo: motivoAnulacion.trim() })
      setAAnular(null)
      setMotivoAnulacion("")
      setMensajeOk("Factura anulada y nota de crédito emitida.")
      await cargarDatos()
    } catch (err) {
      setMensajeError(err?.message || "No se pudo anular la factura.")
    }
  }

  const nombreClienteDe = (fac) => {
    if (fac.clienteNombre) return fac.clienteNombre
    const cli = clientes.find((c) => Number(c.id) === Number(fac.clienteId))
    return cli?.nombre ?? "—"
  }

  const claseEstado = (estado) => {
    if (estado === "EMITIDA") return "b-disponible"
    if (estado === "ANULADA") return "b-cancelado"
    return "b-solicitado"
  }

  return (
    <>
      <RoleHead
        title="Facturación y cobranza"
        description="Crea borradores de factura desde viajes, edítalos, emítelos o anúlalos generando notas de crédito."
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

      <Card className="mb-4">
        <Card.Body>
          <Card.Title as="h3">Nueva factura (borrador)</Card.Title>
          <Form onSubmit={handleCrearBorrador}>
            <Row className="g-3 align-items-end">
              <Col md={4}>
                <Form.Group controlId="fac-viaje">
                  <Form.Label>Viaje</Form.Label>
                  <Form.Select
                    value={form.viajeId}
                    onChange={(e) => setForm((f) => ({ ...f, viajeId: e.target.value }))}
                  >
                    {viajesDisponibles.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.id} · {t.origen} → {t.destino} ({fmtCLP(t.costo)})
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col sm={6} md={2}>
                <Form.Group controlId="fac-descuento">
                  <Form.Label>Descuento (%)</Form.Label>
                  <Form.Control
                    type="number"
                    min={0}
                    max={100}
                    value={form.descuentoPct}
                    onChange={(e) => setForm((f) => ({ ...f, descuentoPct: e.target.value }))}
                  />
                </Form.Group>
              </Col>
              <Col sm={6} md={3}>
                <Form.Group controlId="fac-pago">
                  <Form.Label>Forma de pago</Form.Label>
                  <Form.Select
                    value={form.formaPago}
                    onChange={(e) => setForm((f) => ({ ...f, formaPago: e.target.value }))}
                  >
                    <option value="TRANSFERENCIA">Transferencia</option>
                    <option value="CREDITO_30">Crédito 30 días</option>
                    <option value="EFECTIVO">Efectivo</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group controlId="fac-obs">
                  <Form.Label>Observación</Form.Label>
                  <Form.Control
                    value={form.observacion}
                    onChange={(e) => setForm((f) => ({ ...f, observacion: e.target.value }))}
                    placeholder="Opcional"
                  />
                </Form.Group>
              </Col>
              <Col xs={12}>
                <Button type="submit" variant="primary">
                  Crear borrador
                </Button>
              </Col>
            </Row>
          </Form>
        </Card.Body>
      </Card>

      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
        <h3 className="section-title mb-0">Facturas</h3>
        <Form.Select
          size="sm"
          className="w-auto"
          aria-label="Filtrar por estado"
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
        >
          <option value="">Todos los estados</option>
          <option value="BORRADOR">BORRADOR</option>
          <option value="EMITIDA">EMITIDA</option>
          <option value="ANULADA">ANULADA</option>
        </Form.Select>
      </div>

      <Card className="mb-4">
        <Card.Body>
          {facturas.length === 0 ? (
            <div className="empty">No hay facturas registradas para el filtro seleccionado.</div>
          ) : (
            <Table responsive hover size="sm" className="align-middle mb-0">
              <thead>
                <tr>
                  <th>Folio</th>
                  <th>Viaje</th>
                  <th>Cliente</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {facturas.map((fac) => (
                  <tr key={fac.id}>
                    <td>{fac.folio ?? `FAC-${fac.id}`}</td>
                    <td>{fac.viajeCodigo ?? fac.viajeId ?? "—"}</td>
                    <td>{nombreClienteDe(fac)}</td>
                    <td>{fmtCLP(fac.total ?? fac.montoTotal ?? fac.monto ?? 0)}</td>
                    <td>
                      <Badge clase={claseEstado(fac.estado)}>{fac.estado}</Badge>
                    </td>
                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        {fac.estado === "BORRADOR" && (
                          <>
                            <Button size="sm" variant="outline-secondary" onClick={() => abrirEditar(fac)}>
                              Editar
                            </Button>
                            <Button size="sm" variant="success" onClick={() => handleEmitir(fac)}>
                              Emitir
                            </Button>
                          </>
                        )}
                        {fac.estado === "EMITIDA" && (
                          <Button size="sm" variant="outline-danger" onClick={() => abrirAnular(fac)}>
                            Anular
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      <h3 className="section-title">Notas de crédito</h3>
      <Card>
        <Card.Body>
          {notasCredito.length === 0 ? (
            <div className="empty">No hay notas de crédito emitidas.</div>
          ) : (
            <Table responsive hover size="sm" className="align-middle mb-0">
              <thead>
                <tr>
                  <th>Folio NC</th>
                  <th>Factura</th>
                  <th>Motivo</th>
                  <th>Monto</th>
                </tr>
              </thead>
              <tbody>
                {notasCredito.map((nc, i) => (
                  <tr key={nc.id ?? i}>
                    <td>{nc.folio ?? `NC-${nc.id ?? i + 1}`}</td>
                    <td>{nc.facturaFolio ?? nc.facturaId ?? "—"}</td>
                    <td>{nc.motivo ?? "—"}</td>
                    <td>{fmtCLP(nc.monto ?? nc.total ?? 0)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      <Modal show={Boolean(editando)} onHide={() => setEditando(null)} centered>
        <Form onSubmit={handleGuardarEdicion}>
          <Modal.Header closeButton>
            <Modal.Title>Editar borrador {editando?.folio}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group className="mb-3" controlId="edit-descuento">
              <Form.Label>Descuento (%)</Form.Label>
              <Form.Control
                type="number"
                min={0}
                max={100}
                value={editForm.descuentoPct}
                onChange={(e) => setEditForm((f) => ({ ...f, descuentoPct: e.target.value }))}
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="edit-pago">
              <Form.Label>Forma de pago</Form.Label>
              <Form.Select
                value={editForm.formaPago}
                onChange={(e) => setEditForm((f) => ({ ...f, formaPago: e.target.value }))}
              >
                <option value="TRANSFERENCIA">Transferencia</option>
                <option value="CREDITO_30">Crédito 30 días</option>
                <option value="EFECTIVO">Efectivo</option>
              </Form.Select>
            </Form.Group>
            <Form.Group controlId="edit-obs">
              <Form.Label>Observación</Form.Label>
              <Form.Control
                value={editForm.observacion}
                onChange={(e) => setEditForm((f) => ({ ...f, observacion: e.target.value }))}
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

      <Modal show={Boolean(aAnular)} onHide={() => setAAnular(null)} centered>
        <Form onSubmit={handleConfirmarAnulacion}>
          <Modal.Header closeButton>
            <Modal.Title>Anular factura {aAnular?.folio}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p className="small text-secondary">
              Al anular una factura emitida se generará automáticamente una nota de crédito asociada.
            </p>
            <Form.Group controlId="motivo-anulacion">
              <Form.Label>Motivo de anulación</Form.Label>
              <Form.Control
                value={motivoAnulacion}
                onChange={(e) => setMotivoAnulacion(e.target.value)}
                placeholder="Ej: Error en monto o datos del cliente"
                required
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button type="button" variant="secondary" onClick={() => setAAnular(null)}>
              Cancelar
            </Button>
            <Button type="submit" variant="danger">
              Confirmar anulación
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  )
}

export default FacturacionView