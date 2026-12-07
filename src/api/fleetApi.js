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
  listarViajes: () => request(RUTAS.viajes).then(lista(adaptarViaje)),
  listarVehiculos: () => request(RUTAS.vehiculos).then(lista(adaptarVehiculo)),
  listarConductores: () => request(RUTAS.conductores).then(lista(adaptarConductor)),
  listarClientes: () => request(RUTAS.clientes).then(lista(adaptarCliente)),
  listarMantenciones: () => request(RUTAS.mantenciones).then(lista(adaptarMantencion)),
  listarCombustible: () => request(RUTAS.combustible).then(lista(adaptarCombustible)),

  solicitarViaje: ({ clienteId, origen, destino, servicio, carga, kmEstimado }) =>
    request(RUTAS.viajes, {
      method: "POST",
      body: { clienteId, origen, destino, servicio, carga, kmEstimado },
    }),

  asignarViaje: (id, patente, conductorId) =>
    request(`${RUTAS.viajes}/${idNumerico(id)}/asignar`, { method: "PATCH", body: { patente, conductorId } }),

  cancelarViaje: (id) => request(`${RUTAS.viajes}/${idNumerico(id)}/cancelar`, { method: "PATCH" }),

  avanzarViaje: (id, destino) =>
    request(`${RUTAS.viajes}/${idNumerico(id)}/avanzar`, { method: "PATCH", body: { estado: aEnumViaje[destino] } }),

  agregarNovedad: (id, texto) =>
    request(`${RUTAS.viajes}/${idNumerico(id)}/novedades`, { method: "POST", body: { texto } }),

  actualizarUbicacion: (id, lugar, hora) =>
    request(`${RUTAS.viajes}/${idNumerico(id)}/ubicacion`, { method: "PATCH", body: { lugar, hora } }),

  registrarCombustible: (tripId, litros, costo) =>
    request(RUTAS.combustible, { method: "POST", body: { viajeId: idNumerico(tripId), litros, costo } }),

  registrarMantencion: ({ vehiculo, tipo, detalle, fecha }) =>
    request(RUTAS.mantenciones, {
      method: "POST",
      body: { patente: vehiculo, tipo: aEnumTipoMantencion[tipo], detalle, fecha },
    }),

  cerrarMantencion: (id) => request(`${RUTAS.mantenciones}/${idNumerico(id)}/cerrar`, { method: "PATCH" }),
}