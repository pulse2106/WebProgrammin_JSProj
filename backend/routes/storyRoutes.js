import { Router } from "express";
import * as db from "../db_operations.js";

const router = Router();

router.get("/", async (req, res) => {
  const storyId = req.query.storyId ? Number(req.query.storyId) : undefined;
  res.json(await db.getAllScenes(storyId, req.query.includeChoices === "true", req.query.includeIncomingChoices === "true"));
});

router.get("/:id", async (req, res) => {
  res.json(await db.getStoryById(Number(req.params.id), req.query.includeScenes === "true"));
});

router.post("/", async (req, res) => {
  const { title, description, scenes, startScene } = req.body;
  res.json(await db.createStory(title, description, scenes, startScene));
});

router.put("/:id", async (req, res) => {
  const { title, description, scenes, startScene } = req.body;
  res.json(await db.editStory(Number(req.params.id), title, description, scenes, startScene));
});

router.post("/:id/publish", async (req, res) => {
  res.json(await db.publishStory(Number(req.params.id)));
});

router.post("/:id/unpublish", async (req, res) => {
  res.json(await db.unpublishStory(Number(req.params.id)));
});


router.delete("/:id", async (req, res) => {
  res.json(await db.deleteStory(Number(req.params.id)));
});

export default router;