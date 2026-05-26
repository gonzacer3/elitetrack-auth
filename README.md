# EliteTrack QP — Módulo Auth / RBAC

Sistema de autenticación y control de acceso basado en roles (RF01).

## Estructura

```
elitetrack-auth/
├── backend/
│   ├── src/
│   │   ├── app.js                  ← Entry point Express
│   │   ├── config/database.js      ← Sequelize + SQLite
│   │   ├── models/User.js          ← Modelo con RBAC + bcrypt
│   │   ├── controllers/
│   │   │   └── authController.js   ← login / me / logout
│   │   ├── middleware/
│   │   │   └── auth.js             ← verificarToken / requierePermiso / soloRoles
│   │   └── routes/
│   │       ├── auth.js             ← /api/auth/*
│   │       └── admin.js            ← /api/admin/* (protegidas)
│   └── tests/
│       └── auth.test.js            ← CP-SEC01 a CP-SEC06 + tests generales
└── frontend/
    └── src/
        ├── context/AuthContext.jsx  ← Estado global de sesión
        ├── components/
        │   └── ProtectedRoute.jsx   ← Rutas protegidas por rol
        └── pages/
            ├── LoginPage.jsx        ← Caso de Uso A
            └── DashboardPage.jsx    ← Dashboard por rol
```

## Setup Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev        # Servidor en http://localhost:3001
npm test           # Tests CP-SEC01 a CP-SEC06 con cobertura
```

**Usuario de prueba generado automáticamente:**
- Email: `admin@elitetrack.com`
- Password: `Admin1234!`
- Rol: `Dirección`

## Setup Frontend

```bash
cd frontend
npm install
npm run dev        # App en http://localhost:5173
```

## Endpoints

| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| POST | `/api/auth/login` | Login (Caso de Uso A) | No |
| GET | `/api/auth/me` | Perfil del usuario | Token |
| POST | `/api/auth/logout` | Cerrar sesión | Token |
| GET | `/api/admin/usuarios` | Lista de usuarios | Dirección |
| GET | `/api/admin/projects` | Proyectos | Dirección |
| GET | `/api/admin/reportes` | Reportes QA | QA / Dirección |
| GET | `/api/health` | Health check | No |

## Roles y Permisos (RF01)

| Rol | Permisos |
|-----|----------|
| Consultor Interno | evidencias:leer, evidencias:subir, hitos:leer, proyectos:leer |
| Equipo de QA | evidencias:leer, evidencias:revisar, reportes:leer, hitos:leer, proyectos:leer |
| Dirección | Todo lo anterior + aprobar, admin:leer |
| Cliente Externo | proyectos:leer, hitos:leer |

## Tests CP-SEC (18 tests — cobertura ≥ 93%)

| ID | Descripción | Estado |
|----|-------------|--------|
| CP-SEC01 | Contraseña almacenada como hash bcrypt ($2b$) | ✓ |
| CP-SEC02 | JWT contiene `rol` y `exp` ≤ 15 minutos | ✓ |
| CP-SEC03 | Cliente Externo recibe HTTP 403 en endpoints de Dirección | ✓ |
| CP-SEC04 | Cuenta bloqueada tras 5 intentos fallidos (HTTP 423) | ✓ |
| CP-SEC05 | Token expirado recibe HTTP 401 | ✓ |
| CP-SEC06 | Cuenta se desbloquea automáticamente tras 15 minutos | ✓ |

## Requerimientos cumplidos

- **RF01** — RBAC con 4 roles diferenciados ✓
- **RNF02** — Sesión JWT expira a los 15 min ✓
- **CP-SEC01 a CP-SEC04** — Todos en estado PASS (criterio de avance a develop) ✓
- **Cobertura** — ≥ 90% líneas y branches ✓
- **DRE** — Defectos detectados en etapa de construcción, no en producción ✓
