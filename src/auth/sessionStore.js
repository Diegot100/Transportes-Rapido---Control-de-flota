const CLAVE = "rutacontrol.sesion"

export const sessionStore = {
  leer() {
    try {
      const crudo = window.sessionStorage.getItem(CLAVE)
      return crudo ? JSON.parse(crudo) : null
    } catch {
      return null
    }
  },
  guardar(sesion) {
    try {
      window.sessionStorage.setItem(CLAVE, JSON.stringify(sesion))
    } catch {
      return
    }
  },
  limpiar() {
    try {
      window.sessionStorage.removeItem(CLAVE)
    } catch {
      return
    }
  },
}
