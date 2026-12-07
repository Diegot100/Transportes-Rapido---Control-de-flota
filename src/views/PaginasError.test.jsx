import { render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, expect, it } from "vitest"
import NoEncontradoView from "./NoEncontradoView"
import SinPermisoView from "./SinPermisoView"
import { AuthContext } from "../auth/authContext"

const renderConRol = (vista, rol) =>
  render(
    <AuthContext.Provider value={{ usuario: { id: 1, rol } }}>
      <MemoryRouter>{vista}</MemoryRouter>
    </AuthContext.Provider>
  )

describe("SinPermisoView", () => {
  it("avisa que no hay permiso y lleva al panel del rol", () => {
    renderConRol(<SinPermisoView />, "SUPERVISOR")

    expect(screen.getByRole("heading", { name: "No tienes permiso para ver esta página" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Ir a mi panel" })).toHaveAttribute("href", "/supervisor")
  })
})

describe("NoEncontradoView", () => {
  it("avisa que la página no existe y lleva al panel del rol", () => {
    renderConRol(<NoEncontradoView />, "CLIENTE")

    expect(screen.getByRole("heading", { name: "Página no encontrada" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Ir a mi panel" })).toHaveAttribute("href", "/cliente")
  })
})
