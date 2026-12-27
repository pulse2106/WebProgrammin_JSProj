import { API_BASE } from "./config.js";
import { showToast } from "./toast.js";

const params = new URLSearchParams(window.location.search);
const initialStoryId = params.get("storyId") ? Number(params.get("storyId")) : null;

const storyTitleInput = document.getElementById("title-input");
const storyDescriptionInput = document.getElementById("description-input");
const storyStartSceneInput = document.getElementById("start-scene-input");
const sceneContainer = document.getElementById("scene-container");
const newSceneButton = document.getElementById("new-scene");
const saveStoryButton = document.getElementById("save-story");
const checkStoryButton = document.getElementById("check-story");

// Single source of truth for the editor
let nextSceneKey = 1;
let isSaving = false;

const state = {
    storyId: initialStoryId,
    title: "",
    description: "",
    startSceneKey: null,
    scenes: [],
    deletedSceneIds: [],
    deletedChoiceIds: [],
};

// --- Helpers ---

function clearSceneContainer() {
    while (sceneContainer.firstChild) {
        sceneContainer.removeChild(sceneContainer.firstChild);
    }
}

function fillStoryFields() {
    storyTitleInput.value = state.title ?? "";
    storyDescriptionInput.value = state.description ?? "";
    storyStartSceneInput.value = state.startSceneKey ?? "";
}

function createChoiceCard(scene, choice) {
    const choiceCard = document.createElement("div");
    choiceCard.className = "choice-card";

    const choiceTextInput = document.createElement("input");
    choiceTextInput.type = "text";
    choiceTextInput.placeholder = "Choice text";
    choiceTextInput.value = choice.text ?? "";
    choiceTextInput.addEventListener("input", (e) => {
        choice.text = e.target.value;
    });
    choiceCard.appendChild(choiceTextInput);

    const nextSceneInput = document.createElement("input");
    nextSceneInput.type = "number";
    nextSceneInput.min = 1;
    nextSceneInput.placeholder = "Next scene key";
    nextSceneInput.value = choice.nextSceneKey ?? "";
    nextSceneInput.addEventListener("input", (e) => {
        choice.nextSceneKey = e.target.value === "" ? null : Number(e.target.value);
    });
    choiceCard.appendChild(nextSceneInput);

    const deleteChoiceButton = document.createElement("button");
    deleteChoiceButton.className = "img-btn img-btn-icon";
    deleteChoiceButton.type = "button";
    const trashImg = document.createElement("img");
    trashImg.src = "../static/assets/trash.png";
    deleteChoiceButton.appendChild(trashImg);
    deleteChoiceButton.addEventListener("click", () => {
        if (choice.id !== null) {
            state.deletedChoiceIds.push(choice.id);
        }
        scene.choices = scene.choices.filter((c) => c !== choice);
        renderScenes();
    });
    choiceCard.appendChild(deleteChoiceButton);

    return choiceCard;
}

function createSceneCard(scene) {
    const sceneCard = document.createElement("div");
    sceneCard.className = "scene-card";

    const sceneCardFields = document.createElement("div");
    sceneCardFields.className = "scene-card-fields";
    sceneCard.appendChild(sceneCardFields);

    const sceneId = document.createElement("p");
    sceneId.className = "scene-id";
    sceneId.textContent = scene.key;
    sceneCardFields.appendChild(sceneId);

    const sceneText = document.createElement("textarea");
    sceneText.className = "scene-text";
    sceneText.rows = 3;
    sceneText.placeholder = "Scene text";
    sceneText.value = scene.text ?? "";
    sceneText.addEventListener("input", (e) => {
        scene.text = e.target.value;
    });
    sceneCardFields.appendChild(sceneText);

    const sceneActions = document.createElement("div");
    sceneActions.className = "scene-actions";

    const newChoiceButton = document.createElement("button");
    newChoiceButton.className = "img-btn img-btn-icon";
    newChoiceButton.type = "button";
    const plusImg = document.createElement("img");
    plusImg.src = "../static/assets/plus.png";
    newChoiceButton.appendChild(plusImg);
    newChoiceButton.addEventListener("click", () => {
        scene.choices.push({ id: null, text: "", nextSceneKey: null });
        renderScenes();
    });
    sceneActions.appendChild(newChoiceButton);

    const deleteSceneButton = document.createElement("button");
    deleteSceneButton.className = "img-btn img-btn-icon";
    deleteSceneButton.type = "button";
    const trashImg = document.createElement("img");
    trashImg.src = "../static/assets/trash.png";
    deleteSceneButton.appendChild(trashImg);
    deleteSceneButton.addEventListener("click", () => {
        if (scene.id !== null) {
            state.deletedSceneIds.push(scene.id);
        }
        scene.choices.forEach((c) => {
            if (c.id !== null) state.deletedChoiceIds.push(c.id);
        });
        state.scenes = state.scenes.filter((s) => s !== scene);
        if (state.startSceneKey === scene.key) {
            state.startSceneKey = null;
            storyStartSceneInput.value = "";
        }
        renderScenes();
    });
    sceneActions.appendChild(deleteSceneButton);

    sceneCardFields.appendChild(sceneActions);

    const choiceContainer = document.createElement("div");
    choiceContainer.className = "choice-container";
    for (const choice of scene.choices) {
        choiceContainer.appendChild(createChoiceCard(scene, choice));
    }
    sceneCard.appendChild(choiceContainer);

    return sceneCard;
}

