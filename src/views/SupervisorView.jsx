import { useState } from "react"
import { Button, Card, Col, Form, Modal, Row, Table } from "react-bootstrap"
import { useFleet } from "../context/useFleet"
import RoleHead from "../components/RoleHead"
import Badge from "../components/Badge"
import { NovedadesModal } from "../components/TripModals"
import { SERVICE_TYPES, estadoConductorClase, estadoVehiculoClase } from "../data/constants"
import { fmtNum } from "../utils/format"

const COLUMNAS = ["Solicitado", "Asignado", "En tránsito", "Entregado", "Cancelado"]

function SupervisorView() {
  const { trips, vehiculos, conductores, clientes, actualizarViaje, eliminarViaje } = useFleet()
  const [novedadesDe, setNovedadesDe] = useState(null)
  const [viajeEditando, setViajeEditando] = useState(null)
  const [viajeAEliminar, setViajeAEliminar] = useState(null)
  const [formViaje, setFormViaje] = useState({
    clienteId: "",
    origen: "",
    destino: "",
    servicio: "TR002",
    carga: "",
    kmEstimado: "",
  })

  const tripNovedades = trips.find((t) => t.id === novedadesDe)

  const abrirEditarViaje = (trip) => {
    setViajeEditando(trip)
    setFormViaje({
      clienteId: trip.clienteId ?? clientes[0]?.id ?? "",
      origen: trip.origen ?? "",
      destino: trip.destino ?? "",
      servicio: trip.servicio ?? SERVICE_TYPES[0]?.codigo ?? "TR002",
      carga: trip.carga ?? "",
      kmEstimado: trip.kmEstimado ?? "",
    })
  }

  const guardarEdicionViaje = async (e) => {
    e.preventDefault()
    if (!viajeEditando) return
    const ok = await actualizarViaje?.(viajeEditando.id, {
      clienteId: Number(formViaje.clienteId),
      origen: formViaje.origen,
      destino: formViaje.destino,
      servicio: formViaje.servicio,
      carga: formViaje.carga,
      kmEstimado: Number(formViaje.kmEstimado),
    })
    if (ok !== false) setViajeEditando(null)
  }

  const confirmarEliminacionViaje = async () => {
    if (!viajeAEliminar) return
    await eliminarViaje?.(viajeAEliminar.id)
    setViajeAEliminar(null)
  }

  return (
    <>
      <RoleHead
        title="Tablero de despacho"
        description="Asigna vehículos y conductores disponibles a las solicitudes pendientes y sigue cada viaje hasta su entrega."
      />

      <Row xs={1} md={2} xl={5} className="g-3">
        {COLUMNAS.map((col) => {
          const items = trips.filter((t) => t.estado === col)
          return (
            <Col key={col}>
              <div className="board-col h-100">
                <div className="board-col-head">
                  {col} <span className="count">{items.length}</span>
                </div>
                <div className="board-body">
                  {items.length === 0 ? (
                    <p className="small text-secondary p-1 mb-0">Sin viajes.</p>
                  ) : (
                    items.map((t) => (
                      <BoardTile
                        key={t.id}
                        trip={t}
                        col={col}
                        onVerNovedades={setNovedadesDe}
                        onEditarViaje={abrirEditarViaje}
                        onEliminarViaje={setViajeAEliminar}
                      />
                    ))
                  )}
                </div>
              </div>
            </Col>
          )
        })}
      </Row>

      <Row className="g-4 mt-1">
        <Col xl={7}>
          <h3 className="section-title mt-0">Disponibilidad de vehículos</h3>
          <Card>
            <Card.Body>
              <Table responsive hover size="sm" className="align-middle mb-0">
                <thead>
                  <tr>
                    <th>Patente</th>
                    <th>Marca / modelo</th>
                    <th>Tipo</th>
                    <th>Capacidad</th>
                    <th>Kilometraje</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {vehiculos.map((v) => (
                    <tr key={v.patente}>
                      <td>{v.patente}</td>
                      <td>
                        {v.marca} {v.modelo}
                      </td>
                      <td>{v.tipo}</td>
                      <td>{fmtNum(v.capacidad)} kg</td>
                      <td>{fmtNum(v.km)} km</td>
                      <td>
                        <Badge clase={estadoVehiculoClase(v.estado)}>{v.estado}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        </Col>
        <Col xl={5}>
          <h3 className="section-title mt-0">Disponibilidad de conductores</h3>
          <Card>
            <Card.Body>
              <Table responsive hover size="sm" className="align-middle mb-0">
                <thead>
                  <tr>
                    <th>Conductor</th>
                    <th>Licencia</th>
                    <th>Viajes completados</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {conductores.map((c) => (
                    <tr key={c.id}>
                      <td>{c.nombre}</td>
                      <td>{c.licencia}</td>
                      <td>{c.viajesCompletados}</td>
                      <td>
                        <Badge clase={estadoConductorClase(c.estado)}>{c.estado}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {tripNovedades && <NovedadesModal trip={tripNovedades} onClose={() => setNovedadesDe(null)} />}

      <Modal show={Boolean(viajeEditando)} onHide={() => setViajeEditando(null)} centered>
        <Form onSubmit={guardarEdicionViaje}>
          <Modal.Header closeButton>
            <Modal.Title>Editar viaje {viajeEditando?.id}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group className="mb-3" controlId="v-cliente">
              <Form.Label>Cliente</Form.Label>
              <Form.Select
                value={formViaje.clienteId}
                onChange={(e) => setFormViaje((p) => ({ ...p, clienteId: e.target.value }))}
                required
              >
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3" controlId="v-origen">
              <Form.Label>Origen</Form.Label>
              <Form.Control
                value={formViaje.origen}
                onChange={(e) => setFormViaje((p) => ({ ...p, origen: e.target.value }))}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="v-destino">
              <Form.Label>Destino</Form.Label>
              <Form.Control
                value={formViaje.destino}
                onChange={(e) => setFormViaje((p) => ({ ...p, destino: e.target.value }))}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="v-servicio">
              <Form.Label>Servicio</Form.Label>
              <Form.Select
                value={formViaje.servicio}
                onChange={(e) => setFormViaje((p) => ({ ...p, servicio: e.target.value }))}
              >
                {SERVICE_TYPES.map((s) => (
                  <option key={s.codigo} value={s.codigo}>
                    {s.nombre}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3" controlId="v-carga">
              <Form.Label>Carga</Form.Label>
              <Form.Control
                value={formViaje.carga}
                onChange={(e) => setFormViaje((p) => ({ ...p, carga: e.target.value }))}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="v-km">
              <Form.Label>Km estimado</Form.Label>
              <Form.Control
                type="number"
                value={formViaje.kmEstimado}
                onChange={(e) => setFormViaje((p) => ({ ...p, kmEstimado: e.target.value }))}
                required
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button type="button" variant="secondary" onClick={() => setViajeEditando(null)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary">
              Guardar
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <Modal show={Boolean(viajeAEliminar)} onHide={() => setViajeAEliminar(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Confirmar eliminación</Modal.Title>
        </Modal.Header>
        <Modal.Body>¿Seguro que deseas eliminar el viaje {viajeAEliminar?.id}?</Modal.Body>
        <Modal.Footer>
          <Button type="button" variant="secondary" onClick={() => setViajeAEliminar(null)}>
            Cancelar
          </Button>
          <Button type="button" variant="danger" onClick={confirmarEliminacionViaje}>
            Eliminar
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  )
}

function BoardTile({ trip: t, col, onVerNovedades, onEditarViaje, onEliminarViaje }) {
  const { clientes, vehiculos, conductores, asignarViaje, cancelarViaje } = useFleet()
  const cliente = clientes.find((c) => c.id === t.clienteId)
  const conductor = conductores.find((c) => c.id === t.conductorId)

  const vehiculosLibres = vehiculos.filter((v) => v.estado === "Disponible")
  const conductoresLibres = conductores.filter((c) => c.estado === "Disponible")

  const [patente, setPatente] = useState("")
  const [condId, setCondId] = useState("")
  const patenteSel = vehiculosLibres.some((v) => v.patente === patente) ? patente : vehiculosLibres[0]?.patente
  const condSel = conductoresLibres.some((c) => String(c.id) === condId)
    ? condId
    : String(conductoresLibres[0]?.id ?? "")

  return (
    <div className="trip-tile">
      <div className="tt-id">{t.id}</div>
      <div>
        {t.origen} → {t.destino}
      </div>
      <div className="text-secondary">
        {cliente?.nombre} · {t.kmEstimado} km
      </div>
      {t.vehiculo && (
        <div className="text-secondary">
          Vehículo {t.vehiculo}
          {t.conductorId ? " · " + conductor?.nombre : ""}
        </div>
      )}

      {col === "Solicitado" && (
        <>
          {vehiculosLibres.length && conductoresLibres.length ? (
            <div className="d-grid gap-2 mt-2">
              <Form.Select
                size="sm"
                aria-label={`Vehículo para ${t.id}`}
                value={patenteSel}
                onChange={(e) => setPatente(e.target.value)}
              >
                {vehiculosLibres.map((v) => (
                  <option key={v.patente} value={v.patente}>
                    {v.patente} ({v.marca})
                  </option>
                ))}
              </Form.Select>
              <Form.Select
                size="sm"
                aria-label={`Conductor para ${t.id}`}
                value={condSel}
                onChange={(e) => setCondId(e.target.value)}
              >
                {conductoresLibres.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </Form.Select>
              <div className="d-flex gap-2">
                <Button size="sm" className="flex-fill" onClick={() => asignarViaje(t.id, patenteSel, Number(condSel))}>
                  Asignar
                </Button>
                <Button size="sm" variant="outline-secondary" className="flex-fill" onClick={() => cancelarViaje(t.id)}>
                  Cancelar
                </Button>
              </div>
            </div>
          ) : (
            <>
              <p className="small text-danger mt-2 mb-2">Sin recursos libres ahora mismo.</p>
              <Button size="sm" variant="outline-secondary" onClick={() => cancelarViaje(t.id)}>
                Cancelar
              </Button>
            </>
          )}
          <div className="d-flex gap-2 mt-2">
            <Button size="sm" variant="outline-primary" className="flex-fill" onClick={() => onEditarViaje(t)}>
              Editar
            </Button>
            <Button size="sm" variant="outline-danger" className="flex-fill" onClick={() => onEliminarViaje(t)}>
              Eliminar
            </Button>
          </div>
        </>
      )}

      {(col === "Asignado" || col === "En tránsito") && (
        <Button size="sm" variant="outline-secondary" className="mt-2" onClick={() => onVerNovedades(t.id)}>
          Ver novedades ({t.novedades.length})
        </Button>
      )}
    </div>
  )
}

export default SupervisorView