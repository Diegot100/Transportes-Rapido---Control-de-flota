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

const lista = (adaptador) => (datos) => datos.map(adaptador)

export const fleetApi = {
  listarViajes: () => request("/api/viajes").then(lista(adaptarViaje)),
  listarVehiculos: () => request("/api/vehiculos").then(lista(adaptarVehiculo)),
  listarConductores: () => request("/api/conductores").then(lista(adaptarConductor)),
  listarClientes: () => request("/api/clientes").then(lista(adaptarCliente)),
  listarMantenciones: () => request("/api/mantenciones").then(lista(adaptarMantencion)),
  listarCombustible: () => request("/api/combustible").then(lista(adaptarCombustible)),

  solicitarViaje: ({ clienteId, origen, destino, servicio, carga, kmEstimado }) =>
    request("/api/viajes", {
      method: "POST",
      body: { clienteId, origen, destino, servicio, carga, kmEstimado },
    }),

  asignarViaje: (id, patente, conductorId) =>
    request(`/api/viajes/${idNumerico(id)}/asignar`, { method: "PATCH", body: { patente, conductorId } }),

  cancelarViaje: (id) => request(`/api/viajes/${idNumerico(id)}/cancelar`, { method: "PATCH" }),

  avanzarViaje: (id, destino) =>
    request(`/api/viajes/${idNumerico(id)}/avanzar`, { method: "PATCH", body: { estado: aEnumViaje[destino] } }),

  agregarNovedad: (id, texto) =>
    request(`/api/viajes/${idNumerico(id)}/novedades`, { method: "POST", body: { texto } }),

  actualizarUbicacion: (id, lugar, hora) =>
    request(`/api/viajes/${idNumerico(id)}/ubicacion`, { method: "PATCH", body: { lugar, hora } }),

  registrarCombustible: (tripId, litros, costo) =>
    request("/api/combustible", { method: "POST", body: { viajeId: idNumerico(tripId), litros, costo } }),

  registrarMantencion: ({ vehiculo, tipo, detalle, fecha }) =>
    request("/api/mantenciones", {
      method: "POST",
      body: { patente: vehiculo, tipo: aEnumTipoMantencion[tipo], detalle, fecha },
    }),

  cerrarMantencion: (id) => request(`/api/mantenciones/${idNumerico(id)}/cerrar`, { method: "PATCH" }),
}
