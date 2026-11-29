import { Alert, Container } from "react-bootstrap"
import Sidebar from "./components/Sidebar"
import Topbar from "./components/Topbar"
import Toast from "./components/Toast"
import { ROLES } from "./components/roles.jsx"
import { useAuth } from "./auth/useAuth"
import { useFleet } from "./context/useFleet"
import ClienteView from "./views/ClienteView"
import ConductorView from "./views/ConductorView"
import SupervisorView from "./views/SupervisorView"
import JefeView from "./views/JefeView"
import MantenimientoView from "./views/MantenimientoView"
import AdminView from "./views/AdminView"

function App() {
  const { toast } = useFleet()
  const { usuario, logout } = useAuth()
  const role = usuario.rol.toLowerCase()

  const vistas = {
    cliente: <ClienteView clienteId={usuario.clienteId} />,
    conductor: <ConductorView conductorId={usuario.conductorId} />,
    supervisor: <SupervisorView />,
    jefe: <JefeView />,
    mantenimiento: <MantenimientoView />,
    admin: <AdminView />,
  }

  return (
    <>
      <div className="shell d-flex flex-column flex-lg-row">
        <Sidebar currentRole={role} roles={ROLES.filter((r) => r.id === role)} onLogout={logout} />
        <div className="main flex-grow-1">
          <Topbar usuario={usuario} onLogout={logout} />
          <Container fluid="xl" className="py-4 pb-5">
            {vistas[role] ?? <Alert variant="warning">Tu rol no tiene una vista asignada.</Alert>}
          </Container>
        </div>
      </div>
      <Toast message={toast?.msg} />
    </>
  )
}

export default App
