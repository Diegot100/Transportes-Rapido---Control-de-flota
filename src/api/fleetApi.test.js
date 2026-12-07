import { beforeEach, describe, expect, it, vi } from "vitest"
import { fleetApi } from "./fleetApi"
import { request } from "./http"

vi.mock("./http", () => ({
  request: vi.fn(),
}))

describe("fleetApi - funciones nuevas y alias del gateway", () => {
  beforeEach(() => {
    request.mockReset()
    request.mockResolvedValue([])
  })

  it("envía POST, PUT y DELETE de clientes usando /api/empresas", async () => {
    await fleetApi.crearCliente({ nombre: "Nueva Empresa" })
    expect(request).toHaveBeenLastCalledWith("/api/empresas", {
      method: "POST",
      body: { nombre: "Nueva Empresa" },
    })

    await fleetApi.actualizarCliente(3, { nombre: "Empresa Editada" })
    expect(request).toHaveBeenLastCalledWith("/api/empresas/3", {
      method: "PUT",
      body: { nombre: "Empresa Editada" },
    })

    await fleetApi.eliminarCliente(3)
    expect(request).toHaveBeenLastCalledWith("/api/empresas/3", {
      method: "DELETE",
    })
  })

  it("envía operaciones de viajes, mantenciones y combustible con idNumerico", async () => {
    await fleetApi.actualizarViaje("V-0012", {
      clienteId: 1,
      origen: "Santiago",
      destino: "Valparaíso",
      servicio: "CARGA",
      carga: "Cajas",
      kmEstimado: 120,
    })
    expect(request).toHaveBeenLastCalledWith("/api/despachos/12", {
      method: "PUT",
      body: {
        clienteId: 1,
        origen: "Santiago",
        destino: "Valparaíso",
        servicio: "CARGA",
        carga: "Cajas",
        kmEstimado: 120,
      },
    })

    await fleetApi.iniciarMantencion("M-0005")
    expect(request).toHaveBeenLastCalledWith("/api/taller/5/iniciar", {
      method: "PATCH",
    })

    await fleetApi.registrarCombustible("V-0012", 45, 50000)
    expect(request).toHaveBeenLastCalledWith("/api/consumos", {
      method: "POST",
      body: { viajeId: 12, litros: 45, costo: 50000 },
    })
  })

  it("envía funciones de usuarios, facturación e informes a sus alias", async () => {
    await fleetApi.listarUsuarios("ADMIN")
    expect(request).toHaveBeenLastCalledWith("/api/cuentas?rol=ADMIN")

    await fleetApi.crearFactura({
      viajeId: "V-0004",
      descuentoPct: 10,
      formaPago: "TRANSFERENCIA",
      observacion: "Sin obs",
    })
    expect(request).toHaveBeenLastCalledWith("/api/cobranza", {
      method: "POST",
      body: {
        viajeId: 4,
        descuentoPct: 10,
        formaPago: "TRANSFERENCIA",
        observacion: "Sin obs",
      },
    })

    await fleetApi.anularFactura(9, { motivo: "Error de cobro" })
    expect(request).toHaveBeenLastCalledWith("/api/cobranza/9/anular", {
      method: "POST",
      body: { motivo: "Error de cobro" },
    })

    await fleetApi.reporteVentas("2026-11-01", "2026-12-01")
    expect(request).toHaveBeenLastCalledWith(
      "/api/informes/ventas?desde=2026-11-01&hasta=2026-12-01"
    )
  })
})