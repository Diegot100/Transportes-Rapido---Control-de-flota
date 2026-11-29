import { Container } from "react-bootstrap"
import { Outlet, useLocation, useNavigate } from "react-router-dom"
import Sidebar from "./components/Sidebar"
import Topbar from "./components/Topbar"
import Toast from "./components/Toast"
import { ROLES } from "./components/roles.jsx"
import { useAuth } from "./auth/useAuth"
import { rutaDeVista, vistaDeRuta, vistasPermitidas } from "./auth/permisos"
import { useFleet } from "./context/useFleet"

function App() {
  const { toast } = useFleet()
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const vistas = vistasPermitidas(usuario.rol)
  const roles = ROLES.filter((r) => vistas.some((v) => v.rol === r.id))

  return (
    <>
      <div className="shell d-flex flex-column flex-lg-row">
        <Sidebar
          currentRole={vistaDeRuta(pathname)}
          roles={roles}
          onChange={(id) => navigate(rutaDeVista(id))}
          onLogout={logout}
        />
        <div className="main flex-grow-1">
          <Topbar usuario={usuario} onLogout={logout} />
          <Container fluid="xl" className="py-4 pb-5">
            <Outlet />
          </Container>
        </div>
      </div>
      <Toast message={toast?.msg} />
    </>
  )
}

export default App
