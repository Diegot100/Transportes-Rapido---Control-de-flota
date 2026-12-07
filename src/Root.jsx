import { Navigate, Route, Routes } from "react-router-dom"
import { useAuth } from "./auth/useAuth"
import { VISTAS, VISTAS_EXTRA, rutaInicial } from "./auth/permisos"
import RutaProtegida from "./auth/RutaProtegida"
import App from "./App"
import { FleetProvider } from "./context/FleetProvider"
import LoginView from "./views/LoginView"
import ClienteView from "./views/ClienteView"
import ConductorView from "./views/ConductorView"
import SupervisorView from "./views/SupervisorView"
import JefeView from "./views/JefeView"
import FacturacionView from "./views/FacturacionView"
import ReportesView from "./views/ReportesView"
import MantenimientoView from "./views/MantenimientoView"
import AdminView from "./views/AdminView"
import SinPermisoView from "./views/SinPermisoView"
import NoEncontradoView from "./views/NoEncontradoView"

function VistaCliente() {
  const { usuario } = useAuth()
  return <ClienteView clienteId={usuario.clienteId} />
}

function VistaConductor() {
  const { usuario } = useAuth()
  return <ConductorView conductorId={usuario.conductorId} />
}

function Inicio() {
  const { usuario } = useAuth()
  return <Navigate to={rutaInicial(usuario.rol)} replace />
}

function LayoutProtegido() {
  const { usuario } = useAuth()

  if (!usuario) return <Navigate to="/login" replace />

  return (
    <FleetProvider key={usuario.id}>
      <App />
    </FleetProvider>
  )
}

const ELEMENTOS = {
  cliente: <VistaCliente />,
  conductor: <VistaConductor />,
  supervisor: <SupervisorView />,
  jefe: <JefeView />,
  facturacion: <FacturacionView />,
  reportes: <ReportesView />,
  mantenimiento: <MantenimientoView />,
  admin: <AdminView />,
}

function Root() {
  const { usuario, verificando } = useAuth()

  if (verificando) {
    return (
      <div className="login-shell text-white" role="status">
        Verificando sesión…
      </div>
    )
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={usuario ? <Navigate to={rutaInicial(usuario.rol)} replace /> : <LoginView />}
      />
      <Route element={<LayoutProtegido />}>
        <Route index element={<Inicio />} />
        {[...VISTAS, ...VISTAS_EXTRA].map((vista) => (
          <Route
            key={vista.rol}
            path={vista.ruta}
            element={<RutaProtegida roles={vista.permitidos}>{ELEMENTOS[vista.rol]}</RutaProtegida>}
          />
        ))}
        <Route path="/sin-permiso" element={<SinPermisoView />} />
        <Route path="*" element={<NoEncontradoView />} />
      </Route>
    </Routes>
  )
}

export default Root