const { Router } = require("express");
const db = require("../db_operations.js");

const router = Router();

// Story routes

router.get("/", db.getAllStories);
router.get("/:id", db.getStoryById);
router.post("/", db.createStory);
router.put("/:id", db.editStory);
router.delete("/:id", db.deleteStory);

module.exports = router;