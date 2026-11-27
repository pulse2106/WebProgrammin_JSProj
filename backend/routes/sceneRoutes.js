const { Router } = require("express");
const db = require("../db_operations.js");

const router = Router();

// Scene routes

router.get("/", db.getAllScenes);
router.get("/:id", db.getSceneById);
router.post("/", db.createScene);
router.put("/:id", db.editScene);
router.delete("/:id", db.deleteScene);

module.exports = router;
