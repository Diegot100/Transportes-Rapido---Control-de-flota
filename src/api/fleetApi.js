import { request } from "./http"
import {
  adaptarCliente,
  adaptarCombustible,
  adaptarConductor,
  adaptarMantencion,
  adaptarVehiculo,
  adaptarViaje,
  aEnumTipoMantencion,
  aEnumViaje,
  idNumerico,
} from "./adapters"

const RUTAS = {
  viajes: "/api/despachos",
  vehiculos: "/api/flota",
  conductores: "/api/choferes",
  clientes: "/api/empresas",
  mantenciones: "/api/taller",
  combustible: "/api/consumos",
  servicios: "/api/servicios",
  usuarios: "/api/cuentas",
  facturas: "/api/cobranza",
  informes: "/api/informes",
}

const lista = (adaptador) => (datos) => datos.map(adaptador)

export const fleetApi = {
  // --- Lectura ---
  listarViajes: () => request(RUTAS.viajes).then(lista(adaptarViaje)),
  listarVehiculos: () => request(RUTAS.vehiculos).then(lista(adaptarVehiculo)),
  listarConductores: () => request(RUTAS.conductores).then(lista(adaptarConductor)),
  listarClientes: () => request(RUTAS.clientes).then(lista(adaptarCliente)),
  listarMantenciones: () => request(RUTAS.mantenciones).then(lista(adaptarMantencion)),
  listarCombustible: () => request(RUTAS.combustible).then(lista(adaptarCombustible)),
  listarServicios: () => request(RUTAS.servicios),

  // --- Clientes ---
  crearCliente: ({ nombre }) =>
    request(RUTAS.clientes, { method: "POST", body: { nombre } }),

  actualizarCliente: (id, { nombre }) =>
    request(`${RUTAS.clientes}/${id}`, { method: "PUT", body: { nombre } }),

  eliminarCliente: (id) =>
    request(`${RUTAS.clientes}/${id}`, { method: "DELETE" }),

  // --- Conductores ---
  crearConductor: ({ nombre, licencia, estado }) =>
    request(RUTAS.conductores, { method: "POST", body: { nombre, licencia, estado } }),

  actualizarConductor: (id, { nombre, licencia, estado }) =>
    request(`${RUTAS.conductores}/${id}`, { method: "PUT", body: { nombre, licencia, estado } }),

  eliminarConductor: (id) =>
    request(`${RUTAS.conductores}/${id}`, { method: "DELETE" }),

  // --- Vehículos ---
  crearVehiculo: ({ patente, marca, modelo, anio, tipo, capacidad, km, kmUltMant }) =>
    request(RUTAS.vehiculos, {
      method: "POST",
      body: { patente, marca, modelo, anio, tipo, capacidad, km, kmUltMant },
    }),

  actualizarVehiculo: (patente, { marca, modelo, anio, tipo, capacidad, km, kmUltMant }) =>
    request(`${RUTAS.vehiculos}/${patente}`, {
      method: "PUT",
      body: { patente, marca, modelo, anio, tipo, capacidad, km, kmUltMant },
    }),

  eliminarVehiculo: (patente) =>
    request(`${RUTAS.vehiculos}/${patente}`, { method: "DELETE" }),

  // --- Servicios ---
  crearServicio: ({ codigo, nombre, descripcion, tarifaBase, tarifaKm }) =>
    request(RUTAS.servicios, {
      method: "POST",
      body: { codigo, nombre, descripcion, tarifaBase, tarifaKm },
    }),

  actualizarServicio: (codigo, { nombre, descripcion, tarifaBase, tarifaKm }) =>
    request(`${RUTAS.servicios}/${codigo}`, {
      method: "PUT",
      body: { codigo, nombre, descripcion, tarifaBase, tarifaKm },
    }),

  eliminarServicio: (codigo) =>
    request(`${RUTAS.servicios}/${codigo}`, { method: "DELETE" }),

  // --- Viajes ---
  solicitarViaje: ({ clienteId, origen, destino, servicio, carga, kmEstimado }) =>
    request(RUTAS.viajes, {
      method: "POST",
      body: { clienteId, origen, destino, servicio, carga, kmEstimado },
    }),

  actualizarViaje: (id, { clienteId, origen, destino, servicio, carga, kmEstimado }) =>
    request(`${RUTAS.viajes}/${idNumerico(id)}`, {
      method: "PUT",
      body: { clienteId, origen, destino, servicio, carga, kmEstimado },
    }),

  eliminarViaje: (id) =>
    request(`${RUTAS.viajes}/${idNumerico(id)}`, { method: "DELETE" }),

  asignarViaje: (id, patente, conductorId) =>
    request(`${RUTAS.viajes}/${idNumerico(id)}/asignar`, { method: "PATCH", body: { patente, conductorId } }),

  cancelarViaje: (id) => request(`${RUTAS.viajes}/${idNumerico(id)}/cancelar`, { method: "PATCH" }),

  avanzarViaje: (id, destino) =>
    request(`${RUTAS.viajes}/${idNumerico(id)}/avanzar`, { method: "PATCH", body: { estado: aEnumViaje[destino] } }),

  agregarNovedad: (id, texto) =>
    request(`${RUTAS.viajes}/${idNumerico(id)}/novedades`, { method: "POST", body: { texto } }),

  actualizarUbicacion: (id, lugar, hora) =>
    request(`${RUTAS.viajes}/${idNumerico(id)}/ubicacion`, { method: "PATCH", body: { lugar, hora } }),

  // --- Combustible ---
  registrarCombustible: (tripId, litros, costo) =>
    request(RUTAS.combustible, { method: "POST", body: { viajeId: idNumerico(tripId), litros, costo } }),

  actualizarCombustible: (id, { viajeId, litros, costo, fecha }) =>
    request(`${RUTAS.combustible}/${idNumerico(id)}`, {
      method: "PUT",
      body: { viajeId: idNumerico(viajeId), litros, costo, fecha },
    }),

  eliminarCombustible: (id) =>
    request(`${RUTAS.combustible}/${idNumerico(id)}`, { method: "DELETE" }),

  // --- Mantenciones ---
  registrarMantencion: ({ vehiculo, tipo, detalle, fecha }) =>
    request(RUTAS.mantenciones, {
      method: "POST",
      body: { patente: vehiculo, tipo: aEnumTipoMantencion[tipo], detalle, fecha },
    }),

  actualizarMantencion: (id, { vehiculo, patente, tipo, detalle, fecha }) =>
    request(`${RUTAS.mantenciones}/${idNumerico(id)}`, {
      method: "PUT",
      body: {
        patente: patente ?? vehiculo,
        tipo: aEnumTipoMantencion[tipo] ?? tipo,
        detalle,
        fecha,
      },
    }),

  eliminarMantencion: (id) =>
    request(`${RUTAS.mantenciones}/${idNumerico(id)}`, { method: "DELETE" }),

  iniciarMantencion: (id) =>
    request(`${RUTAS.mantenciones}/${idNumerico(id)}/iniciar`, { method: "PATCH" }),

  cerrarMantencion: (id) => request(`${RUTAS.mantenciones}/${idNumerico(id)}/cerrar`, { method: "PATCH" }),
}

