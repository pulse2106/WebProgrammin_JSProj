import "dotenv/config";
import express from "express";

import storyRoutes from "./routes/storyRoutes.js";
import sceneRoutes from "./routes/sceneRoutes.js";
import choiceRoutes from "./routes/choiceRoutes.js";
import playthroughRoutes from "./routes/playthroughRoutes.js";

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