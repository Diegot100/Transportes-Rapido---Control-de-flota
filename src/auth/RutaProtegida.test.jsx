import { render, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import { describe, it, expect } from "vitest"
import RutaProtegida from "./RutaProtegida"
import { AuthContext } from "./authContext"

const renderRuta = (usuario) =>
  render(
    <AuthContext.Provider value={{ usuario }}>
      <MemoryRouter initialEntries={["/privada"]}>
        <Routes>
          <Route
            path="/privada"
            element={
              <RutaProtegida roles={["SUPERVISOR"]}>
                <p>contenido privado</p>
              </RutaProtegida>
            }
          />
          <Route path="/login" element={<p>pantalla de login</p>} />
          <Route path="/sin-permiso" element={<p>pantalla sin permiso</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  )

describe("RutaProtegida", () => {
  it("muestra el contenido a un rol permitido", () => {
    renderRuta({ id: 1, rol: "SUPERVISOR" })

    expect(screen.getByText("contenido privado")).toBeInTheDocument()
  })

  it("manda al login si no hay sesión", () => {
    renderRuta(null)

    expect(screen.getByText("pantalla de login")).toBeInTheDocument()
    expect(screen.queryByText("contenido privado")).not.toBeInTheDocument()
  })

  it("manda a sin permiso si el rol no está autorizado", () => {
    renderRuta({ id: 2, rol: "CLIENTE" })

    expect(screen.getByText("pantalla sin permiso")).toBeInTheDocument()
    expect(screen.queryByText("contenido privado")).not.toBeInTheDocument()
  })
})
