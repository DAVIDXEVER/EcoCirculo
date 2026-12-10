# EcoCírculo Bogotá — Aplicación web (Actividad 4, Aplicación Web II)

Plataforma web para gestionar solicitudes de recolección de material aprovechable, pesajes con liquidación
a recicladores de oficio e indicadores de impacto ambiental. Basada en la propuesta de proyecto de la Entrega 1.

- **Backend:** Node.js + Express, autenticación JWT, documentación REST con **Swagger/OpenAPI**.
- **Frontend:** **React** (Vite) con **Hooks** (`useState`, `useEffect`, `useReducer`, `useContext`), **Context API**,
  **Axios** y **React Router**.
- **Base de datos:** **PostgreSQL** (4 tablas: usuarios, materiales, solicitudes y pesajes), creadas al iniciar la API.
- **Manejo de errores** centralizado en `backend/src/errores.js`.

## Estructura

```
ecocirculo/
├── backend/    API REST + Swagger (puerto 4000)
└── frontend/   SPA en React (puerto 5173)
```

## Ejecución local

Requiere Node.js 18 o superior y una base PostgreSQL (local o en [Neon](https://neon.tech)).
Pon su cadena de conexión en `DATABASE_URL` dentro de `backend/.env`.

```bash
# 1) Backend
cd backend
cp .env.example .env
npm install
npm run dev          # http://localhost:4000  ·  Swagger: http://localhost:4000/api-docs

# 2) Frontend (en otra terminal)
cd frontend
cp .env.example .env
npm install
npm run dev          # http://localhost:5173
```

## Usuarios de prueba (clave `Eco12345`)

| Rol        | Correo             | Qué puede hacer                                         |
|------------|--------------------|---------------------------------------------------------|
| generador  | generador@eco.co   | Crear/cancelar solicitudes, ver su impacto              |
| reciclador | reciclador@eco.co  | Tomar solicitudes, avanzar estado, registrar pesajes    |
| admin      | admin@eco.co       | Ver todas las solicitudes e indicadores globales        |

## Flujo de demostración

1. Ingresar como **generador** → crear solicitud (localidad dentro de cobertura).
2. Ingresar como **reciclador** → *Tomar* → *Salir a recoger* → *Marcar recogida* → *Pesajes* → registrar peso.
3. Ver el **tablero de impacto** (kg aprovechados, CO₂ evitado, ingresos).

## Reglas de negocio implementadas (de la Entrega 1)

- La solicitud exige dirección y localidad dentro de la zona de cobertura.
- El reciclador solo pesa solicitudes asignadas a él en estado `en_camino` o `recogida`.
- El pesaje es inmodificable (no existen endpoints PUT/DELETE) y guarda el precio vigente.
- Valor liquidado = peso × precio por kg del material.

## Despliegue

- **Backend (Render):** Web Service, *Root Directory* `backend`, Build `npm install`, Start `npm start`.
  Variables: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` (URL del frontend).
- **Frontend (Vercel):** *Root Directory* `frontend`, framework Vite. Variable: `VITE_API_URL` (URL del backend).
  El archivo `vercel.json` redirige todas las rutas a `index.html` para que React Router funcione.
