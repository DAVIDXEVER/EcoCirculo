import { Router } from "express";
import { db, LOCALIDADES_COBERTURA } from "../db.js";
import { autenticar, permitir } from "../auth.js";

const router = Router();
router.use(autenticar);

// Cada rol ve lo que le corresponde (propiedad del recurso)
function visibles(usuario) {
  if (usuario.rol === "admin") return db.solicitudes;
  if (usuario.rol === "generador") return db.solicitudes.filter((s) => s.generadorId === usuario.id);
  // reciclador: sus asignadas + las pendientes disponibles para tomar
  return db.solicitudes.filter((s) => s.recicladorId === usuario.id || s.estado === "pendiente");
}

router.get("/", (req, res) => {
  const { estado } = req.query;
  let lista = visibles(req.usuario);
  if (estado) lista = lista.filter((s) => s.estado === estado);
  const material = (id) => db.materiales.find((m) => m.id === id)?.nombre;
  res.json(lista.map((s) => ({ ...s, material: material(s.materialId) })));
});

router.post("/", permitir("generador"), (req, res) => {
  const { direccion, localidad, materialId, pesoEstimadoKg, fechaProgramada } = req.body || {};
  // Regla de negocio: dirección geolocalizada y dentro de la zona de cobertura
  if (!direccion || !localidad)
    return res.status(400).json({ error: "La solicitud debe tener dirección y localidad" });
  if (!LOCALIDADES_COBERTURA.includes(localidad))
    return res.status(422).json({ error: `Localidad fuera de cobertura. Cobertura: ${LOCALIDADES_COBERTURA.join(", ")}` });
  if (!db.materiales.some((m) => m.id === Number(materialId)))
    return res.status(400).json({ error: "materialId no existe" });
  if (!(Number(pesoEstimadoKg) > 0)) return res.status(400).json({ error: "pesoEstimadoKg debe ser mayor a 0" });

  const solicitud = {
    id: db.seq.solicitudes++,
    generadorId: req.usuario.id,
    direccion,
    localidad,
    materialId: Number(materialId),
    pesoEstimadoKg: Number(pesoEstimadoKg),
    fechaProgramada: fechaProgramada || null,
    estado: "pendiente",
    recicladorId: null,
  };
  db.solicitudes.push(solicitud);
  res.status(201).json(solicitud);
});

router.get("/:id", (req, res) => {
  const s = visibles(req.usuario).find((x) => x.id === Number(req.params.id));
  if (!s) return res.status(404).json({ error: "Solicitud no encontrada" });
  res.json(s);
});

// El reciclador toma una solicitud pendiente
router.patch("/:id/tomar", permitir("reciclador"), (req, res) => {
  const s = db.solicitudes.find((x) => x.id === Number(req.params.id));
  if (!s) return res.status(404).json({ error: "Solicitud no encontrada" });
  if (s.estado !== "pendiente") return res.status(409).json({ error: "La solicitud ya no está pendiente" });
  s.estado = "asignada";
  s.recicladorId = req.usuario.id;
  res.json(s);
});

// Transiciones de estado permitidas
const TRANSICIONES = {
  asignada: ["en_camino"],
  en_camino: ["recogida"],
};

router.patch("/:id/estado", permitir("reciclador"), (req, res) => {
  const s = db.solicitudes.find((x) => x.id === Number(req.params.id) && x.recicladorId === req.usuario.id);
  if (!s) return res.status(404).json({ error: "Solicitud no encontrada o no asignada a ti" });
  const { estado } = req.body || {};
  if (!TRANSICIONES[s.estado]?.includes(estado))
    return res.status(409).json({ error: `No se puede pasar de '${s.estado}' a '${estado}'` });
  s.estado = estado;
  res.json(s);
});

router.delete("/:id", permitir("generador"), (req, res) => {
  const s = db.solicitudes.find((x) => x.id === Number(req.params.id) && x.generadorId === req.usuario.id);
  if (!s) return res.status(404).json({ error: "Solicitud no encontrada" });
  if (s.estado !== "pendiente") return res.status(409).json({ error: "Solo se cancelan solicitudes pendientes" });
  s.estado = "cancelada";
  res.status(204).end();
});

export default router;
