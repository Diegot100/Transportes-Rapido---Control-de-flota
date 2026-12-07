import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Alert, Button } from "react-bootstrap"
import { FleetContext } from "./fleetContext"
import { useAuth } from "../auth/useAuth"
import { fleetApi } from "../api/fleetApi"

const RECURSOS_POR_ROL = {
  cliente: ["viajes"],
  conductor: ["viajes", "combustible"],
  supervisor: ["viajes", "vehiculos", "conductores", "clientes"],
  jefe: ["viajes", "vehiculos", "conductores", "mantenciones"],
  mantenimiento: ["vehiculos", "mantenciones"],
  admin: ["viajes", "vehiculos", "conductores", "clientes", "mantenciones", "combustible", "servicios"],
}

const CARGADORES = {
  viajes: () => fleetApi.listarViajes(),
  vehiculos: () => fleetApi.listarVehiculos(),
  conductores: () => fleetApi.listarConductores(),
  clientes: () => fleetApi.listarClientes(),
  mantenciones: () => fleetApi.listarMantenciones(),
  combustible: () => fleetApi.listarCombustible(),
  servicios: () => fleetApi.listarServicios(),
}

const ESTADO_VACIO = {
  vehiculos: [],
  conductores: [],
  clientes: [],
  servicios: [],
  trips: [],
  maintenance: [],
  fuelLogs: [],
}

const unicos = (items) => [...new Map(items.map((item) => [item.id, item])).values()]

const derivarClientes = (trips) => unicos(trips.map((t) => ({ id: t.clienteId, nombre: t.clienteNombre })))

const derivarConductores = (trips) =>
  unicos(trips.filter((t) => t.conductorId).map((t) => ({ id: t.conductorId, nombre: t.conductorNombre })))

const hoyLocal = () => new Date().toLocaleDateString("en-CA")

