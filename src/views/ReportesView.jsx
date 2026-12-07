import { useEffect, useState } from "react"
import { Alert, Button, Card, Col, Form, Modal, Row, Table } from "react-bootstrap"
import { fleetApi } from "../api/fleetApi"
import RoleHead from "../components/RoleHead"
import { fmtCLP, fmtNum } from "../utils/format"

function fechaHoyISO() {
  return new Date().toISOString().slice(0, 10)
}

function fechaHaceUnMesISO() {
  const d = new Date()
  d.setMonth(d.getMonth() - 1)
  return d.toISOString().slice(0, 10)
}

function ReportesView() {
  const [desde, setDesde] = useState(fechaHaceUnMesISO())
  const [hasta, setHasta] = useState(fechaHoyISO())

  const [reporteVentasData, setReporteVentasData] = useState(null)
  const [reporteOperacionData, setReporteOperacionData] = useState(null)
  const [reporteActivo, setReporteActivo] = useState(null)

  const [tituloGuardar, setTituloGuardar] = useState("")
  const [guardados, setGuardados] = useState([])

  const [renombrando, setRenombrando] = useState(null)
  const [nuevoTitulo, setNuevoTitulo] = useState("")
  const [aEliminar, setAEliminar] = useState(null)

  const [mensajeError, setMensajeError] = useState("")
  const [mensajeOk, setMensajeOk] = useState("")

  const cargarGuardados = async () => {
    try {
      const lista = await fleetApi.listarReportesGuardados()
      setGuardados(Array.isArray(lista) ? lista : [])
    } catch {
      setGuardados([])
    }
  }

  useEffect(() => {
    cargarGuardados()
  }, [])

  const consultarVentas = async (e) => {
    e?.preventDefault?.()
    setMensajeError("")
    setMensajeOk("")
    if (!desde || !hasta) {
      setMensajeError("Debes indicar las fechas 'Desde' y 'Hasta'.")
      return
    }
    try {
      const data = await fleetApi.reporteVentas(desde, hasta)
      setReporteVentasData(data)
      setReporteActivo({ tipo: "ventas", desde, hasta, data })
    } catch (err) {
      setMensajeError(err?.message || "No se pudo obtener el reporte de ventas.")
    }
  }

  const consultarOperacion = async () => {
    setMensajeError("")
    setMensajeOk("")
    if (!desde || !hasta) {
      setMensajeError("Debes indicar las fechas 'Desde' y 'Hasta'.")
      return
    }
    try {
      const data = await fleetApi.reporteOperacion(desde, hasta)
      setReporteOperacionData(data)
      setReporteActivo({ tipo: "operacion", desde, hasta, data })
    } catch (err) {
      setMensajeError(err?.message || "No se pudo obtener el reporte de operación.")
    }
  }

  const handleGuardarReporte = async (e) => {
    e.preventDefault()
    setMensajeError("")
    setMensajeOk("")
    if (!tituloGuardar.trim()) {
      setMensajeError("Ingresa un título para guardar el reporte.")
      return
    }
    try {
      await fleetApi.guardarReporte({
        titulo: tituloGuardar.trim(),
        desde,
        hasta,
      })
      setTituloGuardar("")
      setMensajeOk("Reporte guardado en el historial.")
      await cargarGuardados()
    } catch (err) {
      setMensajeError(err?.message || "No se pudo guardar el reporte.")
    }
  }

  const handleVerGuardado = async (rep) => {
    setMensajeError("")
    try {
      const detalle = await fleetApi.obtenerReporteGuardado(rep.id)
      setReporteActivo({
        tipo: "guardado",
        titulo: rep.titulo,
        desde: detalle?.desde ?? rep.desde,
        hasta: detalle?.hasta ?? rep.hasta,
        data: detalle ?? rep,
      })
    } catch (err) {
      setMensajeError(err?.message || "No se pudo cargar el detalle del reporte guardado.")
    }
  }

  const abrirRenombrar = (rep) => {
    setRenombrando(rep)
    setNuevoTitulo(rep.titulo ?? "")
  }

  const guardarRenombre = async (e) => {
    e.preventDefault()
    if (!renombrando || !nuevoTitulo.trim()) return
    setMensajeError("")
    setMensajeOk("")
    try {
      await fleetApi.renombrarReporte(renombrando.id, { titulo: nuevoTitulo.trim() })
      setRenombrando(null)
      setNuevoTitulo("")
      setMensajeOk("Nombre del reporte actualizado.")
      await cargarGuardados()
    } catch (err) {
      setMensajeError(err?.message || "No se pudo renombrar el reporte.")
    }
  }

  const confirmarEliminar = async () => {
    if (!aEliminar) return
    setMensajeError("")
    setMensajeOk("")
    try {
      await fleetApi.eliminarReporte(aEliminar.id)
      if (reporteActivo?.data?.id === aEliminar.id) {
        setReporteActivo(null)
      }
      setAEliminar(null)
      setMensajeOk("Reporte eliminado del historial.")
      await cargarGuardados()
    } catch (err) {
      setMensajeError(err?.message || "No se pudo eliminar el reporte.")
    }
  }

  const renderMetricasReporte = (info) => {
    if (!info) return null
    const d = info.data ?? info
    const filas = Array.isArray(d.detalle) ? d.detalle : Array.isArray(d.items) ? d.items : []

    return (
      <Card className="mt-3">
        <Card.Body>
          <Card.Title as="h3">
            {info.titulo
              ? `Reporte guardado: ${info.titulo}`
              : info.tipo === "operacion"
                ? "Reporte de operación"
                : "Reporte de ventas"}
          </Card.Title>
          <p className="small text-secondary">
            Rango: <strong>{info.desde ?? d.desde ?? "—"}</strong> al <strong>{info.hasta ?? d.hasta ?? "—"}</strong>
          </p>

          <Row xs={1} md={3} className="g-3 mb-3">
            {d.totalVentas !== undefined && (
              <Col>
                <Card body className="kpi h-100">
                  <div className="num">{fmtCLP(d.totalVentas)}</div>
                  <div className="lbl">Total ventas</div>
                </Card>
              </Col>
            )}
            {d.totalFacturas !== undefined && (
              <Col>
                <Card body className="kpi h-100">
                  <div className="num">{fmtNum(d.totalFacturas)}</div>
                  <div className="lbl">Facturas emitidas</div>
                </Card>
              </Col>
            )}
            {d.totalViajes !== undefined && (
              <Col>
                <Card body className="kpi h-100">
                  <div className="num">{fmtNum(d.totalViajes)}</div>
                  <div className="lbl">Viajes registrados</div>
                </Card>
              </Col>
            )}
            {d.kmTotales !== undefined && (
              <Col>
                <Card body className="kpi h-100">
                  <div className="num">{fmtNum(d.kmTotales)} km</div>
                  <div className="lbl">Kilómetros recorridos</div>
                </Card>
              </Col>
            )}
            {d.litrosCombustible !== undefined && (
              <Col>
                <Card body className="kpi h-100">
                  <div className="num">{fmtNum(d.litrosCombustible)} L</div>
                  <div className="lbl">Combustible consumido</div>
                </Card>
              </Col>
            )}
          </Row>

          {filas.length > 0 ? (
            <Table responsive hover size="sm" className="align-middle mb-0">
              <thead>
                <tr>
                  {Object.keys(filas[0])
                    .slice(0, 6)
                    .map((col) => (
                      <th key={col}>{col}</th>
                    ))}
                </tr>
              </thead>
              <tbody>
                {filas.map((fila, i) => (
                  <tr key={fila.id ?? i}>
                    {Object.keys(filas[0])
                      .slice(0, 6)
                      .map((col) => (
                        <td key={col}>{String(fila[col] ?? "—")}</td>
                      ))}
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <pre className="small bg-light p-3 rounded mb-0 overflow-auto">{JSON.stringify(d, null, 2)}</pre>
          )}
        </Card.Body>
      </Card>
    )
  }

  return (
    <>
      <RoleHead
        title="Reportes y análisis"
        description="Consulta métricas de ventas y operación por rango de fechas, guarda reportes y gestiona tu historial."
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
          <Form onSubmit={consultarVentas}>
            <Row className="g-3 align-items-end">
              <Col sm={6} md={3}>
                <Form.Group controlId="rep-desde">
                  <Form.Label>Desde</Form.Label>
                  <Form.Control type="date" value={desde} onChange={(e) => setDesde(e.target.value)} required />
                </Form.Group>
              </Col>
              <Col sm={6} md={3}>
                <Form.Group controlId="rep-hasta">
                  <Form.Label>Hasta</Form.Label>
                  <Form.Control type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} required />
                </Form.Group>
              </Col>
              <Col md={6}>
                <div className="d-flex flex-wrap gap-2">
                  <Button type="submit" variant="primary">
                    Reporte de ventas
                  </Button>
                  <Button type="button" variant="outline-primary" onClick={consultarOperacion}>
                    Reporte de operación
                  </Button>
                </div>
              </Col>
            </Row>
          </Form>

          <Form onSubmit={handleGuardarReporte} className="mt-3 pt-3 border-top">
            <Row className="g-2 align-items-end">
              <Col sm={8} md={6}>
                <Form.Group controlId="rep-titulo">
                  <Form.Label>Guardar snapshot en historial</Form.Label>
                  <Form.Control
                    value={tituloGuardar}
                    onChange={(e) => setTituloGuardar(e.target.value)}
                    placeholder="Ej: Cierre mensual noviembre"
                  />
                </Form.Group>
              </Col>
              <Col sm={4} md="auto">
                <Button type="submit" variant="secondary">
                  Guardar reporte
                </Button>
              </Col>
            </Row>
          </Form>
        </Card.Body>
      </Card>

      {renderMetricasReporte(reporteActivo)}
      {!reporteActivo && reporteVentasData && renderMetricasReporte({ tipo: "ventas", desde, hasta, data: reporteVentasData })}
      {!reporteActivo && reporteOperacionData && renderMetricasReporte({ tipo: "operacion", desde, hasta, data: reporteOperacionData })}

      <h3 className="section-title">Reportes guardados</h3>
      <Card>
        <Card.Body>
          {guardados.length === 0 ? (
            <div className="empty">No hay reportes guardados en el historial.</div>
          ) : (
            <Table responsive hover size="sm" className="align-middle mb-0">
              <thead>
                <tr>
                  <th>Título</th>
                  <th>Desde</th>
                  <th>Hasta</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {guardados.map((rep) => (
                  <tr key={rep.id}>
                    <td>{rep.titulo}</td>
                    <td>{rep.desde ?? "—"}</td>
                    <td>{rep.hasta ?? "—"}</td>
                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        <Button size="sm" variant="outline-primary" onClick={() => handleVerGuardado(rep)}>
                          Ver
                        </Button>
                        <Button size="sm" variant="outline-secondary" onClick={() => abrirRenombrar(rep)}>
                          Renombrar
                        </Button>
                        <Button size="sm" variant="outline-danger" onClick={() => setAEliminar(rep)}>
                          Eliminar
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      <Modal show={Boolean(renombrando)} onHide={() => setRenombrando(null)} centered>
        <Form onSubmit={guardarRenombre}>
          <Modal.Header closeButton>
            <Modal.Title>Renombrar reporte</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group controlId="rep-renombrar">
              <Form.Label>Nuevo título</Form.Label>
              <Form.Control
                value={nuevoTitulo}
                onChange={(e) => setNuevoTitulo(e.target.value)}
                required
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button type="button" variant="secondary" onClick={() => setRenombrando(null)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary">
              Guardar
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <Modal show={Boolean(aEliminar)} onHide={() => setAEliminar(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Confirmar eliminación</Modal.Title>
        </Modal.Header>
        <Modal.Body>¿Seguro que deseas eliminar el reporte "{aEliminar?.titulo}"?</Modal.Body>
        <Modal.Footer>
          <Button type="button" variant="secondary" onClick={() => setAEliminar(null)}>
            Cancelar
          </Button>
          <Button type="button" variant="danger" onClick={confirmarEliminar}>
            Eliminar
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  )
}

export default ReportesView