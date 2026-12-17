//TODO: in-flight animation, error messages (particularily when server is unreachable)

// functions

function createStoryCard(story) {
    const divStoryCard = document.createElement("div");
    divStoryCard.className = "story-card";
    divStoryCard.dataset.id = story.id;

    // about section
    const divStoryAbout = document.createElement("div");
    divStoryAbout.className = "story-about";

    const pStoryTitle = document.createElement("p");
    pStoryTitle.className = "story-title";
    pStoryTitle.textContent = story.title;
    divStoryAbout.appendChild(pStoryTitle);

    const pStoryDescription = document.createElement("p");
    pStoryDescription.className = "story-description";
    pStoryDescription.textContent = story.description ?? "";
    divStoryAbout.appendChild(pStoryDescription);

    divStoryCard.appendChild(divStoryAbout);

    // buttons
    const divStoryActions = document.createElement("div");
    divStoryActions.className = "story-actions";

    const playButton = document.createElement("button");
    playButton.className = "img-btn";
    playButton.type = "button";
    playButton.textContent = "Play";
    const playImg = document.createElement("img");
    playImg.src = "../static/assets/play.png"; // idk if the relative path will work
    playButton.appendChild(playImg);
    divStoryActions.appendChild(playButton);

    const editButton = document.createElement("button");
    editButton.className = "img-btn";
    editButton.type = "button";
    editButton.textContent = "Edit";
    const editImg = document.createElement("img");
    editImg.src = "../static/assets/pencil.png";
    editButton.appendChild(editImg);
    divStoryActions.appendChild(editButton);

    const deleteButton = document.createElement("button");
    deleteButton.className = "img-btn";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    const deleteImg = document.createElement("img");
    deleteImg.src = "../static/assets/trash.png";
    deleteButton.appendChild(deleteImg);
    divStoryActions.appendChild(deleteButton);

    divStoryCard.appendChild(divStoryActions);

    return divStoryCard;
}

function render(root, stories) {
    // assumes stories aren't empty
    while (root.firstChild) {
        root.removeChild(root.firstChild);
    }
    stories.forEach((story) => {
        root.appendChild(createStoryCard(story));
    })
}


// app

let page = 0;
const perPage = 6;

const PORT = 3000;
const url = `http://localhost:${PORT}/stories/all?skip=${page * perPage}&take=${perPage}`;
let stories = await fetch(url).then((response) => response.json());

const storyContainer = document.getElementById("story-container");
const prevPageButton = document.getElementById("prev-page");
const nextPageButton = document.getElementById("next-page");
const newStoryButton = document.getElementById("new-story");

render(storyContainer, stories);