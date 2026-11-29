import { Link } from "react-router-dom"
import { useAuth } from "../auth/useAuth"
import { rutaInicial } from "../auth/permisos"

function NoEncontradoView() {
  const { usuario } = useAuth()

  return (
    <div className="text-center py-5">
      <h2 className="page-title mb-2">Página no encontrada</h2>
      <p className="text-secondary mb-4">La dirección que buscas no existe.</p>
      <Link to={rutaInicial(usuario.rol)} className="btn btn-primary">
        Ir a mi panel
      </Link>
    </div>
  )
}

export default NoEncontradoView
