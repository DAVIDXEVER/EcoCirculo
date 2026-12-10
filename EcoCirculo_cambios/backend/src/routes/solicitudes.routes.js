import { Router } from "express";
import { query, LOCALIDADES_COBERTURA } from "../db.js";
import { autenticar, permitir } from "../auth.js";
import { asincrono, ErrorApi } from "../errores.js";

const router = Router();
router.use(autenticar);

const CAMPOS = `s.id, s.generador_id AS "generadorId", s.reciclador_id AS "recicladorId",
  s.material_id AS "materialId", s.direccion, s.localidad, s.peso_estimado_kg AS "pesoEstimadoKg",
  to_char(s.fecha_programada, 'YYYY-MM-DD') AS "fechaProgramada", s.estado`;

// Cada rol ve lo que le corresponde (propiedad del recurso)
function visibles(usuario, filtros = [], params = []) {
  const where = [...filtros];
  const valores = [...params];
  if (usuario.rol !== "admin") {
    valores.push(usuario.id);
    where.push(
      usuario.rol === "generador"
        ? `s.generador_id = $${valores.length}`
        : `(s.reciclador_id = $${valores.length} OR s.estado = 'pendiente')`
    );
  }
  return query(
    `SELECT ${CAMPOS}, m.nombre AS material FROM solicitudes s JOIN materiales m ON m.id = s.material_id
     ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY s.id`,
    valores
  );
}

router.get("/", asincrono(async (req, res) => {
  const { estado } = req.query;
  res.json(await (estado ? visibles(req.usuario, ["s.estado = $1"], [estado]) : visibles(req.usuario)));
}));

router.post("/", permitir("generador"), asincrono(async (req, res) => {
  const { direccion, localidad, materialId, pesoEstimadoKg, fechaProgramada } = req.body || {};
  // Regla de negocio: dirección y localidad dentro de la zona de cobertura
  if (!direccion || !localidad) throw new ErrorApi(400, "La solicitud debe tener dirección y localidad");
  if (!LOCALIDADES_COBERTURA.includes(localidad))
    throw new ErrorApi(422, `Localidad fuera de cobertura. Cobertura: ${LOCALIDADES_COBERTURA.join(", ")}`);
  const [material] = await query("SELECT id FROM materiales WHERE id = $1", [Number(materialId)]);
  if (!material) throw new ErrorApi(400, "materialId no existe");
  if (!(Number(pesoEstimadoKg) > 0)) throw new ErrorApi(400, "pesoEstimadoKg debe ser mayor a 0");

  const [solicitud] = await query(
    `INSERT INTO solicitudes AS s (generador_id, material_id, direccion, localidad, peso_estimado_kg, fecha_programada)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING ${CAMPOS}`,
    [req.usuario.id, material.id, direccion, localidad, Number(pesoEstimadoKg), fechaProgramada || null]
  );
  res.status(201).json(solicitud);
}));

router.get("/:id", asincrono(async (req, res) => {
  const [s] = await visibles(req.usuario, ["s.id = $1"], [Number(req.params.id)]);
  if (!s) throw new ErrorApi(404, "Solicitud no encontrada");
  res.json(s);
}));

// El reciclador toma una solicitud pendiente (en un solo UPDATE: dos no pueden tomar la misma)
router.patch("/:id/tomar", permitir("reciclador"), asincrono(async (req, res) => {
  const id = Number(req.params.id);
  const [s] = await query(
    `UPDATE solicitudes s SET estado = 'asignada', reciclador_id = $1
     WHERE s.id = $2 AND s.estado = 'pendiente' RETURNING ${CAMPOS}`,
    [req.usuario.id, id]
  );
  if (s) return res.json(s);
  const [existe] = await query("SELECT id FROM solicitudes WHERE id = $1", [id]);
  if (!existe) throw new ErrorApi(404, "Solicitud no encontrada");
  throw new ErrorApi(409, "La solicitud ya no está pendiente");
}));

// Transiciones de estado permitidas
const TRANSICIONES = { asignada: ["en_camino"], en_camino: ["recogida"] };

router.patch("/:id/estado", permitir("reciclador"), asincrono(async (req, res) => {
  const id = Number(req.params.id);
  const [actual] = await query("SELECT estado FROM solicitudes WHERE id = $1 AND reciclador_id = $2", [id, req.usuario.id]);
  if (!actual) throw new ErrorApi(404, "Solicitud no encontrada o no asignada a ti");
  const { estado } = req.body || {};
  if (!TRANSICIONES[actual.estado]?.includes(estado))
    throw new ErrorApi(409, `No se puede pasar de '${actual.estado}' a '${estado}'`);
  const [s] = await query(
    `UPDATE solicitudes s SET estado = $1 WHERE s.id = $2 AND s.estado = $3 RETURNING ${CAMPOS}`,
    [estado, id, actual.estado]
  );
  if (!s) throw new ErrorApi(409, "La solicitud cambió de estado, vuelve a consultar");
  res.json(s);
}));

router.delete("/:id", permitir("generador"), asincrono(async (req, res) => {
  const id = Number(req.params.id);
  const [s] = await query(
    "UPDATE solicitudes SET estado = 'cancelada' WHERE id = $1 AND generador_id = $2 AND estado = 'pendiente' RETURNING id",
    [id, req.usuario.id]
  );
  if (s) return res.status(204).end();
  const [existe] = await query("SELECT id FROM solicitudes WHERE id = $1 AND generador_id = $2", [id, req.usuario.id]);
  if (!existe) throw new ErrorApi(404, "Solicitud no encontrada");
  throw new ErrorApi(409, "Solo se cancelan solicitudes pendientes");
}));

export default router;
