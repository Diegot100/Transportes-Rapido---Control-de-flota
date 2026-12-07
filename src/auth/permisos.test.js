import { describe, it, expect } from "vitest"
import { puedeAcceder, rutaDeVista, rutaInicial, vistaDeRuta, vistasMenu, vistasPermitidas } from "./permisos"

describe("permisos por rol", () => {
  it("cada rol operativo solo accede a su propia vista", () => {
    expect(vistasPermitidas("CLIENTE").map((v) => v.rol)).toEqual(["cliente"])
    expect(vistasPermitidas("CONDUCTOR").map((v) => v.rol)).toEqual(["conductor"])
    expect(vistasPermitidas("SUPERVISOR").map((v) => v.rol)).toEqual(["supervisor"])
    expect(vistasPermitidas("JEFE").map((v) => v.rol)).toEqual(["jefe"])
    expect(vistasPermitidas("MANTENIMIENTO").map((v) => v.rol)).toEqual(["mantenimiento"])
  })

  it("el administrador accede a los paneles de gestión pero no a los de cliente y conductor", () => {
    expect(vistasPermitidas("ADMIN").map((v) => v.rol)).toEqual(["supervisor", "jefe", "mantenimiento", "admin"])
    expect(puedeAcceder("ADMIN", "/cliente")).toBe(false)
    expect(puedeAcceder("ADMIN", "/conductor")).toBe(false)
  })

  it("rechaza el acceso a rutas de otros roles", () => {
    expect(puedeAcceder("CLIENTE", "/admin")).toBe(false)
    expect(puedeAcceder("CONDUCTOR", "/supervisor")).toBe(false)
    expect(puedeAcceder("SUPERVISOR", "/jefe")).toBe(false)
    expect(puedeAcceder("JEFE", "/mantenimiento")).toBe(false)
  })

  it("rechaza las rutas que no existen", () => {
    expect(puedeAcceder("ADMIN", "/otra")).toBe(false)
  })

  it("entrega la ruta inicial de cada rol", () => {
    expect(rutaInicial("CLIENTE")).toBe("/cliente")
    expect(rutaInicial("ADMIN")).toBe("/admin")
    expect(rutaInicial("MANTENIMIENTO")).toBe("/mantenimiento")
  })

  it("manda a la página de sin permiso cuando el rol es desconocido", () => {
    expect(rutaInicial("INVITADO")).toBe("/sin-permiso")
  })

  it("convierte entre vistas y rutas", () => {
    expect(rutaDeVista("jefe")).toBe("/jefe")
    expect(rutaDeVista("inexistente")).toBeUndefined()
    expect(vistaDeRuta("/supervisor")).toBe("supervisor")
    expect(vistaDeRuta("/supervisor/detalle")).toBe("supervisor")
    expect(vistaDeRuta("/sin-permiso")).toBeUndefined()
  })
})

describe("vistasMenu", () => {
  it("incluye facturación y reportes para JEFE y ADMIN", () => {
    expect(vistasMenu("JEFE").map((v) => v.rol)).toEqual(["jefe", "facturacion", "reportes"])
    expect(vistasMenu("ADMIN").map((v) => v.rol)).toEqual([
      "supervisor",
      "jefe",
      "mantenimiento",
      "admin",
      "facturacion",
      "reportes",
    ])
  })

  it("no muestra facturación ni reportes a otros roles", () => {
    expect(vistasMenu("CLIENTE").map((v) => v.rol)).toEqual(["cliente"])
    expect(vistasMenu("SUPERVISOR").map((v) => v.rol)).toEqual(["supervisor"])
  })
})