const invertir = (mapa) => Object.fromEntries(Object.entries(mapa).map(([clave, valor]) => [valor, clave]))

export const ESTADO_VIAJE = {
  SOLICITADO: "Solicitado",
  ASIGNADO: "Asignado",
  EN_TRANSITO: "En tránsito",
  ENTREGADO: "Entregado",
  CANCELADO: "Cancelado",
}

export const ESTADO_VEHICULO = {
  DISPONIBLE: "Disponible",
  EN_VIAJE: "En viaje",
  EN_MANTENIMIENTO: "En mantenimiento",
  EN_TALLER: "En taller",
}

export const ESTADO_CONDUCTOR = {
  DISPONIBLE: "Disponible",
  EN_VIAJE: "En viaje",
  DESCANSO: "Descanso",
}

export const TIPO_MANTENCION = {
  PREVENTIVO: "Preventivo",
  CORRECTIVO: "Correctivo",
}

export const ESTADO_MANTENCION = {
  PROGRAMADO: "Programado",
  EN_CURSO: "En curso",
  TERMINADA: "Terminada",
}

export const aEnumViaje = invertir(ESTADO_VIAJE)
export const aEnumTipoMantencion = invertir(TIPO_MANTENCION)

export const idNumerico = (codigo) => Number(String(codigo).split("-")[1])

export const adaptarViaje = (v) => ({
  id: v.codigo,
  clienteId: v.clienteId,
  clienteNombre: v.clienteNombre,
  origen: v.origen,
  destino: v.destino,
  servicio: v.servicio,
  carga: v.carga,
  kmEstimado: v.kmEstimado,
  costo: v.costo,
  estado: ESTADO_VIAJE[v.estado],
  vehiculo: v.patente,
  conductorId: v.conductorId,
  conductorNombre: v.conductorNombre,
  novedades: v.novedades,
  fecha: v.fecha,
  ubicacion: v.ubicacion,
  ubicacionFecha: v.ubicacionHora,
  retrasado: v.retrasado,
})

export const adaptarVehiculo = (v) => ({
  patente: v.patente,
  marca: v.marca,
  modelo: v.modelo,
  anio: v.anio,
  tipo: v.tipo,
  capacidad: v.capacidad,
  km: v.km,
  kmUltMant: v.kmUltMant,
  estado: ESTADO_VEHICULO[v.estado],
})

export const adaptarConductor = (c) => ({
  id: c.id,
  nombre: c.nombre,
  estado: ESTADO_CONDUCTOR[c.estado],
  viajesCompletados: c.viajesCompletados,
  licencia: c.licencia,
})

export const adaptarCliente = (c) => ({ id: c.id, nombre: c.nombre })

export const adaptarMantencion = (m) => ({
  id: m.codigo,
  vehiculo: m.patente,
  tipo: TIPO_MANTENCION[m.tipo],
  detalle: m.detalle,
  fecha: m.fecha,
  estado: ESTADO_MANTENCION[m.estado],
})

export const adaptarCombustible = (c) => ({
  id: c.codigo,
  patente: c.patente,
  conductorId: c.conductorId,
  viajeId: c.viajeId,
  litros: c.litros,
  costo: c.costo,
  fecha: c.fecha,
})