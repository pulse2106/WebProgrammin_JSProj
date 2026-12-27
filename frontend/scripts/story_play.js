import { API_BASE } from "./config.js";
import { showToast } from "./toast.js";

// functions

function textAnimationStart(el, text) {
    el.textContent = "";
    let i = 0;
    intervalId = setInterval(() => {
        if (i < text.length) {
            el.textContent += text.charAt(i);
            i++;
        } else {
            clearInterval(intervalId);
        }
    }, 30);
}

function textAnimationStop(el, text) {
    if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
        el.textContent = text;
    }
}

function createChoiceCard(text) {
    const choiceButton = document.createElement("button");
    choiceButton.className = "ui-choice";
    choiceButton.type = "button";
    choiceButton.textContent = text;
    return choiceButton;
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

function renderScene(sceneId) {
    const curScene = scenes.find((scene) => scene.id === sceneId);
    if (!curScene) {
        const msg = "Could not find the current scene. Try restarting or publishing the story first.";
        textContainer.textContent = "";
        choiceContainer.innerHTML = "";
        showToast(msg, "error");
        return;
    }

    while (choiceContainer.firstChild) {
        choiceContainer.removeChild(choiceContainer.firstChild);
    }
    curScene.choices.forEach((choice) => {
        const choiceCard = createChoiceCard(choice.text);
        choiceCard.addEventListener("click", async () => {
            textAnimationStop(textContainer, sceneText);
            try {
                const playthrough = await requestJson(`${API_BASE}/playthroughs/${playthroughId}/choices`, {
                    method: "POST",
                    body: JSON.stringify({ choiceId: choice.id }),
                });
                renderScene(playthrough.sceneId);
            } catch (err) {
                console.error(err);
                showToast(err.message, "error");
            }
        });
        choiceContainer.appendChild(choiceCard);
    });

    sceneViewer.style.backgroundImage = "none";
    if (curScene.image) {
        sceneViewer.style.backgroundImage = `url(${curScene.image})`;
    }

    sceneText = curScene.text;
    textAnimationStart(textContainer, sceneText);
}

// app

const storyTitleHeader = document.getElementById("story-title-header");
const sceneViewer = document.getElementById("scene-viewer");
const textContainer = document.getElementById("text-container");
const choiceContainer = document.getElementById("choice-container");
const restartButton = document.getElementById("restart-button");

let intervalId = null;

const url = window.location;
let params = new URLSearchParams(url.search);
let storyId = params.get("storyId");
if (storyId == null) {
    window.location.href = `../template/menu.html`;
}

let story = null;
let scenes = null;
let sceneText = null;
let playthroughId = null;

const storyPromise = requestJson(`${API_BASE}/stories/${storyId}`);
const scenesPromise = requestJson(`${API_BASE}/stories?storyId=${storyId}&includeChoices=true`);

Promise.all([storyPromise, scenesPromise])
    .then(async (values) => {
        story = values[0];
        scenes = values[1];
        storyTitleHeader.textContent = story.title;
        storyTitleHeader.classList.remove("skeleton");
        storyTitleHeader.style.width = "";
        textContainer.classList.remove("skeleton");
        document.title = `Interactive fiction: ${story.title}`;

        if (!story.isPublished) {
            throw new Error("Unpublished story cannot be played");
        }

        let playthrough = await requestJson(`${API_BASE}/playthroughs/${storyId}`);
        if (playthrough === null) {
            playthrough = await requestJson(`${API_BASE}/playthroughs/${storyId}/${story.startSceneId}`, {
                method: "PUT",
            });
        }

        playthroughId = playthrough.id;
        renderScene(playthrough.sceneId);

        restartButton.addEventListener("click", async () => {
            textAnimationStop(textContainer, sceneText);
            try {
                const updated = await requestJson(`${API_BASE}/playthroughs/${storyId}/${story.startSceneId}`, {
                    method: "PUT",
                });
                playthroughId = updated.id;
                renderScene(updated.sceneId);
                showToast("Story restarted.", "info", 2000);
            } catch (err) {
                console.error(err);
                showToast(err.message, "error");
            }
        });
    })
    .catch((err) => {
        console.error(err);
        storyTitleHeader.classList.remove("skeleton");
        storyTitleHeader.style.width = "";
        textContainer.classList.remove("skeleton");
        textContainer.textContent = "";
        choiceContainer.innerHTML = "";
        showToast(err.message, "error", 6000);
    });

textContainer.addEventListener("click", () => {
    if (textContainer.textContent !== sceneText && sceneText !== null) {
        textAnimationStop(textContainer, sceneText);
    }
});