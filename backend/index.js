import "dotenv/config";
import express from "express";

import { prisma } from "./db_client.js";

import storyRoutes from "./routes/storyRoutes.js";
import sceneRoutes from "./routes/sceneRoutes.js";
import choiceRoutes from "./routes/choiceRoutes.js";
import playthroughRoutes from "./routes/playthroughRoutes.js";

const PORT = process.env.PORT || 3000;

export const app = express();

app.use(express.json());

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// Log every request
app.use((req, res, next) => {
  if (process.env.NODE_ENV !== "test") {
    console.log(`${req.method} ${req.url}`);
  }
  next();
});

app.use("/stories", storyRoutes);
app.use("/scenes", sceneRoutes);
app.use("/choices", choiceRoutes);
app.use("/playthroughs", playthroughRoutes);

app.use((err, req, res, next) => {
  if (process.env.NODE_ENV !== "test") {
    console.error("ERROR:", err);
  }
  const status = err.status || 500;
  const payload = { error: err.message };
  if (err.details) {
    payload.details = err.details;
  }
  res.status(status).json(payload);
});

if (process.env.NODE_ENV !== "test") {
  prisma.$connect()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server listening on http://localhost:${PORT}`);
        console.log(`  /stories      - GET all (scenes), GET /all, GET :id, POST, PUT :id, DELETE :id`);
        console.log(`  /scenes       - GET all (choices), GET :id, POST, PUT :id, DELETE :id`);
        console.log(`  /choices      - POST, PUT :id, DELETE :id`);
        console.log(`  /playthroughs - GET all, GET :storyId, PUT :storyId/:sceneId`);
      });
    })
    .catch((err) => {
      console.error("Failed to connect to the database:", err);
      process.exit(1);
    });
}

// Martins code basically just in module js not common