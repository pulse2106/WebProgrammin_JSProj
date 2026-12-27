import { API_BASE } from "./config.js";
import { showToast } from "./toast.js";

// functions

function createSkeletonCard(titleWidth = "70%", descWidth = "85%") {
    const divStoryCard = document.createElement("div");
    divStoryCard.className = "story-card";

    divStoryCard.innerHTML = `
        <div class="story-about">
            <div class="story-title"><span class="skeleton" style="width: ${titleWidth}; height: 1.1rem;">&nbsp;</span></div>
            <div class="story-description"><span class="skeleton" style="display: block; width: ${descWidth}; height: 1rem;">&nbsp;</span></div>
        </div>
        <div class="story-actions">
            <div class="skeleton" style="width: 80px; height: 40px;"></div>
            <div class="skeleton" style="width: 40px; height: 40px;"></div>
            <div class="skeleton" style="width: 40px; height: 40px;"></div>
            <div class="skeleton" style="width: 80px; height: 40px;"></div>
        </div>
    `;
    return divStoryCard;
}

function showSkeletons(root, count = 3) {
    while (root.firstChild) {
        root.removeChild(root.firstChild);
    }
    for (let i = 0; i < count; i++) {
        root.appendChild(createSkeletonCard());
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

function createStoryCard(story) {
    const divStoryCard = document.createElement("div");
    divStoryCard.className = "story-card";
    divStoryCard.dataset.storyId = story.id;
    divStoryCard.dataset.isPublished = String(Boolean(story.isPublished));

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

    const publishToggleButton = document.createElement("button");
    publishToggleButton.className = "img-btn publish-toggle-button";
    publishToggleButton.type = "button";
    publishToggleButton.textContent = story.isPublished ? "Unpublish" : "Publish";
    divStoryActions.appendChild(publishToggleButton);

    const playButton = document.createElement("button");
    playButton.className = "img-btn";
    playButton.id = "play-button";
    playButton.type = "button";
    playButton.textContent = "Play";
    const playImg = document.createElement("img");
    playImg.src = "../static/assets/play.png";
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
    showSkeletons(root, 3);

    const url = `${API_BASE}/stories/all?skip=${page * perPage}&take=${perPage}`;
    requestJson(url)
        .then((stories) => {
            while (root.firstChild) {
                root.removeChild(root.firstChild);
            }

            stories.forEach((story) => {
                const storyCard = createStoryCard(story);
                root.appendChild(storyCard);
                storyCard.addEventListener("click", async (e) => {
                    const btn = e.target.closest("button");
                    if (!btn || btn.disabled) return;
                    const card = e.target.closest(".story-card");
                    const storyId = card.dataset.storyId;

                    if (btn.classList.contains("publish-toggle-button")) {
                        const isPublished = card.dataset.isPublished === "true";
                        const endpoint = isPublished ? "unpublish" : "publish";
                        btn.disabled = true;

                        try {
                            await requestJson(`${API_BASE}/stories/${storyId}/${endpoint}`, {
                                method: "POST",
                            });
                            showToast(
                                isPublished ? "Story unpublished." : "Story published!",
                                "success"
                            );
                            render(storyContainer);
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
                            btn.disabled = false;
                        }
                    }

                    if (btn.id === "play-button") {
                        window.location.href = `../template/story_play.html?storyId=${storyId}`;
                    }
                    if (btn.id === "edit-button") {
                        window.location.href = `../template/story_edit.html?storyId=${storyId}`;
                    }
                    if (btn.id === "delete-button") {
                        try {
                            await requestJson(`${API_BASE}/stories/${storyId}`, { method: "DELETE" });
                            showToast("Story deleted.", "success");
                            render(storyContainer);
                        } catch (err) {
                            console.error(err);
                            showToast(`Delete failed: ${err.message}`, "error");
                        }
                    }
                });
            });
        })
        .catch((err) => {
            console.error(err);
            while (root.firstChild) {
                root.removeChild(root.firstChild);
            }
            showToast(`Failed to load stories: ${err.message}`, "error");
        });
}


// app

let page = 0;
const perPage = 6;
let storiesCount = 0;

const storyContainer = document.getElementById("story-container");
const prevPageButton = document.getElementById("prev-page");
const nextPageButton = document.getElementById("next-page");
const pageDisplay = document.getElementById("page-display");
const newStoryButton = document.getElementById("new-story");

requestJson(`${API_BASE}/stories/all?skip=0&take=1000`)
    .then((stories) => {
        storiesCount = stories.length;
    })
    .catch((err) => {
        console.error(err);
    });

render(storyContainer);

prevPageButton.addEventListener("click", () => {
    if (page > 0) {
        page -= 1;
        render(storyContainer);
        pageDisplay.textContent = `Page ${page + 1}`;
    }
});

nextPageButton.addEventListener("click", () => {
    if (storiesCount - ((page + 1) * perPage) > 0) {
        page += 1;
        render(storyContainer);
        pageDisplay.textContent = `Page ${page + 1}`;
    }
});

newStoryButton.addEventListener("click", () => {
    window.location.href = `../template/story_edit.html`;
});