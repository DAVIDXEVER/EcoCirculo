import { Router } from "express";
import { db } from "../db.js";
import { autenticar, permitir } from "../auth.js";

const router = Router();
router.use(autenticar);

router.get("/", (req, res) => {
  let lista = db.pesajes;
  if (req.usuario.rol === "reciclador") lista = lista.filter((p) => p.recicladorId === req.usuario.id);
  if (req.usuario.rol === "generador") {
    const ids = db.solicitudes.filter((s) => s.generadorId === req.usuario.id).map((s) => s.id);
    lista = lista.filter((p) => ids.includes(p.solicitudId));
  }
  res.json(lista);
});

// Regla de negocio: el reciclador solo pesa solicitudes asignadas a él
// en estado "en_camino" o "recogida". El pesaje es inmodificable (no hay PUT ni DELETE).
router.post("/", permitir("reciclador"), (req, res) => {
  const { solicitudId, pesoKg } = req.body || {};
  const s = db.solicitudes.find((x) => x.id === Number(solicitudId) && x.recicladorId === req.usuario.id);
  if (!s) return res.status(404).json({ error: "Solicitud no encontrada o no asignada a ti" });
  if (!["en_camino", "recogida"].includes(s.estado))
    return res.status(409).json({ error: "Solo se pesa en estado 'en_camino' o 'recogida'" });
  if (!(Number(pesoKg) > 0)) return res.status(400).json({ error: "pesoKg debe ser mayor a 0" });

  const material = db.materiales.find((m) => m.id === s.materialId);
  const pesaje = {
    id: db.seq.pesajes++,
    solicitudId: s.id,
    recicladorId: req.usuario.id,
    material: material.nombre,
    pesoKg: Number(pesoKg),
    precioKg: material.precioKg, // precio vigente al momento del pesaje (trazabilidad)
    valorLiquidado: Number(pesoKg) * material.precioKg,
    fecha: new Date().toISOString(),
  };
  db.pesajes.push(pesaje);
  s.estado = "completada";
  res.status(201).json(pesaje);
});

export default router;
