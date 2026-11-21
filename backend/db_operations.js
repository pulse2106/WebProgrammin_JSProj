import { prisma } from "./db_client.js";

/*
todo (rough plan, subject to change)

getAllStories(published, page, perPage) - can be improved by adding search by name
getStoryById(storyId)
createStory(title, summary, startScene)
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