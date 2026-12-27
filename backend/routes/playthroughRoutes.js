import { Router } from "express";
import * as db from "../db_operations.js";

const router = Router();

router.get("/", async (req, res) => {
  res.json(await db.getAllPlaythroughs(req.query.includeStory === "true", req.query.includeScene === "true"));
});

router.get("/:storyId", async (req, res) => {
  res.json(await db.getPlaythroughByStory(Number(req.params.storyId), req.query.includeStory === "true", req.query.includeScene === "true"));
});

router.put("/:storyId/:sceneId", async (req, res) => {
  res.json(await db.setPlaythrough(Number(req.params.storyId), Number(req.params.sceneId)));
});

router.post("/:id/choices", async (req, res, next) => {
  try {
    const playthroughId = Number(req.params.id);
    const choiceId = Number(req.body.choiceId);
    const updated = await db.makeMove(playthroughId, choiceId);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

export default router;