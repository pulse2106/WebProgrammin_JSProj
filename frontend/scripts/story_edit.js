function fillStoryFields(story) {
    storyTitleInput.value = story?.title ?? "";
    storyDescriptionInput.value = story?.description ?? "";
    storyStartSceneInput.value = story?.startSceneId ?? ""; // TODO: use a key instead of an actual ID
}


function createSceneCard(scene) {
    const sceneCard = document.createElement("div");
    sceneCard.className = "scene-card";

    const sceneCardFields = document.createElement("div");
    sceneCardFields.className = "scene-card-fields";
    sceneCard.appendChild(sceneCardFields);

    const sceneId = document.createElement("p");
    sceneId.className = "scene-id";
    sceneId.textContent = scene?.id ?? ""; // TODO: use a key instead of an actual ID
    sceneCardFields.appendChild(sceneId);

    const sceneText = document.createElement("textarea");
    sceneText.className = "scene-text";
    sceneText.rows = "3";
    sceneText.placeholder = "Scene text";
    sceneText.value = scene?.text ?? "";
    sceneCardFields.appendChild(sceneText);

    const sceneActions = document.createElement("div");
    sceneActions.className = "scene-actions";

    const newChoiceButton = document.createElement("button");
    newChoiceButton.id = "new-choice-button";
    newChoiceButton.className = "img-btn img-btn-icon";
    newChoiceButton.type = "button";
    const plusImg = document.createElement("img");
    plusImg.src = "../static/assets/plus.png";
    newChoiceButton.appendChild(plusImg);
    // TODO: add eventlistener
    sceneActions.appendChild(newChoiceButton);

    const deleteSceneButton = document.createElement("button");
    deleteSceneButton.id = "delete-scene-button";
    deleteSceneButton.className = "img-btn img-btn-icon";
    deleteSceneButton.type = "button";
    const trashImg = document.createElement("img");
    trashImg.src = "../static/assets/trash.png";
    deleteSceneButton.appendChild(trashImg);
    // TODO: add eventlistener
    sceneActions.appendChild(deleteSceneButton);

    sceneCardFields.appendChild(sceneActions);
    const choiceContainer = document.createElement("div");
    choiceContainer.className = "choice-container";
    sceneCard.appendChild(choiceContainer);

    for (const choice of scene?.choices ?? []) {
        choiceContainer.appendChild(createChoiceCard(choice));
    }

    return sceneCard;
}

function createChoiceCard(choice) {
    const choiceCard = document.createElement("div");
    choiceCard.className = "choice-card";

    const choiceTextInput = document.createElement("input");
    choiceTextInput.type = "text";
    choiceTextInput.placeholder = "Choice text";
    choiceTextInput.value = choice?.text ?? "";
    choiceCard.appendChild(choiceTextInput);

    const nextSceneInput = document.createElement("input");
    nextSceneInput.type = "number";
    nextSceneInput.min = 0;
    nextSceneInput.placeholder = "Next scene's ID";
    nextSceneInput.value = choice?.nextSceneId ?? ""; // TODO: use a key instead of an actual ID
    choiceCard.appendChild(nextSceneInput);

    const deleteChoiceButton = document.createElement("button");
    deleteChoiceButton.className = "img-btn img-btn-icon";
    deleteChoiceButton.type = "button";
    const trashImg = document.createElement("img");
    trashImg.src = "../static/assets/trash.png";
    deleteChoiceButton.appendChild(trashImg);
    // TODO: add eventlistener
    choiceCard.appendChild(deleteChoiceButton);

    return choiceCard;
}

function clearSceneContainer() {
    while (sceneContainer.firstChild) {
        sceneContainer.removeChild(sceneContainer.firstChild);
    }
}


const storyTitleInput = document.getElementById("title-input");
const storyDescriptionInput = document.getElementById("description-input");
const storyStartSceneInput = document.getElementById("start-scene-input");
const sceneContainer = document.getElementById("scene-container");
const saveStoryButton = document.getElementById("save-story");
const checkStoryButton = document.getElementById("check-story");

/* Which IDs to use for choice next scene ID field?
Problem: choice needs next scene ID. But when we create a choice, we might 
still haven't created the scenes.

Solution: You can assign client side keys to scenes and use them.
Keep an object mapping these keys to actual IDs.
When rendering a page, put keys instead of IDs.
When writing to the database, create scenes first and remember their IDs.
Then use them to create choices.
*/