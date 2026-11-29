import { useState } from "react"
import { Container, Nav, Navbar, Offcanvas } from "react-bootstrap"
import { ROLES } from "./roles.jsx"

function Sidebar({ currentRole, onChange, roles = ROLES, onLogout }) {
  const [abierto, setAbierto] = useState(false)
  const actual = ROLES.find((r) => r.id === currentRole)

  const elegirDesdeMenu = (id) => {
    onChange?.(id)
    setAbierto(false)
  }

  const cerrarSesion = () => {
    setAbierto(false)
    onLogout()
  }

  return (
    <>
      <Navbar expand={false} data-bs-theme="dark" className="d-lg-none sticky-top mobile-nav">
        <Container fluid>
          <Navbar.Brand as="div" className="d-flex align-items-center gap-2 mb-0">
            <span className="side-mark">TR</span>
            <span className="fs-6">{actual?.label ?? "Ruta Control"}</span>
          </Navbar.Brand>
          <Navbar.Toggle label="Abrir menú" onClick={() => setAbierto(true)} />
        </Container>
      </Navbar>

      <Offcanvas show={abierto} onHide={() => setAbierto(false)} className="d-lg-none offcanvas-roles">
        <Offcanvas.Header closeButton closeVariant="white">
          <Offcanvas.Title as="h2" className="h5">
            Ruta Control
          </Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body>
          <Nav className="flex-column gap-1">
            {roles.map((r) => (
              <Nav.Link
                key={r.id}
                as="button"
                active={r.id === currentRole}
                className="role-link d-flex align-items-center gap-3 text-start"
                onClick={() => elegirDesdeMenu(r.id)}
              >
                <svg viewBox="0 0 24 24" className="role-ico">
                  {r.icon}
                </svg>
                {r.label}
              </Nav.Link>
            ))}
            {onLogout && (
              <Nav.Link as="button" className="role-link d-flex align-items-center gap-3 text-start" onClick={cerrarSesion}>
                <svg viewBox="0 0 24 24" className="role-ico">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                Cerrar sesión
              </Nav.Link>
            )}
          </Nav>
        </Offcanvas.Body>
      </Offcanvas>

      <aside className="sidebar d-none d-lg-flex">
        <div className="side-mark">TR</div>
        <nav className="side-nav" aria-label="Roles">
          {roles.map((r) => (
            <button
              key={r.id}
              className={r.id === currentRole ? "active" : ""}
              title={r.label}
              aria-label={r.label}
              onClick={() => onChange?.(r.id)}
            >
              <svg viewBox="0 0 24 24">{r.icon}</svg>
            </button>
          ))}
        </nav>
        {onLogout && (
          <button className="side-logout" title="Cerrar sesión" aria-label="Cerrar sesión" onClick={onLogout}>
            <svg viewBox="0 0 24 24">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        )}
      </aside>
    </>
  )
}

export default Sidebar
