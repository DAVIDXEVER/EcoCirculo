// Manejo centralizado de errores de la API.
export class ErrorApi extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Envía los errores de las rutas asíncronas al manejador central
export const asincrono = (fn) => (req, res, next) => fn(req, res, next).catch(next);

// Códigos de PostgreSQL causados por datos mal enviados
const DATOS_INVALIDOS = ["22P02", "22003", "22007", "22008", "23502", "23514"];

export function manejadorErrores(err, _req, res, _next) {
  if (err instanceof ErrorApi) return res.status(err.status).json({ error: err.message });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "El JSON enviado no es válido" });
  if (DATOS_INVALIDOS.includes(err.code)) return res.status(400).json({ error: "Alguno de los datos enviados no es válido" });
  if (err.code === "23505") return res.status(409).json({ error: "El registro ya existe" });

  // Error inesperado: se registra en el servidor y no se muestran detalles al cliente
  console.error(err);
  res.status(500).json({ error: "Error interno del servidor" });
}
