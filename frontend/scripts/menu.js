//TODO: in-flight animation, error messages (when server is unreachable, story create/edit/play/delete error)

// functions

function createStoryCard(story) {
    const divStoryCard = document.createElement("div");
    divStoryCard.className = "story-card";
    divStoryCard.dataset.storyId = story.id;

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
    playButton.id = "play-button";
    playButton.type = "button";
    playButton.textContent = "Play";
    const playImg = document.createElement("img");
    playImg.src = "../static/assets/play.png"; // idk if the relative path will work
    playButton.appendChild(playImg);
    divStoryActions.appendChild(playButton);

    const editButton = document.createElement("button");
    editButton.className = "img-btn";
    editButton.id = "edit-button";
    editButton.type = "button";
    editButton.textContent = "Edit";
    const editImg = document.createElement("img");
    editImg.src = "../static/assets/pencil.png";
    editButton.appendChild(editImg);
    divStoryActions.appendChild(editButton);

    const deleteButton = document.createElement("button");
    deleteButton.className = "img-btn";
    deleteButton.id = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    const deleteImg = document.createElement("img");
    deleteImg.src = "../static/assets/trash.png";
    deleteButton.appendChild(deleteImg);
    divStoryActions.appendChild(deleteButton);

    divStoryCard.appendChild(divStoryActions);

    return divStoryCard;
}

function render(root) {
    //TODO loading animation

    const url = `http://localhost:${PORT}/stories/all?skip=${page * perPage}&take=${perPage}`;
    fetch(url)
        .then((response) => response.json())
        .then((stories) => {

            while (root.firstChild) {
                root.removeChild(root.firstChild);
            }

            stories.forEach((story) => {
                const storyCard = createStoryCard(story);
                root.appendChild(storyCard);
                storyCard.addEventListener("click", (e) => {
                    const storyId = e.target.closest(".story-card").dataset.storyId;
                    if (e.target.id == "play-button") {
                        window.location.href = `../template/story_play.html?storyId=${storyId}`;
                    }
                    if (e.target.id == "edit-button") {
                        window.location.href = `../template/story_edit.html?storyId=${storyId}`;
                    }
                    if (e.target.id == "delete-button") {
                        fetch(`http://localhost:${PORT}/stories/${storyId}`, { method: "DELETE" })
                            .then(render(storyContainer));
                    }
                })
            })
        })
        .catch((err) => {
            //TODO error in UI
            console.error(err)
        })
}


// app

let page = 0;
const perPage = 6;
const PORT = 3000;
const storiesCount = await fetch(`http://localhost:${PORT}/stories/all?skip=${page * perPage}&take=${perPage}`)
    .then((response) => response.json())
    .then((stories) => stories.length)

const storyContainer = document.getElementById("story-container");
const prevPageButton = document.getElementById("prev-page");
const nextPageButton = document.getElementById("next-page");
const pageDisplay = document.getElementById("page-display");
const newStoryButton = document.getElementById("new-story");

render(storyContainer);

prevPageButton.addEventListener("click", () => {
    if (page > 0) {
        page -= 1;
        render(storyContainer);
        pageDisplay.textContent = `Page ${page + 1}`;
    }
})

nextPageButton.addEventListener("click", () => {
    if (storiesCount - ((page + 1) * perPage) > 0) {
        page += 1;
        render(storyContainer);
        pageDisplay.textContent = `Page ${page + 1}`;
    }
})

newStoryButton.addEventListener("click", () => {
    // TODO: not sure yet how this should work
    window.location.href = `../template/story_edit.html`;
})