function renderScenes() {
    clearSceneContainer();
    for (const scene of state.scenes) {
        sceneContainer.appendChild(createSceneCard(scene));
    }
}

async function requestJson(url, options = {}) {
    const res = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const err = new Error(data.error || `Request failed (${res.status})`);
        err.status = res.status;
        err.details = data.details;
        throw err;
    }
    return data;
}

// --- Load existing story (or start blank) ---

async function loadStory() {
    if (state.storyId === null) {
        const firstKey = nextSceneKey++;
        state.startSceneKey = firstKey;
        state.scenes = [{ key: firstKey, id: null, text: "", image: null, choices: [] }];
        fillStoryFields();
        renderScenes();
        return;
    }

    try {
        const [story, dbScenes] = await Promise.all([
            requestJson(`${API_BASE}/stories/${state.storyId}`),
            requestJson(`${API_BASE}/stories?storyId=${state.storyId}&includeChoices=true`),
        ]);

        const idToKey = new Map();
        state.scenes = dbScenes.map((s) => {
            const key = nextSceneKey++;
            idToKey.set(s.id, key);
            return {
                key,
                id: s.id,
                text: s.text ?? "",
                image: s.image ?? null,
                choices: [],
            };
        });

        dbScenes.forEach((s, idx) => {
            state.scenes[idx].choices = (s.choices ?? []).map((c) => ({
                id: c.id,
                text: c.text ?? "",
                nextSceneKey: idToKey.get(c.nextSceneId) ?? null,
            }));
        });

        state.title = story.title ?? "";
        state.description = story.description ?? "";
        state.startSceneKey = story.startSceneId ? (idToKey.get(story.startSceneId) ?? null) : null;

        fillStoryFields();
        renderScenes();
    } catch (err) {
        console.error(err);
        showToast(`Failed to load story: ${err.message}`, "error");
    }
}

// --- Save in 4 ordered phases ---

