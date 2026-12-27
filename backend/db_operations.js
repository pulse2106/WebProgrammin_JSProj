import { prisma } from "./db_client.js";
import { HttpError } from "./errors.js"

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

        throw new HttpError(400, error_msg);
    }
}


// Story functions
export async function getAllStories(title, isPublished, includeScenes, skip = 0, take = 6) {
    const where = { title: title, isPublished: isPublished };
    const include = { scenes: includeScenes };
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
    const scenes_arr = scenes.map((el) => { return { id: el }; });
    const startScene_id = (startScene !== undefined) ? { connect: { id: startScene } } : undefined;
    if (startScene !== undefined && scenes !== undefined && !scenes.includes(startScene)) {
        throw new HttpError(400, "startScene must be included in the story's scenes");
    }

    const data = { title: title, description: description, scenes: { connect: scenes_arr }, startScene: startScene_id };
    const res = await prisma.story.create({ data });
    return res;
}

export async function editStory(storyId, title, description, scenes, startScene) {
    // startScene - id, scene - array of scene ids
    checkUndefined({ "storyId": storyId });

    // first erase connected scenes
    const scenes_disconnect = (scenes !== undefined) ? { set: [] } : undefined;
    const startScene_disconnect = (startScene !== undefined) ? { disconnect: true } : undefined;

    if (startScene !== undefined && scenes !== undefined && !scenes.includes(startScene)) {
        throw new HttpError(400, "startScene must be included in the story's scenes");
    }

    let data = { title: title, description: description, isPublished: false, scenes: scenes_disconnect, startScene: startScene_disconnect };
    await prisma.story.update({
        where: { id: storyId },
        data
    });

    // then connect new ones
    const scenes_arr = (scenes_disconnect !== undefined) ? scenes.map((el) => { return { id: el }; }) : undefined;
    const startScene_id = (startScene !== undefined) ? { connect: { id: startScene } } : undefined;
    data = { scenes: { connect: scenes_arr }, startScene: startScene_id };

    const res = await prisma.story.update({
        where: { id: storyId },
        data
    });
    return res;
}


// Rule 3 - a story cannot be published broken
export async function publishStory(storyId) {
    checkUndefined({ "storyId": storyId });
    const story = await prisma.story.findUnique({
        where: { id: storyId },
        include: {
            scenes: {
                include: { choices: true }
            }
        }
    });

    if (!story) {
        throw new HttpError(404, `Story with id ${storyId} not found`);
    }

    const scenes = story.scenes;
    const startSceneId = story.startSceneId;

    if (!startSceneId) {
        throw new HttpError(400, "this story cannot be published", {
            missingStartScene: true
        });
    }

    const sceneMap = new Map(scenes.map((el) => [el.id, el]));
    if (!sceneMap.has(startSceneId)) {
        throw new HttpError(400, "this story cannot be published", {
            invalidStartScene: startSceneId
        });
    }

    // BFS walk from startSceneId
    const visitedScenes = new Set([startSceneId]);
    const queue = [startSceneId];

    while (queue.length !== 0) {
        const currentId = queue.shift();
        const currentScene = sceneMap.get(currentId);
        if (!currentScene) continue;

        for (const choice of currentScene.choices) {
            if (choice.nextSceneId && !visitedScenes.has(choice.nextSceneId)) {
                visitedScenes.add(choice.nextSceneId);
                queue.push(choice.nextSceneId);
            }
        }
    }

    const unreachable = scenes
        .filter((scene) => !visitedScenes.has(scene.id))
        .map((scene) => ({ id: scene.id, title: scene.text }));

    const reachableEndings = scenes.filter(
        (scene) => visitedScenes.has(scene.id) && scene.choices.length === 0
    );

    if (unreachable.length !== 0 || reachableEndings.length === 0) {
        const details = {};
        if (unreachable.length !== 0) details.unreachable = unreachable;
        if (reachableEndings.length === 0) details.noEnding = true;

        throw new HttpError(400, "this story cannot be published", details);
    }

    const res = await prisma.story.update({
        where: { id: storyId },
        data: { isPublished: true }
    });

    return res;
}

export async function unpublishStory(storyId) { // unpublish each time the story is edited
    checkUndefined({ "storyId": storyId });
    const res = await prisma.story.update({
        where: { id: storyId },
        data: { isPublished: false }
    });
    return res;
}

export async function deleteStory(storyId) {
    checkUndefined({ "storyId": storyId });

    return await prisma.$transaction(async (tx) => {
        await tx.playthrough.deleteMany({
            where: { storyId: storyId }
        });

        await tx.story.update({
            where: { id: storyId },
            data: { startScene: { disconnect: true } }
        });

        await tx.choice.deleteMany({
            where: {
                OR: [
                    { scene: { storyId: storyId } },
                    { nextScene: { storyId: storyId } }
                ]
            }
        });

        await tx.scene.deleteMany({
            where: { storyId: storyId }
        });

        return await tx.story.delete({
            where: { id: storyId }
        });
    });
}


