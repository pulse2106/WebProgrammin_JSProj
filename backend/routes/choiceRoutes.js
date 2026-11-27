import { Router } from "express";
import * as db from "../db_operations.js";

const router = Router();

// Choice routes

router.get("/", db.getAllChoices);
router.post("/", db.createChoice);
router.put("/:id", db.editChoice);
router.delete("/:id", db.deleteChoice);

export default router;