import { Router } from "express";
import { pool, query } from "../db.js";
import { autenticar, permitir } from "../auth.js";
import { asincrono, ErrorApi } from "../errores.js";

const router = Router();
router.use(autenticar);

const CAMPOS = `p.id, p.solicitud_id AS "solicitudId", p.reciclador_id AS "recicladorId",
  p.peso_kg AS "pesoKg", p.precio_kg AS "precioKg", p.valor_liquidado AS "valorLiquidado", p.fecha`;

router.get("/", asincrono(async (req, res) => {
  const filtro = { reciclador: "WHERE p.reciclador_id = $1", generador: "WHERE s.generador_id = $1" }[req.usuario.rol];
  res.json(await query(
    `SELECT ${CAMPOS}, m.nombre AS material FROM pesajes p
     JOIN solicitudes s ON s.id = p.solicitud_id JOIN materiales m ON m.id = s.material_id
     ${filtro || ""} ORDER BY p.id`,
    filtro ? [req.usuario.id] : []
  ));
}));

// Regla de negocio: el reciclador solo pesa solicitudes asignadas a él en estado
// "en_camino" o "recogida". El pesaje es inmodificable (no hay PUT ni DELETE).
router.post("/", permitir("reciclador"), asincrono(async (req, res) => {
  const { solicitudId, pesoKg } = req.body || {};
  const peso = Number(pesoKg);
  const conexion = await pool.connect();
  try {
    // Transacción: el pesaje y el cambio de estado se guardan juntos o no se guarda nada
    await conexion.query("BEGIN");
    const { rows: [s] } = await conexion.query(
      `SELECT s.id, s.estado, m.nombre AS material, m.precio_kg AS "precioKg"
       FROM solicitudes s JOIN materiales m ON m.id = s.material_id
       WHERE s.id = $1 AND s.reciclador_id = $2 FOR UPDATE OF s`,
      [Number(solicitudId), req.usuario.id]
    );
    if (!s) throw new ErrorApi(404, "Solicitud no encontrada o no asignada a ti");
    if (!["en_camino", "recogida"].includes(s.estado))
      throw new ErrorApi(409, "Solo se pesa en estado 'en_camino' o 'recogida'");
    if (!(peso > 0)) throw new ErrorApi(400, "pesoKg debe ser mayor a 0");

    const { rows: [pesaje] } = await conexion.query(
      `INSERT INTO pesajes AS p (solicitud_id, reciclador_id, peso_kg, precio_kg, valor_liquidado)
       VALUES ($1,$2,$3,$4, ROUND($3::numeric * $4::numeric, 2)) RETURNING ${CAMPOS}`,
      [s.id, req.usuario.id, peso, s.precioKg]
    );
    await conexion.query("UPDATE solicitudes SET estado = 'completada' WHERE id = $1", [s.id]);
    await conexion.query("COMMIT");
    res.status(201).json({ ...pesaje, material: s.material });
  } catch (e) {
    await conexion.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    conexion.release();
  }
}));

export default router;
