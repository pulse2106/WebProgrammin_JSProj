import { prisma } from "./db_client.js";

/*
Assumptions

Stories, scenes and choices are first edited in the browser. The DB is not modified dynamically, but only when we save our work.
To prevent unnecesarily complex algorithm, after modifying an existing story we break all existing relations and then create the new ones.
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
export async function getAllStories(title, isPublished, includeScenes, skip = 0, take = 10) {
    const where = { title: title, isPublished: isPublished };
    const include = { scenes: includeScenes }
    const res = await prisma.story.findMany({ where, include, skip: skip, take: take });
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

    const res = await prisma.story.update({
        where: { id: storyId },
        data
    });
    return res;
}


export async function publishStory(storyId) {
    checkUndefined({ "storyId": storyId });
    const story = await prisma.story.findUnique({ where: { id: storyId }, include: { scenes: true } });
    if (!story) {
        throw new Error(`Story with id ${storyId} not found`);
    }
    const scenes = story.scenes;
    const sceneIds = scenes.map((el) => el.id);
    const startSceneId = story.startSceneId;

    if (typeof startSceneId === "undefined") {
        throw new Error("Cannot publish a story without a start scene set");
    }

    let visitedScenes = [];
    let queue = [startSceneId];

    while (queue.length != 0) {
        let sceneId = queue.pop();
        if (!visitedScenes.includes(sceneId)) {
            let scene = await prisma.scene.findUnique({ where: { id: sceneId }, include: { choices: true } });
            const sceneChoices = scene.choices;
            const nextSceneIds = sceneChoices.map((el) => el.nextSceneId);

            queue.unshift(...nextSceneIds);
            visitedScenes.push(sceneId);
        }
    }

    let unreachableScenes = sceneIds.filter((scene) => !visitedScenes.includes(scene));

    if (unreachableScenes.length != 0) {
        throw new Error(`The following scenes are unreachable: ${unreachableScenes}`);
    }

    const res = await prisma.story.update({
        where: { id: storyId },
        data: { isPublished: true }
    });

    return res;
}

export async function unpublishStory(storyId) { //unpublish each time the story is edited
    checkUndefined({ "storyId": storyId });
    const res = await prisma.story.update({
        where: { id: storyId },
        data: { isPublished: false }
    });
    return res;
}

export async function deleteStory(storyId) {
    checkUndefined({ "storyId": storyId });
    const res = prisma.story.delete({ where: { id: storyId } });
    return res;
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

export async function createScene(text, image) {
    checkUndefined({ "text": text });
    const data = { text: text, image: image };
    const res = await prisma.scene.create({ data });
    return res;
}

export async function editScene(sceneId, text, image) {
    checkUndefined({ "sceneId": sceneId });

    const res = await prisma.scene.update({
        where: { id: sceneId },
        data: { text: text, image }
    });
    return res;
}

export async function deleteScene(sceneId) {
    checkUndefined({ "sceneId": sceneId });
    const res = await prisma.scene.delete({ where: { id: sceneId } });
    return res;
}


// Choice functions
export async function getAllChoices(sceneId) {
    checkUndefined({ "sceneId": sceneId });

    const res = await prisma.scene.findUnique({
        where: { id: sceneId },
        include: { choices: true, incomingChoices: true }
    });

    if (res) {
        const choices = res.choices;
        const incomingChoices = res.incomingChoices;
        return { choices, incomingChoices }
    }
    return undefined;
}

export async function createChoice(text, fromScene, toScene) {
    checkUndefined({ "text": text, "fromScene": fromScene, "toScene": toScene });

    const data = { text: text, scene: { connect: { id: fromScene } }, nextScene: { connect: { id: toScene } } };
    const res = await prisma.choice.create({ data });
    return res;
}

export async function editChoice(choiceId, text, fromScene, toScene) {
    checkUndefined({ "choiceId": choiceId });

    const res = await prisma.choice.update({
        where: { id: choiceId },
        data: { text: text, scene: { connect: { id: fromScene } }, nextScene: { connect: { id: toScene } } }
    });
    return res;
}

export async function deleteChoice(choiceId) {
    checkUndefined({ "choiceId": choiceId });
    const res = await prisma.choice.delete({ where: { id: choiceId } });
    return res;
}


// Playthrough functions
export async function getAllPlaythroughs(includeStory, includeScene) {
    const res = await prisma.playthrough.findMany({
        include: { story: includeStory, scene: includeScene }
    })
    return res;
}

export async function getPlaythroughByStory(storyId, includeStory, includeScene) {
    checkUndefined({ "storyId": storyId });
    const res = await prisma.playthrough.findFirst({ // there shouldn't be more than 1 playthrough per story
        where: { storyId: storyId }
    })
    return res;
}

export async function setPlaythrough(storyId, sceneId) {
    checkUndefined({ "storyId": storyId, "sceneId": sceneId });
    const story = await prisma.story.findUnique({
        where: { id: storyId },
        include: { playthroughs: true }
    })

    if (story.playthroughs.length === 1) {
        const playthroughId = story.playthroughs[0].id;
        const data = { scene: { connect: { id: sceneId } } }
        const res = await prisma.playthrough.update({
            where: { id: playthroughId },
            data
        })
        return res;
    }

    const data = { story: { connect: { id: storyId } }, scene: { connect: { id: sceneId } } };
    const res = await prisma.playthrough.create({ data });
    return res;
}


//testing

// console.log(await getAllStories("supertest", undefined, true))
// console.log(await getStoryById(0, true));
// await createStory("auto2", undefined, [0]).then(console.log("success"))
// await editStory(0, undefined, "new desc!", [0, 1], 1).then(console.log("success"))
// await editScene(3, "deleteme")
// console.log(await setPlaythrough(1, 1))
// await createScene("image_test", "pic")
// console.log(await publishStory(7))