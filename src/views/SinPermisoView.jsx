import { Link } from "react-router-dom"
import { useAuth } from "../auth/useAuth"
import { rutaInicial } from "../auth/permisos"

function SinPermisoView() {
  const { usuario } = useAuth()

  return (
    <div className="text-center py-5">
      <h2 className="page-title mb-2">No tienes permiso para ver esta página</h2>
      <p className="text-secondary mb-4">Tu rol no tiene acceso a esta sección del sistema.</p>
      <Link to={rutaInicial(usuario.rol)} className="btn btn-primary">
        Ir a mi panel
      </Link>
    </div>
  )
}

export default SinPermisoView
