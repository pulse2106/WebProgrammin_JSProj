import { Router } from "express";
import * as db from "../db_operations.js";

const router = Router();

// Playthrough routes

router.get("/", db.getAllPlaythroughs);
router.get("/:storyId", db.getPlaythroughByStory);
router.put("/:storyId/:sceneId", db.setPlaythrough);

export default router;