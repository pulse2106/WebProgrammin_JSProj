import { Router } from "express";
import * as db from "../db_operations.js";

const router = Router();

router.get("/", async (req, res) => {
  res.json(await db.getAllChoices(Number(req.query.sceneId)));
});

router.post("/", async (req, res) => {
  const { text, fromScene, toScene } = req.body;
  res.json(await db.createChoice(text, fromScene, toScene));
});

router.put("/:id", async (req, res) => {
  const { text, fromScene, toScene } = req.body;
  res.json(await db.editChoice(Number(req.params.id), text, fromScene, toScene));
});

router.delete("/:id", async (req, res) => {
  res.json(await db.deleteChoice(Number(req.params.id)));
});

export default router;