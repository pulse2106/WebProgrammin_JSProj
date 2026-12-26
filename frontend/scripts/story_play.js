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

function renderScene(sceneId) {
    const curScene = scenes.find((scene) => scene.id === sceneId);

    while (choiceContainer.firstChild) {
        choiceContainer.removeChild(choiceContainer.firstChild);
    }
    curScene.choices.forEach((choice) => {
        const choiceCard = createChoiceCard(choice.text);
        choiceCard.addEventListener("click", () => {
            textAnimationStop(textContainer, sceneText);
            fetch(`http://localhost:${PORT}/playthroughs/${playthroughId}/choices`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ choiceId: choice.id })
            })
                .then((response) => response.json())
                .then((playthrough) => renderScene(playthrough.sceneId));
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

const PORT = 3000;
const url = window.location;
let params = new URLSearchParams(url.search);
let storyId = params.get('storyId');
if (storyId == null) {
    window.location.href = `../template/menu.html`;
}

let story = null;
let scenes = null;
let sceneText = null;
let startSceneId = null;
let playthroughId = null;

const storyPromise = fetch(`http://localhost:${PORT}/stories/${storyId}`)
    .then((response) => response.json());

const scenesPromise = fetch(`http://localhost:${PORT}/stories?storyId=${storyId}&includeChoices=true`)
    .then((response) => response.json());


Promise.all([storyPromise, scenesPromise]).then((values) => {
    story = values[0];
    scenes = values[1];
    storyTitleHeader.textContent = story.title;
    storyTitleHeader.classList.remove("skeleton");
    storyTitleHeader.style.width = "";
    textContainer.classList.remove("skeleton");
    window.title = `Interactive fiction: ${story.title}`;

    fetch(`http://localhost:${PORT}/playthroughs/${storyId}`)
        .then((response) => response.json())
        .then((playthrough) => {
            if (playthrough === null) {
                return fetch(`http://localhost:${PORT}/playthroughs/${storyId}/${story.startSceneId}`, { method: "PUT" })
                    .then((response) => response.json());
            }
            return playthrough;
        })
        .then((playthrough) => {
            playthroughId = playthrough.id;
            renderScene(playthrough.sceneId);
        })
        .then(() => {
            restartButton.addEventListener("click", () => {
                textAnimationStop(textContainer, sceneText);
                return fetch(`http://localhost:${PORT}/playthroughs/${storyId}/${story.startSceneId}`, { method: "PUT" })
                    .then((response) => response.json())
                    .then((playthrough) => {
                        renderScene(playthrough.sceneId);
                    });
            });
        });
});

textContainer.addEventListener("click", () => {
    if (textContainer.textContent !== sceneText && sceneText !== null) {
        textAnimationStop(textContainer, sceneText);
    }
});