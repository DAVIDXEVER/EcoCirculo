import jwt from "jsonwebtoken";

const SECRET = () => process.env.JWT_SECRET || "dev-secret";

export const firmarToken = (usuario) =>
  jwt.sign({ id: usuario.id, rol: usuario.rol, nombre: usuario.nombre }, SECRET(), { expiresIn: "8h" });

// Middleware: exige el encabezado  Authorization: Bearer <token>
export function autenticar(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Token requerido" });
  try {
    req.usuario = jwt.verify(token, SECRET());
    next();
  } catch {
    res.status(401).json({ error: "Token inválido o vencido" });
  }
}

// Middleware: autorización basada en roles
export const permitir = (...roles) => (req, res, next) =>
  roles.includes(req.usuario.rol) ? next() : res.status(403).json({ error: "No tienes permiso para esta acción" });
