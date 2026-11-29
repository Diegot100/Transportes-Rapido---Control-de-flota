import { describe, it, expect } from "vitest"
import {
  aEnumTipoMantencion,
  aEnumViaje,
  adaptarCombustible,
  adaptarConductor,
  adaptarMantencion,
  adaptarVehiculo,
  adaptarViaje,
  idNumerico,
} from "./adapters"

describe("adaptadores de la API", () => {
  it("convierte un viaje al formato que usan las vistas", () => {
    const viaje = adaptarViaje({
      id: 4,
      codigo: "V-0004",
      clienteId: 1,
      clienteNombre: "Comercial Andes SpA",
      origen: "Santiago",
      destino: "La Serena",
      servicio: "TR003",
      carga: "Piezas",
      kmEstimado: 470,
      costo: 1895000,
      estado: "EN_TRANSITO",
      patente: "AB1234",
      conductorId: 3,
      conductorNombre: "Iván Peña",
      fecha: "2026-11-20",
      ubicacion: "Talca",
      ubicacionHora: "10:30",
      retrasado: false,
      novedades: ["Tráfico"],
    })

    expect(viaje).toMatchObject({
      id: "V-0004",
      estado: "En tránsito",
      vehiculo: "AB1234",
      conductorId: 3,
      ubicacionFecha: "10:30",
      novedades: ["Tráfico"],
    })
  })

  it("traduce los estados de vehículos y conductores", () => {
    const vehiculo = adaptarVehiculo({ patente: "CD5678", km: 1, kmUltMant: 0, estado: "EN_MANTENIMIENTO" })
    const conductor = adaptarConductor({ id: 1, nombre: "Héctor", estado: "DESCANSO", viajesCompletados: 3, licencia: "A5" })

    expect(vehiculo.estado).toBe("En mantenimiento")
    expect(conductor.estado).toBe("Descanso")
  })

  it("convierte mantenciones y cargas de combustible", () => {
    const mantencion = adaptarMantencion({
      codigo: "M-003",
      patente: "GH3456",
      tipo: "PREVENTIVO",
      detalle: "Aceite",
      fecha: "2026-12-01",
      estado: "PROGRAMADO",
    })
    const carga = adaptarCombustible({ codigo: "F-0001", patente: "AB1234", conductorId: 1, viajeId: 3, litros: 90.5, costo: 120000, fecha: "2026-11-20" })

    expect(mantencion).toMatchObject({ id: "M-003", vehiculo: "GH3456", tipo: "Preventivo", estado: "Programado" })
    expect(carga).toMatchObject({ id: "F-0001", patente: "AB1234", litros: 90.5 })
  })

  it("obtiene el id numérico desde el código", () => {
    expect(idNumerico("V-0004")).toBe(4)
    expect(idNumerico("M-012")).toBe(12)
  })

  it("traduce las etiquetas de la interfaz a los valores de la API", () => {
    expect(aEnumViaje["En tránsito"]).toBe("EN_TRANSITO")
    expect(aEnumViaje.Entregado).toBe("ENTREGADO")
    expect(aEnumTipoMantencion.Correctivo).toBe("CORRECTIVO")
  })
})
