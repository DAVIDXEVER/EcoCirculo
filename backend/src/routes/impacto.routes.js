import { Router } from "express";
import { db } from "../db.js";
import { autenticar } from "../auth.js";

const router = Router();

// Indicadores del tablero de impacto ambiental y social
router.get("/", autenticar, (req, res) => {
  let pesajes = db.pesajes;
  if (req.usuario.rol === "reciclador") pesajes = pesajes.filter((p) => p.recicladorId === req.usuario.id);
  if (req.usuario.rol === "generador") {
    const ids = db.solicitudes.filter((s) => s.generadorId === req.usuario.id).map((s) => s.id);
    pesajes = pesajes.filter((p) => ids.includes(p.solicitudId));
  }

  const kgAprovechados = pesajes.reduce((a, p) => a + p.pesoKg, 0);
  const ingresosGenerados = pesajes.reduce((a, p) => a + p.valorLiquidado, 0);
  const co2Evitado = pesajes.reduce((a, p) => {
    const m = db.materiales.find((x) => x.nombre === p.material);
    return a + p.pesoKg * (m?.factorCO2 || 0);
  }, 0);

  res.json({
    kgAprovechados: Number(kgAprovechados.toFixed(2)),
    co2EvitadoKg: Number(co2Evitado.toFixed(2)),
    ingresosGenerados,
    recoleccionesCompletadas: pesajes.length,
  });
});

export default router;
