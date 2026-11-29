# Ruta Control - Frontend

Frontend React (Vite + react-bootstrap) del sistema de control de flota de Transportes Rápido. Consume la API REST del repositorio `flota-backend`.

## Ejecutar
    npm install
    npm run dev

Por defecto la API se espera en `http://localhost:8080`. Para cambiarla, crea un archivo `.env.local` con `VITE_API_URL=<url del backend>` (ver `.env.example`).

## Scripts
| Comando | Qué hace |
|---|---|
| `npm run dev` | servidor de desarrollo en el puerto 5173 |
| `npm run build` | build de producción en `dist/` (se sube a S3) |
| `npm run test:run` | ejecuta las pruebas con Vitest |
| `npm run lint` | revisa el código con ESLint |

## Cómo se integra con el backend (paso 5)
- `src/api/http.js`: cliente HTTP único. Agrega el token Bearer, interpreta los errores del backend y renueva el token cuando recibe un 401.
- `src/api/fleetApi.js`: una función por cada operación de la API (viajes, vehículos, conductores, clientes, mantenciones y combustible).
- `src/api/adapters.js`: traduce las respuestas de la API (por ejemplo `EN_TRANSITO`) al formato que usan las vistas (`En tránsito`).
- `src/context/FleetProvider.jsx`: carga los datos según el rol, ejecuta las acciones contra la API y recarga el estado. Cada rol solo pide los recursos que el backend le permite leer.

## Sesión (paso 6)
- `src/auth/AuthProvider.jsx`: inicio y cierre de sesión, y estado del usuario autenticado.
- `src/auth/sessionStore.js`: guarda los tokens en `sessionStorage`, así la sesión sobrevive a las recargas de página pero se borra al cerrar la pestaña.
- Al recargar, la app valida la sesión guardada con `GET /api/auth/me` antes de mostrar nada.
- Cuando el access token expira, `http.js` lo renueva una sola vez con el refresh token y reintenta la petición. Si no se puede renovar, se cierra la sesión.
- `src/Root.jsx`: muestra el login si no hay sesión y, si la hay, la vista que corresponde al rol del usuario.

## Control de acceso (paso 7)
- `src/auth/permisos.js`: tabla única de qué roles pueden abrir cada vista.
- `src/auth/RutaProtegida.jsx`: si no hay sesión manda a `/login`; si el rol no está autorizado manda a `/sin-permiso`.
- `src/Root.jsx`: define las rutas con `react-router-dom`. La raíz `/` lleva a cada usuario a su panel, y una ruta que no existe muestra la página de no encontrada.
- El menú lateral solo muestra las vistas que el rol puede abrir.

| Ruta | Roles con acceso |
|---|---|
| `/cliente` | CLIENTE |
| `/conductor` | CONDUCTOR |
| `/supervisor` | SUPERVISOR, ADMIN |
| `/jefe` | JEFE, ADMIN |
| `/mantenimiento` | MANTENIMIENTO, ADMIN |
| `/admin` | ADMIN |
| `/sin-permiso`, `*` | cualquier usuario con sesión |

Estas restricciones mejoran la experiencia pero no son la seguridad real: la autorización definitiva la hace el backend con `@PreAuthorize`. Si alguien saltara el front, la API igual respondería 403, y el front muestra ese mensaje.

## Publicar en S3
La app usa rutas del navegador (`/supervisor`, `/admin`...). En el bucket con hosting estático hay que configurar `index.html` como documento de índice y también como documento de error, para que al recargar una ruta interna se cargue la aplicación.

## Estructura de pruebas
El proveedor en memoria (`src/testing/MemoryFleetProvider.jsx`) se usa solo en las pruebas de las vistas, para no depender del backend. El proveedor real (`src/context/FleetProvider.jsx`) tiene sus propias pruebas con la API simulada.
