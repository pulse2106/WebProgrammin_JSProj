import request from "supertest";
import { app } from "../backend/index.js";
import { prisma } from "../backend/db_client.js";

describe("Branching Story API", () => {
  let scene1;
  let scene2;
  let otherScene;
  let orphanScene;
  let choice;
  let otherChoice;
  let story;
  let otherStory;
  let playthrough;

  afterAll(async () => {
    const storyIds = [story?.id, otherStory?.id].filter(Boolean);
    const choiceIds = [choice?.id, otherChoice?.id].filter(Boolean);
    const sceneIds = [scene1?.id, scene2?.id, otherScene?.id, orphanScene?.id].filter(Boolean);

    if (storyIds.length) {
      await prisma.playthrough.deleteMany({ where: { storyId: { in: storyIds } } });
    }
    if (choiceIds.length) {
      await prisma.choice.deleteMany({ where: { id: { in: choiceIds } } });
    }
    if (storyIds.length) {
      await prisma.story.deleteMany({ where: { id: { in: storyIds } } });
    }
    if (sceneIds.length) {
      await prisma.scene.deleteMany({ where: { id: { in: sceneIds } } });
    }
    await prisma.$disconnect();
  });

  test("POST /scenes creates scenes", async () => {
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

    const res3 = await request(app)
      .post("/scenes")
      .send({ text: "An unreachable attic." });
    expect(res3.statusCode).toBe(200);
    orphanScene = res3.body;

    const res4 = await request(app)
      .post("/scenes")
      .send({ text: "A scene in another story." });
    expect(res4.statusCode).toBe(200);
    otherScene = res4.body;
  });

  test("POST /stories creates stories with scenes and startScene", async () => {
    const res = await request(app)
      .post("/stories")
      .send({
        title: "Jest Test Story",
        description: "Automated test run",
        scenes: [scene1.id, scene2.id, orphanScene.id],
        startScene: scene1.id,
      });
    expect(res.statusCode).toBe(200);
    expect(res.body.title).toBe("Jest Test Story");
    expect(res.body.startSceneId).toBe(scene1.id);
    story = res.body;

    const otherRes = await request(app)
      .post("/stories")
      .send({
        title: "Other Story",
        description: "Separate story for cross-story rule tests",
        scenes: [otherScene.id],
        startScene: otherScene.id,
      });
    expect(otherRes.statusCode).toBe(200);
    otherStory = otherRes.body;
  });

  test("Rule 1: POST /choices links same-story scenes and blocks cross-story links", async () => {
    const validRes = await request(app)
      .post("/choices")
      .send({
        text: "Follow the lit path",
        fromScene: scene1.id,
        toScene: scene2.id,
      });
    expect(validRes.statusCode).toBe(200);
    expect(validRes.body.sceneId).toBe(scene1.id);
    expect(validRes.body.nextSceneId).toBe(scene2.id);
    choice = validRes.body;

    const crossStoryRes = await request(app)
      .post("/choices")
      .send({
        text: "Illegal portal",
        fromScene: scene1.id,
        toScene: otherScene.id,
      });
    expect(crossStoryRes.statusCode).toBe(400);

    const otherChoiceRes = await request(app)
      .post("/choices")
      .send({
        text: "Loop inside other story",
        fromScene: otherScene.id,
        toScene: otherScene.id,
      });
    expect(otherChoiceRes.statusCode).toBe(200);
    otherChoice = otherChoiceRes.body;
  });

  test("GET /stories/:id?includeScenes=true returns story with scenes", async () => {
    const res = await request(app).get(`/stories/${story.id}?includeScenes=true`);
    expect(res.statusCode).toBe(200);
    expect(res.body.scenes).toHaveLength(3);
  });

  test("PUT /playthroughs/:storyId/:sceneId rejects unpublished story with 403", async () => {
    const res = await request(app).put(`/playthroughs/${story.id}/${scene1.id}`);
    expect(res.statusCode).toBe(403);
  });

  test("Rule 3: POST /stories/:id/publish rejects unreachable scenes with details", async () => {
    const failRes = await request(app).post(`/stories/${story.id}/publish`);
    expect(failRes.statusCode).toBe(400);
    expect(failRes.body.error).toBe("this story cannot be published");
    expect(failRes.body.details.unreachable).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: orphanScene.id }),
      ])
    );

    // Fix the story by removing the unreachable scene, then publish
    const editRes = await request(app)
      .put(`/stories/${story.id}`)
      .send({
        scenes: [scene1.id, scene2.id],
        startScene: scene1.id,
      });
    expect(editRes.statusCode).toBe(200);

    const publishRes = await request(app).post(`/stories/${story.id}/publish`);
    expect(publishRes.statusCode).toBe(200);
    expect(publishRes.body.isPublished).toBe(true);
  });

  test("PUT /playthroughs/:storyId/:sceneId creates and updates playthrough", async () => {
    const createRes = await request(app).put(`/playthroughs/${story.id}/${scene1.id}`);
    expect(createRes.statusCode).toBe(200);
    expect(createRes.body.sceneId).toBe(scene1.id);
    playthrough = createRes.body;

    const updateRes = await request(app).put(`/playthroughs/${story.id}/${scene2.id}`);
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.sceneId).toBe(scene2.id);
  });

  test("Rule 2: POST /playthroughs/:id/choices enforces legal moves", async () => {
    // Reset playthrough back to scene1
    await request(app).put(`/playthroughs/${story.id}/${scene1.id}`);

    // Wrong story choice -> 409
    const wrongStoryRes = await request(app)
      .post(`/playthroughs/${playthrough.id}/choices`)
      .send({ choiceId: otherChoice.id });
    expect(wrongStoryRes.statusCode).toBe(409);

    // Valid move from scene1 -> scene2 -> 200
    const validMoveRes = await request(app)
      .post(`/playthroughs/${playthrough.id}/choices`)
      .send({ choiceId: choice.id });
    expect(validMoveRes.statusCode).toBe(200);
    expect(validMoveRes.body.sceneId).toBe(scene2.id);

    // Same choice again while on scene2 (wrong scene) -> 409
    const wrongSceneRes = await request(app)
      .post(`/playthroughs/${playthrough.id}/choices`)
      .send({ choiceId: choice.id });
    expect(wrongSceneRes.statusCode).toBe(409);
  });

  test("GET /playthroughs/:storyId retrieves current playthrough", async () => {
    const res = await request(app).get(`/playthroughs/${story.id}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.storyId).toBe(story.id);
    expect(res.body.sceneId).toBe(scene2.id);
  });
});