import "dotenv/config";
import express from "express";

import storyRoutes from "./backend/routes/storyRoutes.js";
import sceneRoutes from "./backend/routes/sceneRoutes.js";
import choiceRoutes from "./backend/routes/choiceRoutes.js";
import playthroughRoutes from "./backend/routes/playthroughRoutes.js";

const PORT = process.env.PORT || 3000;

const app = express();
app.use(express.json());

app.use("/stories", storyRoutes);
app.use("/scenes", sceneRoutes);
app.use("/choices", choiceRoutes);
app.use("/playthroughs", playthroughRoutes);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});