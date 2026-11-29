import { useState } from "react"
import { Alert, Button, Card, Form } from "react-bootstrap"
import { useAuth } from "../auth/useAuth"

function LoginView() {
  const { login } = useAuth()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    if (!username.trim() || !password) {
      setError("Ingresa tu usuario y tu contraseña.")
      return
    }
    setEnviando(true)
    setError("")
    try {
      await login(username, password)
    } catch (err) {
      setError(err.status === 401 ? "Usuario o contraseña incorrectos." : err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="login-shell">
      <Card className="login-card">
        <Card.Body className="p-4">
          <div className="d-flex align-items-center gap-3 mb-3">
            <span className="side-mark">TR</span>
            <div>
              <h1 className="h4 mb-0">Ruta Control</h1>
              <small className="text-secondary">Transportes Rápido</small>
            </div>
          </div>
          <p className="text-secondary small">Inicia sesión para continuar.</p>
          {error && (
            <Alert variant="danger" className="py-2 small">
              {error}
            </Alert>
          )}
          <Form onSubmit={enviar} noValidate>
            <Form.Group className="mb-3" controlId="login-usuario">
              <Form.Label>Usuario</Form.Label>
              <Form.Control
                autoComplete="username"
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </Form.Group>
            <Form.Group className="mb-4" controlId="login-password">
              <Form.Label>Contraseña</Form.Label>
              <Form.Control
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Form.Group>
            <Button type="submit" className="w-100" disabled={enviando}>
              {enviando ? "Ingresando..." : "Ingresar"}
            </Button>
          </Form>
        </Card.Body>
      </Card>
    </div>
  )
}

export default LoginView
