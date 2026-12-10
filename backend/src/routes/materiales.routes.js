import { Router } from "express";
import { query } from "../db.js";
import { autenticar } from "../auth.js";
import { asincrono } from "../errores.js";

const router = Router();

router.get("/", autenticar, asincrono(async (_req, res) => {
  res.json(await query(`SELECT id, nombre, precio_kg AS "precioKg", factor_co2 AS "factorCO2" FROM materiales ORDER BY id`));
}));

export default router;
