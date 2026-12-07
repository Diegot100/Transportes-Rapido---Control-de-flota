import { useEffect, useState } from "react"
import { Button, Card, Col, Modal, Form, Row, Tab, Tabs, Table } from "react-bootstrap"
import { useFleet } from "../context/useFleet"
import { fleetApi } from "../api/fleetApi"
import RoleHead from "../components/RoleHead"
import Badge from "../components/Badge"
import CrudTabla from "../components/CrudTabla"
import { ESTADO_INFO, SERVICE_TYPES } from "../data/constants"
import { fmtCLP, fmtNum } from "../utils/format"

const KM_POR_LITRO = 3.2
const PATRON_ALFANUM = /^[A-Za-z0-9]+$/
const PATRON_USERNAME = /^[A-Za-z0-9._-]+$/

const ROLES_USUARIO = [
  { valor: "ADMIN", etiqueta: "Administrador" },
  { valor: "JEFE", etiqueta: "Jefe" },
  { valor: "SUPERVISOR", etiqueta: "Supervisor" },
  { valor: "MANTENIMIENTO", etiqueta: "Mantenimiento" },
  { valor: "CONDUCTOR", etiqueta: "Conductor" },
  { valor: "CLIENTE", etiqueta: "Cliente" },
]

function AdminView() {
  const {
    trips,
    conductores,
    clientes,
    vehiculos,
    servicios,
    fuelLogs,
    crearCliente,
    actualizarCliente,
    eliminarCliente,
    crearConductor,
    actualizarConductor,
    eliminarConductor,
    crearVehiculo,
    actualizarVehiculo,
    eliminarVehiculo,
    crearServicio,
    actualizarServicio,
    eliminarServicio,
    actualizarCombustible,
    eliminarCombustible,
  } = useFleet()

  const [usuarios, setUsuarios] = useState([])
  const [filtroRol, setFiltroRol] = useState("")
  const [combEditando, setCombEditando] = useState(null)
  const [combForm, setCombForm] = useState({ viajeId: "", litros: "", costo: "", fecha: "" })
  const [combAEliminar, setCombAEliminar] = useState(null)

  const cargarUsuarios = async (rolActual = filtroRol) => {
    try {
      const data = await fleetApi.listarUsuarios(rolActual || undefined)
      setUsuarios(Array.isArray(data) ? data : [])
    } catch {
      setUsuarios([])
    }
  }

  useEffect(() => {
    cargarUsuarios(filtroRol)
  }, [filtroRol])

  const activos = trips.filter((t) => t.estado !== "Cancelado")
  const costoTotal = activos.reduce((s, t) => s + t.costo, 0)
  const kmTotal = activos.reduce((s, t) => s + t.kmEstimado, 0)
  const consumoEstimado = Math.round(kmTotal / KM_POR_LITRO)
  const litrosReales = fuelLogs.reduce((s, f) => s + f.litros, 0)
  const costoCombustibleReal = fuelLogs.reduce((s, f) => s + f.costo, 0)

  const porServicio = SERVICE_TYPES.map((s) => ({
    ...s,
    cantidad: trips.filter((t) => t.servicio === s.codigo && t.estado !== "Cancelado").length,
  }))
  const maxServ = Math.max(...porServicio.map((s) => s.cantidad), 1)
  const porConductor = conductores.slice().sort((a, b) => b.viajesCompletados - a.viajesCompletados)
  const maxCond = Math.max(...porConductor.map((c) => c.viajesCompletados), 1)

  const camposCliente = [
    { nombre: "nombre", etiqueta: "Nombre", tipo: "text", requerido: true, max: 100, autoComplete: "organization" },
  ]
  const colsCliente = [{ clave: "nombre", etiqueta: "Nombre" }]

  const camposConductor = [
    { nombre: "nombre", etiqueta: "Nombre", tipo: "text", requerido: true, max: 100, autoComplete: "name" },
    {
      nombre: "licencia",
      etiqueta: "Licencia",
      tipo: "text",
      requerido: true,
      max: 10,
      patron: PATRON_ALFANUM,
      mensajePatron: "La licencia debe tener hasta 10 caracteres alfanuméricos.",
    },
    {
      nombre: "estado",
      etiqueta: "Estado",
      tipo: "select",
      requerido: true,
      opciones: [
        { valor: "DISPONIBLE", etiqueta: "Disponible" },
        { valor: "DESCANSO", etiqueta: "Descanso" },
      ],
    },
  ]
  const colsConductor = [
    { clave: "nombre", etiqueta: "Nombre" },
    { clave: "licencia", etiqueta: "Licencia" },
    { clave: "estado", etiqueta: "Estado", render: (c) => <Badge clase="b-disponible">{c.estado}</Badge> },
  ]

  const camposVehiculo = [
    {
      nombre: "patente",
      etiqueta: "Patente",
      tipo: "text",
      requerido: true,
      min: 5,
      max: 8,
      patron: PATRON_ALFANUM,
      mensajePatron: "La patente debe tener entre 5 y 8 caracteres alfanuméricos.",
    },
    { nombre: "marca", etiqueta: "Marca", tipo: "text", requerido: true, max: 50 },
    { nombre: "modelo", etiqueta: "Modelo", tipo: "text", requerido: true, max: 50 },
    { nombre: "anio", etiqueta: "Año", tipo: "number", requerido: true, min: 1990, max: 2100 },
    { nombre: "tipo", etiqueta: "Tipo", tipo: "text", requerido: true, max: 40 },
    {
      nombre: "capacidad",
      etiqueta: "Capacidad (kg)",
      tipo: "number",
      requerido: true,
      min: 1,
      validarCampo: (val) => (Number(val) <= 0 ? "La capacidad debe ser mayor que 0." : null),
    },
    {
      nombre: "km",
      etiqueta: "Kilometraje",
      tipo: "number",
      requerido: true,
      min: 0,
      validarCampo: (val) => (Number(val) < 0 ? "El kilometraje debe ser mayor o igual que 0." : null),
    },
    {
      nombre: "kmUltMant",
      etiqueta: "Km última mantención",
      tipo: "number",
      requerido: true,
      min: 0,
      validarCampo: (val, vals) =>
        Number(val) > Number(vals.km) ? "El km de última mantención no puede ser mayor que el km actual." : null,
    },
  ]
  const colsVehiculo = [
    { clave: "patente", etiqueta: "Patente" },
    { clave: "marca", etiqueta: "Marca" },
    { clave: "modelo", etiqueta: "Modelo" },
    { clave: "anio", etiqueta: "Año" },
    { clave: "capacidad", etiqueta: "Capacidad", render: (v) => `${fmtNum(v.capacidad)} kg` },
    { clave: "km", etiqueta: "Km", render: (v) => `${fmtNum(v.km)} km` },
  ]

  const camposServicio = [
    {
      nombre: "codigo",
      etiqueta: "Código",
      tipo: "text",
      requerido: true,
      min: 3,
      max: 10,
      patron: PATRON_ALFANUM,
      mensajePatron: "El código debe tener entre 3 y 10 caracteres alfanuméricos.",
    },
    { nombre: "nombre", etiqueta: "Nombre", tipo: "text", requerido: true, max: 60 },
    { nombre: "descripcion", etiqueta: "Descripción", tipo: "text", max: 255 },
    {
      nombre: "tarifaBase",
      etiqueta: "Tarifa base",
      tipo: "number",
      requerido: true,
      min: 1,
      validarCampo: (val) => (Number(val) <= 0 ? "La tarifa base debe ser mayor que 0." : null),
    },
    {
      nombre: "tarifaKm",
      etiqueta: "Tarifa por km",
      tipo: "number",
      requerido: true,
      min: 0,
      validarCampo: (val) => (Number(val) < 0 ? "La tarifa por km debe ser mayor o igual que 0." : null),
    },
  ]
  const colsServicio = [
    { clave: "codigo", etiqueta: "Código" },
    { clave: "nombre", etiqueta: "Nombre" },
    { clave: "descripcion", etiqueta: "Descripción" },
    { clave: "tarifaBase", etiqueta: "Tarifa base", render: (s) => fmtCLP(s.tarifaBase) },
    { clave: "tarifaKm", etiqueta: "Tarifa/km", render: (s) => fmtCLP(s.tarifaKm) },
  ]

  const camposUsuario = [
    {
      nombre: "username",
      etiqueta: "Usuario",
      tipo: "text",
      requerido: true,
      min: 3,
      max: 40,
      patron: PATRON_USERNAME,
      mensajePatron: "El usuario solo puede contener letras, números, puntos, guiones o guion bajo.",
    },
    {
      nombre: "nombre",
      etiqueta: "Nombre completo",
      tipo: "text",
      requerido: true,
      max: 100,
      autoComplete: "name",
    },
    {
      nombre: "password",
      etiqueta: "Contraseña",
      tipo: "password",
      min: 4,
      max: 100,
      autoComplete: "new-password",
      validarCampo: (val, _vals, filaActual) =>
        !filaActual && !String(val || "").trim() ? "La contraseña es obligatoria al crear un usuario." : null,
    },
    {
      nombre: "rol",
      etiqueta: "Rol",
      tipo: "select",
      requerido: true,
      opciones: ROLES_USUARIO,
    },
    {
      nombre: "clienteId",
      etiqueta: "Cliente asociado (opcional)",
      tipo: "select",
      opciones: [
        { valor: "", etiqueta: "Sin cliente" },
        ...clientes.map((c) => ({ valor: String(c.id), etiqueta: c.nombre })),
      ],
    },
    {
      nombre: "conductorId",
      etiqueta: "Conductor asociado (opcional)",
      tipo: "select",
      opciones: [
        { valor: "", etiqueta: "Sin conductor" },
        ...conductores.map((c) => ({ valor: String(c.id), etiqueta: c.nombre })),
      ],
    },
    {
      nombre: "activo",
      etiqueta: "Estado de cuenta",
      tipo: "select",
      requerido: true,
      opciones: [
        { valor: "true", etiqueta: "Activo" },
        { valor: "false", etiqueta: "Inactivo" },
      ],
    },
  ]

  const colsUsuario = [
    { clave: "username", etiqueta: "Usuario" },
    { clave: "nombre", etiqueta: "Nombre" },
    { clave: "rol", etiqueta: "Rol", render: (u) => <Badge clase="b-disponible">{u.rol}</Badge> },
    {
      clave: "activo",
      etiqueta: "Estado",
      render: (u) => (
        <Badge clase={u.activo === false ? "b-mantenimiento" : "b-disponible"}>
          {u.activo === false ? "Inactivo" : "Activo"}
        </Badge>
      ),
    },
  ]

  const normalizarPayloadUsuario = (vals, filaActual = null) => {
    const payload = {
      username: String(vals.username ?? "").trim(),
      nombre: String(vals.nombre ?? "").trim(),
      rol: vals.rol,
      clienteId: vals.clienteId ? Number(vals.clienteId) : null,
      conductorId: vals.conductorId ? Number(vals.conductorId) : null,
      activo: vals.activo === false || vals.activo === "false" ? false : true,
    }
    if (String(vals.password ?? "").trim()) {
      payload.password = String(vals.password)
    } else if (!filaActual) {
      payload.password = ""
    }
    return payload
  }

  const handleCrearUsuario = async (vals) => {
    await fleetApi.crearUsuario(normalizarPayloadUsuario(vals))
    await cargarUsuarios()
  }

  const handleEditarUsuario = async (fila, vals) => {
    await fleetApi.actualizarUsuario(fila.id, normalizarPayloadUsuario(vals, fila))
    await cargarUsuarios()
  }

  const handleEliminarUsuario = async (fila) => {
    await fleetApi.eliminarUsuario(fila.id)
    await cargarUsuarios()
  }

  const abrirEditarComb = (f) => {
    setCombEditando(f)
    setCombForm({
      viajeId: f.viajeId ?? "",
      litros: f.litros ?? "",
      costo: f.costo ?? "",
      fecha: f.fecha ?? "",
    })
  }

  const guardarEditarComb = async (e) => {
    e.preventDefault()
    if (!combEditando) return
    const ok = await actualizarCombustible?.(combEditando.id, {
      viajeId: combForm.viajeId,
      litros: Number(combForm.litros),
      costo: Number(combForm.costo),
      fecha: combForm.fecha,
    })
    if (ok !== false) setCombEditando(null)
  }

  const confirmarEliminarComb = async () => {
    if (!combAEliminar) return
    await eliminarCombustible?.(combAEliminar.id)
    setCombAEliminar(null)
  }

  return (
    <>
      <RoleHead
        title="Reportes de gestión"
        description="Utilización de flota, costos operativos, consumo de combustible y productividad de conductores, generados automáticamente."
      />

      <Tabs defaultActiveKey="resumen" className="mb-3">
        <Tab eventKey="resumen" title="Resumen">
          <Row xs={1} md={3} className="g-3 mb-3">
            <Col>
              <Card body className="kpi h-100">
                <div className="num">{fmtCLP(costoTotal)}</div>
                <div className="lbl">Costo operativo acumulado (viajes activos)</div>
              </Card>
            </Col>
            <Col>
              <Card body className="kpi h-100">
                <div className="num">{fmtNum(kmTotal)} km</div>
                <div className="lbl">Kilómetros recorridos (viajes activos)</div>
              </Card>
            </Col>
            <Col>
              <Card body className="kpi h-100">
                <div className="num">{fmtNum(litrosReales)} L</div>
                <div className="lbl">Combustible real registrado por conductores</div>
              </Card>
            </Col>
          </Row>

          <Card body className="small text-secondary mb-4">
            Estimado por rendimiento (3,2 km/l): <strong>{fmtNum(consumoEstimado)} L</strong> · Costo real de combustible
            registrado: <strong>{fmtCLP(costoCombustibleReal)}</strong>{" "}
            {litrosReales > 0 ? (
              <>
                · Diferencia vs. estimado: <strong>{fmtNum(litrosReales - consumoEstimado)} L</strong>
              </>
            ) : (
              "· aún no hay cargas registradas por conductores."
            )}
          </Card>

          <Row className="g-4">
            <Col md={6}>
              <Card className="h-100">
                <Card.Body>
                  <Card.Title as="h3">Viajes por tipo de servicio</Card.Title>
                  <div className="bars">
                    {porServicio.map((s) => (
                      <div key={s.codigo} className="bar-row">
                        <span>{s.nombre}</span>
                        <div className="bar-track">
                          <div
                            className="bar-fill accent"
                            style={{ width: `${((s.cantidad / maxServ) * 100).toFixed(0)}%` }}
                          />
                        </div>
                        <span>{s.cantidad}</span>
                      </div>
                    ))}
                  </div>
                </Card.Body>
              </Card>
            </Col>
            <Col md={6}>
              <Card className="h-100">
                <Card.Body>
                  <Card.Title as="h3">Productividad de conductores</Card.Title>
                  <div className="bars">
                    {porConductor.map((c) => (
                      <div key={c.id} className="bar-row">
                        <span>{c.nombre.split(" ")[0]}</span>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{ width: `${((c.viajesCompletados / maxCond) * 100).toFixed(0)}%` }}
                          />
                        </div>
                        <span>{c.viajesCompletados}</span>
                      </div>
                    ))}
                  </div>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          <h3 className="section-title">Detalle de viajes</h3>
          <Card>
            <Card.Body>
              <Table responsive hover size="sm" className="align-middle mb-0">
                <thead>
                  <tr>
                    <th>Viaje</th>
                    <th>Cliente</th>
                    <th>Ruta</th>
                    <th>Servicio</th>
                    <th>Costo</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {trips
                    .slice()
                    .reverse()
                    .map((t) => {
                      const cli = clientes.find((c) => c.id === t.clienteId)
                      const serv = SERVICE_TYPES.find((s) => s.codigo === t.servicio)
                      return (
                        <tr key={t.id}>
                          <td>{t.id}</td>
                          <td>{cli?.nombre}</td>
                          <td>
                            {t.origen} → {t.destino}
                          </td>
                          <td>{serv?.nombre}</td>
                          <td>{fmtCLP(t.costo)}</td>
                          <td>
                            <Badge clase={ESTADO_INFO[t.estado].clase}>{t.estado}</Badge>
                          </td>
                        </tr>
                      )
                    })}
                </tbody>
              </Table>
            </Card.Body>
          </Card>

          <h3 className="section-title">Detalle de cargas de combustible</h3>
          {fuelLogs.length === 0 ? (
            <div className="empty">Aún no hay cargas de combustible registradas por conductores.</div>
          ) : (
            <Card>
              <Card.Body>
                <Table responsive hover size="sm" className="align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Registro</th>
                      <th>Vehículo</th>
                      <th>Conductor</th>
                      <th>Litros</th>
                      <th>Costo</th>
                      <th>Fecha</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fuelLogs
                      .slice()
                      .reverse()
                      .map((f) => {
                        const cond = conductores.find((c) => c.id === f.conductorId)
                        return (
                          <tr key={f.id}>
                            <td>{f.id}</td>
                            <td>{f.patente}</td>
                            <td>{cond?.nombre}</td>
                            <td>{f.litros} L</td>
                            <td>{fmtCLP(f.costo)}</td>
                            <td>{f.fecha}</td>
                            <td>
                              <div className="d-flex gap-2">
                                <Button size="sm" variant="outline-secondary" onClick={() => abrirEditarComb(f)}>
                                  Editar
                                </Button>
                                <Button size="sm" variant="outline-danger" onClick={() => setCombAEliminar(f)}>
                                  Eliminar
                                </Button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          )}
        </Tab>

        <Tab eventKey="clientes" title="Clientes">
          <CrudTabla
            titulo="Clientes"
            columnas={colsCliente}
            filas={clientes}
            campos={camposCliente}
            idDe={(c) => c.id}
            onCrear={crearCliente}
            onEditar={(fila, vals) => actualizarCliente(fila.id, vals)}
            onEliminar={(fila) => eliminarCliente(fila.id)}
          />
        </Tab>

        <Tab eventKey="conductores" title="Conductores">
          <CrudTabla
            titulo="Conductores"
            columnas={colsConductor}
            filas={conductores}
            campos={camposConductor}
            idDe={(c) => c.id}
            onCrear={crearConductor}
            onEditar={(fila, vals) => actualizarConductor(fila.id, vals)}
            onEliminar={(fila) => eliminarConductor(fila.id)}
          />
        </Tab>

        <Tab eventKey="vehiculos" title="Vehículos">
          <CrudTabla
            titulo="Vehículos"
            columnas={colsVehiculo}
            filas={vehiculos}
            campos={camposVehiculo}
            idDe={(v) => v.patente}
            onCrear={crearVehiculo}
            onEditar={(fila, vals) => actualizarVehiculo(fila.patente, vals)}
            onEliminar={(fila) => eliminarVehiculo(fila.patente)}
          />
        </Tab>

        <Tab eventKey="servicios" title="Servicios">
          <CrudTabla
            titulo="Servicios"
            columnas={colsServicio}
            filas={servicios}
            campos={camposServicio}
            idDe={(s) => s.codigo}
            onCrear={crearServicio}
            onEditar={(fila, vals) => actualizarServicio(fila.codigo, vals)}
            onEliminar={(fila) => eliminarServicio(fila.codigo)}
          />
        </Tab>

        <Tab eventKey="usuarios" title="Usuarios">
          <div className="d-flex justify-content-end mb-3">
            <Form.Select
              size="sm"
              style={{ maxWidth: 240 }}
              aria-label="Filtrar usuarios por rol"
              value={filtroRol}
              onChange={(e) => setFiltroRol(e.target.value)}
            >
              <option value="">Todos los roles</option>
              {ROLES_USUARIO.map((r) => (
                <option key={r.valor} value={r.valor}>
                  {r.etiqueta}
                </option>
              ))}
            </Form.Select>
          </div>
          <CrudTabla
            titulo="Usuarios"
            columnas={colsUsuario}
            filas={usuarios}
            campos={camposUsuario}
            idDe={(u) => u.id}
            onCrear={handleCrearUsuario}
            onEditar={handleEditarUsuario}
            onEliminar={handleEliminarUsuario}
          />
        </Tab>
      </Tabs>

      <Modal show={Boolean(combEditando)} onHide={() => setCombEditando(null)} centered>
        <Form onSubmit={guardarEditarComb}>
          <Modal.Header closeButton>
            <Modal.Title>Editar carga de combustible</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group className="mb-3" controlId="comb-litros">
              <Form.Label>Litros</Form.Label>
              <Form.Control
                type="number"
                value={combForm.litros}
                onChange={(e) => setCombForm((p) => ({ ...p, litros: e.target.value }))}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="comb-costo">
              <Form.Label>Costo</Form.Label>
              <Form.Control
                type="number"
                value={combForm.costo}
                onChange={(e) => setCombForm((p) => ({ ...p, costo: e.target.value }))}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="comb-fecha">
              <Form.Label>Fecha</Form.Label>
              <Form.Control
                type="date"
                value={combForm.fecha}
                onChange={(e) => setCombForm((p) => ({ ...p, fecha: e.target.value }))}
                required
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button type="button" variant="secondary" onClick={() => setCombEditando(null)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary">
              Guardar
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <Modal show={Boolean(combAEliminar)} onHide={() => setCombAEliminar(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Confirmar eliminación</Modal.Title>
        </Modal.Header>
        <Modal.Body>¿Seguro que deseas eliminar esta carga de combustible?</Modal.Body>
        <Modal.Footer>
          <Button type="button" variant="secondary" onClick={() => setCombAEliminar(null)}>
            Cancelar
          </Button>
          <Button type="button" variant="danger" onClick={confirmarEliminarComb}>
            Eliminar
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  )
}

export default AdminView