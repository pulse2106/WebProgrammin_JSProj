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

function checkUndefined(arr) {
    if (arr.includes(undefined)) {
        throw new Error("Missing required parameters")
    }
}

export async function getAllStories(title, isPublished, includeScenes = false) {
    const where = { title: title, isPublished: isPublished };
    const include = { scenes: includeScenes }
    const res = await prisma.story.findMany({ where, include });
    return res;
}


export async function getStoryById(storyId, includeScenes = false) {
    checkUndefined([storyId]);
    const res = await prisma.story.findUnique({ where: { id: storyId }, include: { scenes: includeScenes } });
    return res;
}

export async function createStory(title, description, scenes, startScene) {
    // startScene - id, scene - array of ids
    checkUndefined([title, scenes]);
    const scenes_arr = scenes.map((el) => { return { id: el } }) ?? undefined
    const startScene_id = (startScene !== undefined) ? { connect: { id: startScene } } : undefined;

    const data = { title: title, description: description, scenes: { connect: scenes_arr }, startScene: startScene_id };
    const res = await prisma.story.create({ data });
    return res;
}

export async function editStory(storyId, title, description, scenes, startScene) {
    checkUndefined([storyId]);
    // first erase connected scenes
    const scenes_disconnect = (scenes !== undefined) ? { set: [] } : undefined
    const startScene_disconnect = (startScene !== undefined) ? { disconnect: [{ id: startScene }] } : undefined

    let data = { title: title, description: description, scenes: scenes_disconnect, startScene: startScene_disconnect };
    await prisma.story.update({
        where: { id: storyId },
        data
    });

    // then connect new ones
    const scenes_arr = (scenes_disconnect !== undefined) ? scenes.map((el) => { return { id: el } }) : undefined
    const startScene_id = (startScene !== undefined) ? { connect: { id: startScene } } : undefined;
    data = { scenes: scenes_arr, startScene: startScene_id };
    await prisma.story.update({
        where: { id: storyId },
        data
    });
}


export async function publishStory(storyId) {
    // TODO. do a search on scenes to see if there are non-connected ones and then change publish to true
}

export async function deleteStory(storyId) {
    checkUndefined([storyId]);
    prisma.story.delete({ where: { id: storyId } });
}

//testing

// console.log(await getAllStories("supertest", undefined, true))
// console.log(await getStoryById(0));
// await createStory("auto2", undefined, [0]).then(console.log("success"))
// await editStory(0, undefined, "new desc!", undefined, undefined).then(console.log("success"))