// Scene functions
export async function getAllScenes(storyId, includeChoices, includeIncomingChoices) {
    checkUndefined({ "storyId": storyId });
    const include_depth = (includeChoices === undefined && includeIncomingChoices === undefined)
        ? true
        : { include: { choices: includeChoices, incomingChoices: includeIncomingChoices } };
    const include = { scenes: include_depth };

    const res = await prisma.story.findUnique({
        where: { id: storyId },
        include: include
    });
    if (!res) {
        throw new HttpError(404, `Story with id ${storyId} not found`);
    }
    return res.scenes;
}

export async function getSceneById(sceneId, includeChoices, includeIncomingChoices) {
    checkUndefined({ "sceneId": sceneId });
    const res = await prisma.scene.findUnique({
        where: { id: sceneId },
        include: { choices: includeChoices, incomingChoices: includeIncomingChoices }
    });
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
        return { choices, incomingChoices };
    }
    return undefined;
}

// Rule 1 - a choice stays inside its story
async function validateSameStoryScenes(fromSceneId, toSceneId) {
    const [source, target] = await Promise.all([
        prisma.scene.findUnique({ where: { id: fromSceneId } }),
        prisma.scene.findUnique({ where: { id: toSceneId } })
    ]);

    if (!source || !target) {
        throw new HttpError(400, "Source or target scene does not exist");
    }

    if (!source.storyId || source.storyId !== target.storyId) {
        throw new HttpError(400, "A choice may only point to a scene belonging to the same story");
    }
}

export async function createChoice(text, fromScene, toScene) {
    checkUndefined({ "text": text, "fromScene": fromScene, "toScene": toScene });
    await validateSameStoryScenes(fromScene, toScene);

    const data = { text: text, scene: { connect: { id: fromScene } }, nextScene: { connect: { id: toScene } } };
    const res = await prisma.choice.create({ data });
    return res;
}

export async function editChoice(choiceId, text, fromScene, toScene) {
    checkUndefined({ "choiceId": choiceId });

    if (fromScene !== undefined || toScene !== undefined) {
        const existing = await prisma.choice.findUnique({ where: { id: choiceId } });
        if (!existing) {
            throw new HttpError(404, `Choice with id ${choiceId} not found`);
        }
        const effectiveFrom = fromScene ?? existing.sceneId;
        const effectiveTo = toScene ?? existing.nextSceneId;
        await validateSameStoryScenes(effectiveFrom, effectiveTo);
    }

    const res = await prisma.choice.update({
        where: { id: choiceId },
        data: {
            text: text,
            scene: fromScene !== undefined ? { connect: { id: fromScene } } : undefined,
            nextScene: toScene !== undefined ? { connect: { id: toScene } } : undefined
        }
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
    });
    return res;
}

export async function getPlaythroughByStory(storyId, includeStory, includeScene) {
    checkUndefined({ "storyId": storyId });
    const res = await prisma.playthrough.findFirst({ // there shouldn't be more than 1 playthrough per story
        where: { storyId: storyId },
        include: { story: includeStory, scene: includeScene }
    });
    return res;
}

export async function setPlaythrough(storyId, sceneId) {
    checkUndefined({ "storyId": storyId, "sceneId": sceneId });
    const story = await prisma.story.findUnique({
        where: { id: storyId },
        include: { playthroughs: true }
    });

    if (!story) {
        throw new HttpError(404, `Story with id ${storyId} not found`);
    }

    if (story.playthroughs.length === 1) {
        const playthroughId = story.playthroughs[0].id;
        const data = { scene: { connect: { id: sceneId } } };
        const res = await prisma.playthrough.update({
            where: { id: playthroughId },
            data
        });
        return res;
    }

    if (!story.isPublished) {
        throw new HttpError(403, "Unpublished story cannot be played");
    }

    const scene = await prisma.scene.findUnique({ where: { id: sceneId } });
    if (!scene || scene.storyId !== storyId) {
        throw new HttpError(400, "Scene does not belong to this story");
    }

    const data = { story: { connect: { id: storyId } }, scene: { connect: { id: sceneId } } };
    const res = await prisma.playthrough.create({ data });
    return res;
}

// Rule 2 - a move must be legal
export async function makeMove(playthroughId, choiceId) {
    checkUndefined({ "playthroughId": playthroughId, "choiceId": choiceId });

    const playthrough = await prisma.playthrough.findUnique({
        where: { id: playthroughId }
    });
    if (!playthrough) {
        throw new HttpError(404, `Playthrough with id ${playthroughId} not found`);
    }

    const choice = await prisma.choice.findUnique({
        where: { id: choiceId },
        include: { scene: true }
    });
    if (!choice) {
        throw new HttpError(404, `Choice with id ${choiceId} not found`);
    }

    if (choice.scene.storyId !== playthrough.storyId) {
        throw new HttpError(409, "Choice belongs to a different story");
    }

    if (choice.sceneId !== playthrough.sceneId) {
        throw new HttpError(409, "Choice does not leave the player's current scene");
    }

    const res = await prisma.playthrough.update({
        where: { id: playthroughId },
        data: { sceneId: choice.nextSceneId }
    });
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
// console.log(await deleteStory(8))