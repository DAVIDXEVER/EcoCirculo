import { Router } from "express";
import bcrypt from "bcryptjs";
import { query } from "../db.js";
import { firmarToken } from "../auth.js";
import { asincrono, ErrorApi } from "../errores.js";

const router = Router();

router.post("/registro", asincrono(async (req, res) => {
  const { nombre, email, password, rol } = req.body || {};
  if (!nombre || !email || typeof password !== "string" || password.length < 8)
    throw new ErrorApi(400, "nombre, email y password (mínimo 8 caracteres) son obligatorios");
  if (!["generador", "reciclador"].includes(rol))
    throw new ErrorApi(400, "rol debe ser 'generador' o 'reciclador'");

  const [usuario] = await query(
    `INSERT INTO usuarios (nombre, email, password, rol) VALUES ($1,$2,$3,$4)
     ON CONFLICT (email) DO NOTHING RETURNING id, nombre, email, rol`,
    [nombre, String(email).toLowerCase(), bcrypt.hashSync(password, 8), rol]
  );
  if (!usuario) throw new ErrorApi(409, "El correo ya está registrado");
  res.status(201).json(usuario);
}));

router.post("/login", asincrono(async (req, res) => {
  const { email, password } = req.body || {};
  const [usuario] = await query("SELECT * FROM usuarios WHERE email = $1", [String(email || "").toLowerCase()]);
  if (!usuario || !bcrypt.compareSync(String(password || ""), usuario.password))
    throw new ErrorApi(401, "Credenciales incorrectas");
  res.json({
    token: firmarToken(usuario),
    usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol },
  });
}));

export default router;