async function saveStory() {
    if (isSaving) return false;
    isSaving = true;
    saveStoryButton.disabled = true;

    try {
        if (!state.title.trim()) {
            throw new Error("Story title is required.");
        }

        const keyToScene = new Map(state.scenes.map((s) => [s.key, s]));
        if (state.startSceneKey !== null && !keyToScene.has(state.startSceneKey)) {
            throw new Error(`Start scene key ${state.startSceneKey} does not exist.`);
        }

        for (const scene of state.scenes) {
            for (const choice of scene.choices) {
                if (!choice.text.trim()) {
                    throw new Error(`A choice in scene ${scene.key} is missing text.`);
                }
                if (!keyToScene.has(choice.nextSceneKey)) {
                    throw new Error(`Choice "${choice.text}" in scene ${scene.key} points to invalid scene key ${choice.nextSceneKey}.`);
                }
            }
        }

        // Phase 1: Create / update scenes
        const keyToId = new Map();
        for (const scene of state.scenes) {
            if (scene.id === null) {
                const created = await requestJson(`${API_BASE}/scenes`, {
                    method: "POST",
                    body: JSON.stringify({ text: scene.text, image: scene.image }),
                });
                scene.id = created.id;
            } else {
                await requestJson(`${API_BASE}/scenes/${scene.id}`, {
                    method: "PUT",
                    body: JSON.stringify({ text: scene.text, image: scene.image }),
                });
            }
            keyToId.set(scene.key, scene.id);
        }

        // Phase 2: Create / update story with all scene IDs + startScene
        const sceneIds = state.scenes.map((s) => s.id);
        const startSceneId = state.startSceneKey !== null ? keyToId.get(state.startSceneKey) : undefined;

        if (state.storyId === null) {
            const createdStory = await requestJson(`${API_BASE}/stories`, {
                method: "POST",
                body: JSON.stringify({
                    title: state.title,
                    description: state.description,
                    scenes: sceneIds,
                    startScene: startSceneId,
                }),
            });
            state.storyId = createdStory.id;
            window.history.replaceState(null, "", `?storyId=${state.storyId}`);
        } else {
            await requestJson(`${API_BASE}/stories/${state.storyId}`, {
                method: "PUT",
                body: JSON.stringify({
                    title: state.title,
                    description: state.description,
                    scenes: sceneIds,
                    startScene: startSceneId,
                }),
            });
        }

        // Phase 3: Delete removed choices, then create / update current choices
        for (const choiceId of state.deletedChoiceIds) {
            await requestJson(`${API_BASE}/choices/${choiceId}`, {
                method: "DELETE",
            });
        }
        state.deletedChoiceIds = [];

        for (const scene of state.scenes) {
            for (const choice of scene.choices) {
                const payload = {
                    text: choice.text,
                    fromScene: scene.id,
                    toScene: keyToId.get(choice.nextSceneKey),
                };
                if (choice.id === null) {
                    const createdChoice = await requestJson(`${API_BASE}/choices`, {
                        method: "POST",
                        body: JSON.stringify(payload),
                    });
                    choice.id = createdChoice.id;
                } else {
                    await requestJson(`${API_BASE}/choices/${choice.id}`, {
                        method: "PUT",
                        body: JSON.stringify(payload),
                    });
                }
            }
        }

        // Phase 4: Delete removed scenes (now detached from story)
        for (const sceneId of state.deletedSceneIds) {
            await requestJson(`${API_BASE}/scenes/${sceneId}`, {
                method: "DELETE",
            });
        }
        state.deletedSceneIds = [];

        showToast("Story saved!", "success");
        return true;
    } catch (err) {
        console.error(err);
        showToast(`Save failed: ${err.message}`, "error");
        return false;
    } finally {
        isSaving = false;
        saveStoryButton.disabled = false;
    }
}

// --- Check / Publish (Rule 3) ---

async function checkAndPublishStory() {
    const saved = await saveStory();
    if (!saved) return;

    try {
        await requestJson(`${API_BASE}/stories/${state.storyId}/publish`, {
            method: "POST",
        });
        showToast("Story is valid and published!", "success");
    } catch (err) {
        console.error(err);
        let msg = err.message;
        if (err.details?.unreachable?.length) {
            const list = err.details.unreachable.map((s) => `- Scene ${s.id}: ${s.title}`).join("\n");
            msg += `\n\nUnreachable scenes:\n${list}`;
        }
        if (err.details?.noEnding) {
            msg += "\n\nThe story has no reachable ending (a scene with no choices).";
        }
        if (err.details?.missingStartScene) {
            msg += "\n\nMissing start scene.";
        }
        showToast(msg, "error", 7000);
    }
}

// --- Wire up inputs & buttons ---

storyTitleInput.addEventListener("input", (e) => {
    state.title = e.target.value;
});

storyDescriptionInput.addEventListener("input", (e) => {
    state.description = e.target.value;
});

storyStartSceneInput.addEventListener("input", (e) => {
    state.startSceneKey = e.target.value === "" ? null : Number(e.target.value);
});

newSceneButton.addEventListener("click", () => {
    state.scenes.push({
        key: nextSceneKey++,
        id: null,
        text: "",
        image: null,
        choices: [],
    });
    renderScenes();
});

saveStoryButton.addEventListener("click", saveStory);
checkStoryButton.addEventListener("click", checkAndPublishStory);

// Init
loadStory();