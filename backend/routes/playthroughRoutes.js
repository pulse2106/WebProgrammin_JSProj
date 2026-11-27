const { Router } = require("express");
const db = require("../db_operations.js");

const router = Router();

// Playthrough routes

router.get("/", db.getAllPlaythroughs);
router.get("/:storyId", db.getPlaythroughByStory);
router.put("/:storyId/:sceneId", db.setPlaythrough);

module.exports = router;