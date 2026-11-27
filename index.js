import "dotenv/config";
import express from "express";

import { prisma } from "./backend/db_client.js";

import storyRoutes from "./backend/routes/storyRoutes.js";
import sceneRoutes from "./backend/routes/sceneRoutes.js";
import choiceRoutes from "./backend/routes/choiceRoutes.js";
import playthroughRoutes from "./backend/routes/playthroughRoutes.js";

const PORT = process.env.PORT || 3000;

const app = express();
app.use(express.json());

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.use("/stories", storyRoutes);
app.use("/scenes", sceneRoutes);
app.use("/choices", choiceRoutes);
app.use("/playthroughs", playthroughRoutes);

prisma.$connect()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
      console.log(`  /stories      - GET all, GET :id, POST, PUT :id, DELETE :id`);
      console.log(`  /scenes       - GET all, GET :id, POST, PUT :id, DELETE :id`);
      console.log(`  /choices      - GET all, POST, PUT :id, DELETE :id`);
      console.log(`  /playthroughs - GET all, GET :storyId, PUT :storyId/:sceneId`);
    });
  })
  .catch((err) => {
    console.error("Failed to connect to the database:", err);
    process.exit(1);
  });

  // Martins code basically just in module js not common