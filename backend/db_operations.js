import { prisma } from "./db_client.js";

/*
TODO (rough plan, subject to change)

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

notes:
select - which fields, include - whether to show related table
null is a value, undefined does nothing
*/

/*
Assumptions

Stories, scenes and choices are first edited in the browser. The DB is not modified dynamically, but only when we save our work.
To prevent unnecesarily complex algorithm, after modifying an existing story we should break all existing relations and then create the new ones.
Playthrough is the only one updated dynamically.
The functions are made based on that
*/

function checkUndefined(obj, msg) {
    if (Object.values(obj).includes(undefined)) {
        let error_msg = msg ?? "Missing required parameters: ";

        let missing_params = [];
        for (const [key, value] of Object.entries(obj)) {
            if (value === undefined) {
                missing_params.push(key);
            }
        }

        missing_params = missing_params.join();
        error_msg = error_msg.concat(missing_params);

        throw new Error(error_msg);
    }
}

// Story functions

export async function getAllStories(title, isPublished, includeScenes) {
    const where = { title: title, isPublished: isPublished };
    const include = { scenes: includeScenes }
    const res = await prisma.story.findMany({ where, include });
    return res;
}


export async function getStoryById(storyId, includeScenes) {
    checkUndefined({ "storyId": storyId });
    const res = await prisma.story.findUnique({ where: { id: storyId }, include: { scenes: includeScenes } });
    return res;
}

export async function createStory(title, description, scenes, startScene) {
    // startScene - id, scene - array of scene ids
    checkUndefined({ "title": title, "scenes": scenes });
    const scenes_arr = scenes.map((el) => { return { id: el } })
    const startScene_id = (startScene !== undefined) ? { connect: { id: startScene } } : undefined;

    const data = { title: title, description: description, scenes: { connect: scenes_arr }, startScene: startScene_id };
    const res = await prisma.story.create({ data });
    return res;
}

export async function editStory(storyId, title, description, scenes, startScene) {
    // startScene - id, scene - array of scene ids
    checkUndefined({ "storyId": storyId });
    // first erase connected scenes
    const scenes_disconnect = (scenes !== undefined) ? { set: [] } : undefined
    const startScene_disconnect = (startScene !== undefined) ? { disconnect: true } : undefined

    let data = { title: title, description: description, scenes: scenes_disconnect, startScene: startScene_disconnect };
    await prisma.story.update({
        where: { id: storyId },
        data
    });

    // then connect new ones
    const scenes_arr = (scenes_disconnect !== undefined) ? scenes.map((el) => { return { id: el } }) : undefined
    const startScene_id = (startScene !== undefined) ? { connect: { id: startScene } } : undefined;
    data = { scenes: { connect: scenes_arr }, startScene: startScene_id };
    await prisma.story.update({
        where: { id: storyId },
        data
    });
}


export async function publishStory(storyId) {
    // TODO. do a search on scenes to see if there are non-connected ones and then change publish to true
}

export async function deleteStory(storyId) {
    checkUndefined({ "storyId": storyId });
    prisma.story.delete({ where: { id: storyId } });
}

// Scene functions

export async function getAllScenes(storyId, includeChoices, includeIncomingChoices) {
    checkUndefined({ "storyId": storyId });
    const include_depth = (includeChoices === undefined && includeIncomingChoices === undefined) ? true : { include: { choices: includeChoices, incomingChoices: includeIncomingChoices } }
    const include = { scenes: include_depth }

    const res = await prisma.story.findUnique({
        where: { id: storyId },
        include: include
    });
    return res.scenes;
}

export async function getSceneById(sceneId, includeChoices, includeIncomingChoices) {
    checkUndefined({ "sceneId": sceneId });
    const res = await prisma.scene.findUnique({ where: { id: sceneId }, include: { choices: includeChoices, incomingChoices: includeIncomingChoices } });
    return res;
}

export async function createScene(text) {
    checkUndefined({ "text": text });
    const data = { text: text };
    const res = await prisma.scene.create({ data });
    return res;
}

export async function editScene(sceneId, text) {
    checkUndefined({ "sceneId": sceneId });

    await prisma.scene.update({
        where: { id: sceneId },
        data: { text: text }
    });
}

export async function deleteScene(sceneId) {
    checkUndefined({ "sceneId": sceneId });
    prisma.scene.delete({ where: { id: sceneId } });
}

//testing

// console.log(await getAllStories("supertest", undefined, true))
// console.log(await getStoryById(0, true));
// await createStory("auto2", undefined, [0]).then(console.log("success"))
// await editStory(0, undefined, "new desc!", [0, 1], 1).then(console.log("success"))
await editScene(3, "deleteme")