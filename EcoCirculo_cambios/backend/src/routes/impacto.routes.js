import { Router } from "express";
import { query } from "../db.js";
import { autenticar } from "../auth.js";
import { asincrono } from "../errores.js";

const router = Router();

// Indicadores del tablero de impacto ambiental y social
router.get("/", autenticar, asincrono(async (req, res) => {
  const filtro = { reciclador: "WHERE p.reciclador_id = $1", generador: "WHERE s.generador_id = $1" }[req.usuario.rol];
  const [totales] = await query(
    `SELECT COALESCE(ROUND(SUM(p.peso_kg), 2), 0) AS "kgAprovechados",
            COALESCE(ROUND(SUM(p.peso_kg * m.factor_co2), 2), 0) AS "co2EvitadoKg",
            COALESCE(SUM(p.valor_liquidado), 0) AS "ingresosGenerados",
            COUNT(*)::int AS "recoleccionesCompletadas"
     FROM pesajes p JOIN solicitudes s ON s.id = p.solicitud_id JOIN materiales m ON m.id = s.material_id
     ${filtro || ""}`,
    filtro ? [req.usuario.id] : []
  );
  res.json(totales);
}));

export default router;
