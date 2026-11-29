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
