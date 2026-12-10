import express from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import { openapi } from "./swagger.js";
import { query } from "./db.js";
import { asincrono, manejadorErrores } from "./errores.js";
import authRoutes from "./routes/auth.routes.js";
import solicitudesRoutes from "./routes/solicitudes.routes.js";
import pesajesRoutes from "./routes/pesajes.routes.js";
import materialesRoutes from "./routes/materiales.routes.js";
import impactoRoutes from "./routes/impacto.routes.js";

export const app = express();

const origenes = (process.env.CORS_ORIGIN || "http://localhost:5173").split(",");
app.use(cors({ origin: origenes }));
app.use(express.json());

// Documentación interactiva Swagger UI
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapi));
app.get("/api-docs.json", (_req, res) => res.json(openapi));

app.get("/", (_req, res) => res.json({ servicio: "API EcoCírculo", docs: "/api-docs" }));
// Comprueba que la API y la base de datos respondan
app.get("/api/salud", asincrono(async (_req, res) => {
  await query("SELECT 1");
  res.json({ api: "ok", baseDeDatos: "ok" });
}));
app.use("/api/auth", authRoutes);
app.use("/api/solicitudes", solicitudesRoutes);
app.use("/api/pesajes", pesajesRoutes);
app.use("/api/materiales", materialesRoutes);
app.use("/api/impacto", impactoRoutes);

app.use((_req, res) => res.status(404).json({ error: "Ruta no encontrada" }));
app.use(manejadorErrores);
