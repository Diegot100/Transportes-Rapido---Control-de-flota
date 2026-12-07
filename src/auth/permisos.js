export const VISTAS = [
  { rol: "cliente", ruta: "/cliente", permitidos: ["CLIENTE"] },
  { rol: "conductor", ruta: "/conductor", permitidos: ["CONDUCTOR"] },
  { rol: "supervisor", ruta: "/supervisor", permitidos: ["SUPERVISOR", "ADMIN"] },
  { rol: "jefe", ruta: "/jefe", permitidos: ["JEFE", "ADMIN"] },
  { rol: "mantenimiento", ruta: "/mantenimiento", permitidos: ["MANTENIMIENTO", "ADMIN"] },
  { rol: "admin", ruta: "/admin", permitidos: ["ADMIN"] },
]

export const VISTAS_EXTRA = [
  { rol: "facturacion", ruta: "/facturacion", permitidos: ["JEFE", "ADMIN"] },
  { rol: "reportes", ruta: "/reportes", permitidos: ["JEFE", "ADMIN"] },
]

const TODAS_LAS_VISTAS = [...VISTAS, ...VISTAS_EXTRA]

export const vistasPermitidas = (rol) => VISTAS.filter((v) => v.permitidos.includes(rol))

// Vistas que se muestran en el menú lateral: las principales y las extra (facturación, reportes).
export const vistasMenu = (rol) => TODAS_LAS_VISTAS.filter((v) => v.permitidos.includes(rol))

export const puedeAcceder = (rol, ruta) => TODAS_LAS_VISTAS.some((v) => v.ruta === ruta && v.permitidos.includes(rol))

export const rutaInicial = (rol) =>
  VISTAS.find((v) => v.rol === String(rol).toLowerCase() && v.permitidos.includes(rol))?.ruta ?? "/sin-permiso"

export const rutaDeVista = (vista) => TODAS_LAS_VISTAS.find((v) => v.rol === vista)?.ruta

export const vistaDeRuta = (pathname) =>
  TODAS_LAS_VISTAS.find((v) => pathname === v.ruta || pathname.startsWith(`${v.ruta}/`))?.rol