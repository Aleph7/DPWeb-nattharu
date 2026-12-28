// Project filter: click a type to see only the projects of that type.
const buttons = document.querySelectorAll(".filters button");
const projects = document.querySelectorAll(".project");
const count = document.querySelector("#count");

function showProjects(type) {
    let shown = 0;

    projects.forEach(function (project) {
        // "web hardware" becomes ["web", "hardware"]
        const types = project.dataset.types.split(" ");
        const matches = type === "all" || types.includes(type);

        project.hidden = !matches;
        if (matches) {
            shown = shown + 1;
        }
    });

    count.textContent = "Showing " + shown + " of " + projects.length + " projects";
}

buttons.forEach(function (button) {
    button.addEventListener("click", function () {
        // Only the clicked button stays marked as pressed.
        buttons.forEach(function (other) {
            other.setAttribute("aria-pressed", other === button);
        });
        showProjects(button.dataset.filter);
    });
});

// Photo slider: Previous and Next show one photo at a time.
const photos = document.querySelectorAll(".slider .photo");
const photoCount = document.querySelector("#photo-count");
let current = 0;

function showPhoto(number) {
    // The % sign makes it loop: after the last photo comes the first one.
    current = (number + photos.length) % photos.length;

    photos.forEach(function (photo, index) {
        photo.hidden = index !== current;
    });

    photoCount.textContent = (current + 1) + " of " + photos.length;
}

document.querySelector("#previous").addEventListener("click", function () {
    showPhoto(current - 1);
});

document.querySelector("#next").addEventListener("click", function () {
    showPhoto(current + 1);
});
