import { beforeEach, describe, expect, it, vi } from "vitest"
import { fleetApi } from "./fleetApi"
import { request } from "./http"

vi.mock("./http", () => ({
  request: vi.fn(),
}))

const VEHICULO = { marca: "Volvo", modelo: "FH", anio: 2022, tipo: "Camión", capacidad: 20, km: 1000, kmUltMant: 500 }
const FECHA = "2026-12-01"

// [función, argumentos, ruta esperada, método HTTP (null = GET sin opciones)]
const CASOS = [
  ["listarViajes", [], "/api/despachos", null],
  ["listarVehiculos", [], "/api/flota", null],
  ["listarConductores", [], "/api/choferes", null],
  ["listarClientes", [], "/api/empresas", null],
  ["listarMantenciones", [], "/api/taller", null],
  ["listarCombustible", [], "/api/consumos", null],
  ["listarServicios", [], "/api/servicios", null],

  ["crearCliente", [{ nombre: "Andes" }], "/api/empresas", "POST"],
  ["actualizarCliente", [3, { nombre: "Andes" }], "/api/empresas/3", "PUT"],
  ["eliminarCliente", [3], "/api/empresas/3", "DELETE"],

  ["crearConductor", [{ nombre: "Héctor", licencia: "A4", estado: "Disponible" }], "/api/choferes", "POST"],
  ["actualizarConductor", [2, { nombre: "Héctor", licencia: "A4", estado: "Disponible" }], "/api/choferes/2", "PUT"],
  ["eliminarConductor", [2], "/api/choferes/2", "DELETE"],

  ["crearVehiculo", [{ patente: "AB1234", ...VEHICULO }], "/api/flota", "POST"],
  ["actualizarVehiculo", ["AB1234", VEHICULO], "/api/flota/AB1234", "PUT"],
  ["eliminarVehiculo", ["AB1234"], "/api/flota/AB1234", "DELETE"],

  [
    "crearServicio",
    [{ codigo: "CARGA", nombre: "Carga", descripcion: "d", tarifaBase: 1000, tarifaKm: 10 }],
    "/api/servicios",
    "POST",
  ],
  ["actualizarServicio", ["CARGA", { nombre: "Carga", descripcion: "d", tarifaBase: 1000, tarifaKm: 10 }], "/api/servicios/CARGA", "PUT"],
  ["eliminarServicio", ["CARGA"], "/api/servicios/CARGA", "DELETE"],

  [
    "solicitarViaje",
    [{ clienteId: 1, origen: "A", destino: "B", servicio: "CARGA", carga: "x", kmEstimado: 100 }],
    "/api/despachos",
    "POST",
  ],
  [
    "actualizarViaje",
    ["V-0012", { clienteId: 1, origen: "A", destino: "B", servicio: "CARGA", carga: "x", kmEstimado: 100 }],
    "/api/despachos/12",
    "PUT",
  ],
  ["eliminarViaje", ["V-0012"], "/api/despachos/12", "DELETE"],
  ["asignarViaje", ["V-0012", "AB1234", 3], "/api/despachos/12/asignar", "PATCH"],
  ["cancelarViaje", ["V-0012"], "/api/despachos/12/cancelar", "PATCH"],
  ["avanzarViaje", ["V-0012", "En tránsito"], "/api/despachos/12/avanzar", "PATCH"],
  ["agregarNovedad", ["V-0012", "Neumático pinchado"], "/api/despachos/12/novedades", "POST"],
  ["actualizarUbicacion", ["V-0012", "Rancagua", "10:30"], "/api/despachos/12/ubicacion", "PATCH"],

  ["registrarCombustible", ["V-0012", 45, 50000], "/api/consumos", "POST"],
  ["actualizarCombustible", ["F-0003", { viajeId: "V-0012", litros: 10, costo: 1000, fecha: FECHA }], "/api/consumos/3", "PUT"],
  ["eliminarCombustible", ["F-0003"], "/api/consumos/3", "DELETE"],

  ["registrarMantencion", [{ vehiculo: "AB1234", tipo: "Preventiva", detalle: "Aceite", fecha: FECHA }], "/api/taller", "POST"],
  [
    "actualizarMantencion",
    ["M-0005", { vehiculo: "AB1234", tipo: "Preventiva", detalle: "Aceite", fecha: FECHA }],
    "/api/taller/5",
    "PUT",
  ],
  ["eliminarMantencion", ["M-0005"], "/api/taller/5", "DELETE"],
  ["iniciarMantencion", ["M-0005"], "/api/taller/5/iniciar", "PATCH"],
  ["cerrarMantencion", ["M-0005"], "/api/taller/5/cerrar", "PATCH"],

  ["listarUsuarios", [], "/api/cuentas", null],
  [
    "crearUsuario",
    [{ username: "pedro", password: "Prueba1234", nombre: "Pedro", rol: "SUPERVISOR", clienteId: null, conductorId: null, activo: true }],
    "/api/cuentas",
    "POST",
  ],
  [
    "actualizarUsuario",
    [4, { username: "pedro", nombre: "Pedro", rol: "SUPERVISOR", clienteId: null, conductorId: null, activo: true }],
    "/api/cuentas/4",
    "PUT",
  ],
  ["eliminarUsuario", [4], "/api/cuentas/4", "DELETE"],

  ["listarFacturas", [], "/api/cobranza", null],
  ["crearFactura", [{ viajeId: "V-0004", descuentoPct: 0, formaPago: "TRANSFERENCIA", observacion: "" }], "/api/cobranza", "POST"],
  ["actualizarFactura", [5, { descuentoPct: 5, formaPago: "EFECTIVO", observacion: "" }], "/api/cobranza/5", "PUT"],
  ["eliminarFactura", [5], "/api/cobranza/5", "DELETE"],
  ["emitirFactura", [5], "/api/cobranza/5/emitir", "PATCH"],
  ["anularFactura", [5, { motivo: "Error" }], "/api/cobranza/5/anular", "POST"],
  ["listarNotasCredito", [], "/api/cobranza/notas-credito", null],

  ["reporteVentas", ["2026-11-01", "2026-12-01"], "/api/informes/ventas?desde=2026-11-01&hasta=2026-12-01", null],
  ["reporteOperacion", ["2026-11-01", "2026-12-01"], "/api/informes/operacion?desde=2026-11-01&hasta=2026-12-01", null],
  ["guardarReporte", [{ titulo: "Cierre", desde: "2026-11-01", hasta: "2026-12-01" }], "/api/informes/guardados", "POST"],
  ["listarReportesGuardados", [], "/api/informes/guardados", null],
  ["obtenerReporteGuardado", [7], "/api/informes/guardados/7", null],
  ["renombrarReporte", [7, { titulo: "Nuevo" }], "/api/informes/guardados/7", "PUT"],
  ["eliminarReporte", [7], "/api/informes/guardados/7", "DELETE"],
]

describe("fleetApi - todas las operaciones llaman a la ruta y método correctos", () => {
  beforeEach(() => {
    request.mockReset()
    request.mockResolvedValue([])
  })

  it.each(CASOS)("%s", async (nombre, args, ruta, metodo) => {
    await fleetApi[nombre](...args)

    expect(request).toHaveBeenCalledTimes(1)
    if (metodo === null) {
      expect(request).toHaveBeenLastCalledWith(ruta)
    } else {
      expect(request).toHaveBeenLastCalledWith(ruta, expect.objectContaining({ method: metodo }))
    }
  })

  it("no deja ninguna función de fleetApi sin probar", () => {
    const probadas = CASOS.map((c) => c[0]).sort()
    expect(Object.keys(fleetApi).sort()).toEqual(probadas)
  })

  it("filtra usuarios y facturas por query string", async () => {
    await fleetApi.listarUsuarios("CONDUCTOR")
    expect(request).toHaveBeenLastCalledWith("/api/cuentas?rol=CONDUCTOR")

    await fleetApi.listarFacturas("EMITIDA")
    expect(request).toHaveBeenLastCalledWith("/api/cobranza?estado=EMITIDA")
  })
})
