import { prisma } from "./db_client.js";

/*
todo (rough plan, subject to change)

getAllStories(title, published)
getStoryById(storyId)
createStory(title, desc, startScene)
editStory(storyId, title, summary, startScene) - arguments are optional, so we don't have to provide all of them at once. e.g. we can edit only one thing
publishStory(storyId) - publishes the story if doesn't break any rules. in case it does, it explains whats wrong (if the story is marked unpublished, we cannot play it)
deleteStory(storyId)

getAllScenes(storyId)
getSceneById(sceneId) - info about Scene and its choices
createScene(text) - maybe we should be able to make a scene without text? or should it have default text
editScene(sceneId, text, choices)
deleteScene(sceneId)

getAllChoices(sceneId)
createChoice(sceneId, text)
editChoice(sceneId, text)
deleteChoice(sceneId)

setPlaythrough(storyId, SceneId)
getPlaythrough()
*/

// select - which fields, include - whether to show related table

export async function getAllStories(title, isPublished) {
    const where = {};

    if (title !== undefined) {
        where.title = title;
    }

    if (isPublished !== undefined) {
        where.isPublished = isPublished;
    }

    const res = await prisma.story.findMany({ where })
    return res;
}

export async function getStoryById(storyId) {
    const res = await prisma.story.findUnique({ where: { id: storyId } });
    return res;
}

// maybe make story title unique so that operations can be done using title

console.log(await getStoryById(0)); 
