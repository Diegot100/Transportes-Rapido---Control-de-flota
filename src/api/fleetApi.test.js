import { beforeEach, describe, it, expect, vi } from "vitest"
import { fleetApi } from "./fleetApi"
import { request } from "./http"

vi.mock("./http", () => ({ request: vi.fn() }))

describe("fleetApi", () => {
  beforeEach(() => {
    request.mockReset()
    request.mockResolvedValue([])
  })

  it("lista los viajes y los adapta", async () => {
    request.mockResolvedValueOnce([{ codigo: "V-0001", estado: "ENTREGADO", novedades: [] }])

    const viajes = await fleetApi.listarViajes()

    expect(request).toHaveBeenCalledWith("/api/despachos")
    expect(viajes[0]).toMatchObject({ id: "V-0001", estado: "Entregado" })
  })

  it("solicita un viaje con los campos que espera el backend", async () => {
    await fleetApi.solicitarViaje({
      clienteId: 1,
      origen: "Santiago",
      destino: "Talca",
      servicio: "TR002",
      carga: "Abarrotes",
      kmEstimado: 260,
      campoExtra: "se ignora",
    })

    expect(request).toHaveBeenCalledWith("/api/despachos", {
      method: "POST",
      body: { clienteId: 1, origen: "Santiago", destino: "Talca", servicio: "TR002", carga: "Abarrotes", kmEstimado: 260 },
    })
  })

  it("convierte el código del viaje en id numérico al asignar y cancelar", async () => {
    await fleetApi.asignarViaje("V-0004", "EF9012", 2)
    await fleetApi.cancelarViaje("V-0004")

    expect(request).toHaveBeenNthCalledWith(1, "/api/despachos/4/asignar", {
      method: "PATCH",
      body: { patente: "EF9012", conductorId: 2 },
    })
    expect(request).toHaveBeenNthCalledWith(2, "/api/despachos/4/cancelar", { method: "PATCH" })
  })

  it("traduce la etiqueta del estado al avanzar un viaje", async () => {
    await fleetApi.avanzarViaje("V-0003", "En tránsito")

    expect(request).toHaveBeenCalledWith("/api/despachos/3/avanzar", { method: "PATCH", body: { estado: "EN_TRANSITO" } })
  })

  it("registra novedades, ubicación y combustible", async () => {
    await fleetApi.agregarNovedad("V-0002", "Tráfico")
    await fleetApi.actualizarUbicacion("V-0002", "Talca", "10:30")
    await fleetApi.registrarCombustible("V-0002", 90, 120000)

    expect(request).toHaveBeenNthCalledWith(1, "/api/despachos/2/novedades", { method: "POST", body: { texto: "Tráfico" } })
    expect(request).toHaveBeenNthCalledWith(2, "/api/despachos/2/ubicacion", {
      method: "PATCH",
      body: { lugar: "Talca", hora: "10:30" },
    })
    expect(request).toHaveBeenNthCalledWith(3, "/api/consumos", {
      method: "POST",
      body: { viajeId: 2, litros: 90, costo: 120000 },
    })
  })

  it("registra y cierra mantenciones con los valores de la API", async () => {
    await fleetApi.registrarMantencion({ vehiculo: "GH3456", tipo: "Preventivo", detalle: "Aceite", fecha: "2026-12-01" })
    await fleetApi.cerrarMantencion("M-003")

    expect(request).toHaveBeenNthCalledWith(1, "/api/taller", {
      method: "POST",
      body: { patente: "GH3456", tipo: "PREVENTIVO", detalle: "Aceite", fecha: "2026-12-01" },
    })
    expect(request).toHaveBeenNthCalledWith(2, "/api/taller/3/cerrar", { method: "PATCH" })
  })
})