import request from "supertest";
import { app } from "../backend/index.js";
import { prisma } from "../backend/db_client.js";

describe("Branching Story API", () => {
  let scene1;
  let scene2;
  let choice;
  let story;

  afterAll(async () => {
    if (story) {
      await prisma.playthrough.deleteMany({ where: { storyId: story.id } });
    }
    if (choice) {
      await prisma.choice.deleteMany({ where: { id: choice.id } });
    }
    if (story) {
      await prisma.story.deleteMany({ where: { id: story.id } });
    }
    if (scene1 || scene2) {
      const ids = [scene1?.id, scene2?.id].filter(Boolean);
      await prisma.scene.deleteMany({ where: { id: { in: ids } } });
    }
    await prisma.$disconnect();
  });

  test("POST /scenes creates two scenes", async () => {
    const res1 = await request(app)
      .post("/scenes")
      .send({ text: "You wake up in a dark forest." });
    expect(res1.statusCode).toBe(200);
    expect(res1.body.text).toBe("You wake up in a dark forest.");
    scene1 = res1.body;

    const res2 = await request(app)
      .post("/scenes")
      .send({ text: "You find a hidden cabin." });
    expect(res2.statusCode).toBe(200);
    scene2 = res2.body;
  });

  test("POST /choices links scene1 to scene2", async () => {
    const res = await request(app)
      .post("/choices")
      .send({
        text: "Follow the lit path",
        fromScene: scene1.id,
        toScene: scene2.id,
      });
    expect(res.statusCode).toBe(200);
    expect(res.body.sceneId).toBe(scene1.id);
    expect(res.body.nextSceneId).toBe(scene2.id);
    choice = res.body;
  });

  test("POST /stories creates a story with scenes and startScene", async () => {
    const res = await request(app)
      .post("/stories")
      .send({
        title: "Jest Test Story",
        description: "Automated test run",
        scenes: [scene1.id, scene2.id],
        startScene: scene1.id,
      });
    expect(res.statusCode).toBe(200);
    expect(res.body.title).toBe("Jest Test Story");
    expect(res.body.startSceneId).toBe(scene1.id);
    story = res.body;
  });

  test("GET /stories/:id?includeScenes=true returns story with scenes", async () => {
    const res = await request(app).get(`/stories/${story.id}?includeScenes=true`);
    expect(res.statusCode).toBe(200);
    expect(res.body.scenes).toHaveLength(2);
  });

  test("PUT /playthroughs/:storyId/:sceneId creates and updates playthrough", async () => {
    const createRes = await request(app).put(`/playthroughs/${story.id}/${scene1.id}`);
    expect(createRes.statusCode).toBe(200);
    expect(createRes.body.sceneId).toBe(scene1.id);

    const updateRes = await request(app).put(`/playthroughs/${story.id}/${scene2.id}`);
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.sceneId).toBe(scene2.id);
  });

  test("GET /playthroughs/:storyId retrieves current playthrough", async () => {
    const res = await request(app).get(`/playthroughs/${story.id}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.storyId).toBe(story.id);
    expect(res.body.sceneId).toBe(scene2.id);
  });
});