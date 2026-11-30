import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "../db.js";
import { firmarToken } from "../auth.js";

const router = Router();

router.post("/registro", (req, res) => {
  const { nombre, email, password, rol } = req.body || {};
  if (!nombre || !email || !password || password.length < 8)
    return res.status(400).json({ error: "nombre, email y password (mínimo 8 caracteres) son obligatorios" });
  if (!["generador", "reciclador"].includes(rol))
    return res.status(400).json({ error: "rol debe ser 'generador' o 'reciclador'" });
  if (db.usuarios.some((u) => u.email === email.toLowerCase()))
    return res.status(409).json({ error: "El correo ya está registrado" });

  const usuario = {
    id: db.seq.usuarios++,
    nombre,
    email: email.toLowerCase(),
    password: bcrypt.hashSync(password, 8),
    rol,
  };
  db.usuarios.push(usuario);
  res.status(201).json({ id: usuario.id, nombre, email: usuario.email, rol });
});

router.post("/login", (req, res) => {
  const { email, password } = req.body || {};
  const usuario = db.usuarios.find((u) => u.email === (email || "").toLowerCase());
  if (!usuario || !bcrypt.compareSync(password || "", usuario.password))
    return res.status(401).json({ error: "Credenciales incorrectas" });
  res.json({
    token: firmarToken(usuario),
    usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol },
  });
});

export default router;
