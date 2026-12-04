import { Router } from "express";
import * as db from "../db_operations.js";

const router = Router();

router.get("/", async (req, res) => {
  const sceneId = req.query.sceneId ? Number(req.query.sceneId) : undefined;
  res.json(await db.getAllChoices(sceneId));
});

router.get("/:id", async (req, res) => {
  res.json(await db.getSceneById(Number(req.params.id), req.query.includeChoices === "true", req.query.includeIncomingChoices === "true"));
});

router.post("/", async (req, res) => {
  res.json(await db.createScene(req.body.text, req.body.image));
});

router.put("/:id", async (req, res) => {
  res.json(await db.editScene(Number(req.params.id), req.body.text, req.body.image));
});

router.delete("/:id", async (req, res) => {
  res.json(await db.deleteScene(Number(req.params.id)));
});

export default router;