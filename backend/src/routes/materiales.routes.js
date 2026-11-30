import { Router } from "express";
import { db } from "../db.js";
import { autenticar } from "../auth.js";

const router = Router();

router.get("/", autenticar, (_req, res) => res.json(db.materiales));

export default router;