export function FleetProvider({ children }) {
  const { usuario } = useAuth()
  const rol = usuario.rol.toLowerCase()

  const [state, setState] = useState(ESTADO_VACIO)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const stateRef = useRef(state)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  const showToast = useCallback((msg) => setToast({ msg, key: Date.now() }), [])

  useEffect(() => {
    if (!toast) return undefined
    const t = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(t)
  }, [toast])

  const cargar = useCallback(async () => {
    const recursos = RECURSOS_POR_ROL[rol] ?? []
    const entradas = await Promise.all(recursos.map(async (recurso) => [recurso, await CARGADORES[recurso]()]))
    const datos = Object.fromEntries(entradas)
    const trips = datos.viajes ?? []
    setState({
      trips,
      vehiculos: datos.vehiculos ?? [],
      conductores: datos.conductores ?? derivarConductores(trips),
      clientes: datos.clientes ?? derivarClientes(trips),
      servicios: datos.servicios ?? [],
      maintenance: datos.mantenciones ?? [],
      fuelLogs: datos.combustible ?? [],
    })
  }, [rol])

  const iniciarCarga = useCallback(() => {
    setCargando(true)
    setError(null)
    return cargar()
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false))
  }, [cargar])

  useEffect(() => {
    iniciarCarga()
  }, [iniciarCarga])

  const ejecutar = useCallback(
    async (operacion, mensaje) => {
      try {
        await operacion()
        await cargar()
        showToast(mensaje)
        return true
      } catch (e) {
        showToast(e.message)
        return false
      }
    },
    [cargar, showToast]
  )

  const actions = useMemo(
    () => ({
      // Clientes
      crearCliente: (data) => ejecutar(() => fleetApi.crearCliente(data), "Cliente creado."),
      actualizarCliente: (id, data) => ejecutar(() => fleetApi.actualizarCliente(id, data), "Cliente actualizado."),
      eliminarCliente: (id) => ejecutar(() => fleetApi.eliminarCliente(id), "Cliente eliminado."),

      // Conductores
      crearConductor: (data) => ejecutar(() => fleetApi.crearConductor(data), "Conductor creado."),
      actualizarConductor: (id, data) =>
        ejecutar(() => fleetApi.actualizarConductor(id, data), "Conductor actualizado."),
      eliminarConductor: (id) => ejecutar(() => fleetApi.eliminarConductor(id), "Conductor eliminado."),

      // Vehículos
      crearVehiculo: (data) => ejecutar(() => fleetApi.crearVehiculo(data), "Vehículo registrado."),
      actualizarVehiculo: (patente, data) =>
        ejecutar(() => fleetApi.actualizarVehiculo(patente, data), "Vehículo actualizado."),
      eliminarVehiculo: (patente) => ejecutar(() => fleetApi.eliminarVehiculo(patente), "Vehículo eliminado."),

      // Servicios
      crearServicio: (data) => ejecutar(() => fleetApi.crearServicio(data), "Servicio creado."),
      actualizarServicio: (codigo, data) =>
        ejecutar(() => fleetApi.actualizarServicio(codigo, data), "Servicio actualizado."),
      eliminarServicio: (codigo) => ejecutar(() => fleetApi.eliminarServicio(codigo), "Servicio eliminado."),

      // Viajes
      solicitarViaje: (data) => ejecutar(() => fleetApi.solicitarViaje(data), "Solicitud de viaje enviada."),
      actualizarViaje: (id, data) => ejecutar(() => fleetApi.actualizarViaje(id, data), "Viaje actualizado."),
      eliminarViaje: (id) => ejecutar(() => fleetApi.eliminarViaje(id), "Viaje eliminado."),
      asignarViaje: (id, patente, conductorId) => {
        const conductor = stateRef.current.conductores.find((c) => c.id === conductorId)
        return ejecutar(
          () => fleetApi.asignarViaje(id, patente, conductorId),
          `Viaje ${id} asignado a ${patente} / ${conductor?.nombre}.`
        )
      },
      cancelarViaje: (id) => ejecutar(() => fleetApi.cancelarViaje(id), `Viaje ${id} cancelado.`),
      avanzarViaje: (id, to) => ejecutar(() => fleetApi.avanzarViaje(id, to), "Estado del viaje actualizado."),
      agregarNovedad: (id, texto) =>
        ejecutar(() => fleetApi.agregarNovedad(id, texto), "Novedad reportada al supervisor."),
      actualizarUbicacion: (id, lugar) => {
        const hora = new Date().toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })
        return ejecutar(
          () => fleetApi.actualizarUbicacion(id, lugar, hora),
          "Ubicación actualizada. El cliente ya puede verla."
        )
      },

      // Combustible
      registrarCombustible: (tripId, litros, costo) =>
        ejecutar(() => fleetApi.registrarCombustible(tripId, litros, costo), "Carga de combustible registrada."),
      actualizarCombustible: (id, data) =>
        ejecutar(() => fleetApi.actualizarCombustible(id, data), "Carga de combustible actualizada."),
      eliminarCombustible: (id) =>
        ejecutar(() => fleetApi.eliminarCombustible(id), "Carga de combustible eliminada."),

      // Mantenciones
      registrarMantencion: (data) =>
        ejecutar(
          () => fleetApi.registrarMantencion(data),
          data.fecha > hoyLocal()
            ? "Mantención programada."
            : "Mantención registrada. El vehículo quedó no disponible."
        ),
      actualizarMantencion: (id, data) =>
        ejecutar(() => fleetApi.actualizarMantencion(id, data), "Mantención actualizada."),
      eliminarMantencion: (id) => ejecutar(() => fleetApi.eliminarMantencion(id), "Mantención eliminada."),
      iniciarMantencion: (id) =>
        ejecutar(() => fleetApi.iniciarMantencion(id), "Mantención iniciada."),
      cerrarMantencion: (id) =>
        ejecutar(() => fleetApi.cerrarMantencion(id), "Mantención cerrada. Vehículo disponible nuevamente."),
    }),
    [ejecutar]
  )

  if (cargando) {
    return (
      <div className="p-4 text-secondary" role="status">
        Cargando datos de la flota…
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4">
        <Alert variant="danger">{error}</Alert>
        <Button onClick={iniciarCarga}>Reintentar</Button>
      </div>
    )
  }

  return <FleetContext.Provider value={{ ...state, ...actions, toast, recargar: cargar }}>{children}</FleetContext.Provider>
}