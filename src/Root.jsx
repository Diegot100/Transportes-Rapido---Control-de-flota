import { useAuth } from "./auth/useAuth"
import App from "./App"
import LoginView from "./views/LoginView"
import { FleetProvider } from "./context/FleetProvider"

function Root() {
  const { usuario, verificando } = useAuth()

  if (verificando) {
    return (
      <div className="login-shell text-white" role="status">
        Verificando sesión…
      </div>
    )
  }

  if (!usuario) return <LoginView />

  return (
    <FleetProvider key={usuario.id}>
      <App />
    </FleetProvider>
  )
}

export default Root
