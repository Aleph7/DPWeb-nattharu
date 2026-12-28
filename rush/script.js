// 1. How big is the event horizon?
const choices = document.querySelectorAll(".choices button");
const widthText = document.querySelector("#width");
const compareText = document.querySelector("#compare");

function showSize(button) {
    // An event horizon is about 5.9 km wide for every Sun of mass.
    const km = button.dataset.suns * 5.9;

    if (km < 1) {
        // 1 km is 100,000 cm
        widthText.textContent = (km * 100000).toFixed(1) + " cm";
    } else {
        // "compact" writes 24 million instead of 24,000,000
        widthText.textContent = km.toLocaleString("en", {
            notation: "compact",
            compactDisplay: "long",
            maximumSignificantDigits: 2
        }) + " km";
    }

    compareText.textContent = button.dataset.compare;
}

choices.forEach(function (button) {
    button.addEventListener("click", function () {
        // Only the clicked button stays marked as pressed.
        choices.forEach(function (other) {
            other.setAttribute("aria-pressed", other === button);
        });
        showSize(button);
    });
});


// 2. How slow does time go?
const distance = document.querySelector("#distance");
const ship = document.querySelector("#ship");
const earthTime = document.querySelector("#earth-time");

function showTime() {
    // 1 means at the event horizon, 2 means twice as far from the centre, and so on.
    const r = Number(distance.value);

    // Einstein's formula for how much gravity slows time.
    const hours = 1 / Math.sqrt(1 - 1 / r);

    const totalMinutes = Math.round(hours * 60);
    const h = Math.floor(totalMinutes / 60);
    const min = totalMinutes % 60;

    earthTime.textContent = h + " h " + min + " min";
    distance.setAttribute("aria-valuetext", "One hour here is " + h + " hours " + min + " minutes on Earth");

    // The strip is 5 long, so r = 5 puts the ship at 100%.
    ship.style.left = (r / 5) * 100 + "%";
    // The engine works harder up close: 1 / 5 far away, almost 1 at the edge.
    ship.style.setProperty("--power", 1 / r);
}

distance.addEventListener("input", showTime);
showTime();


// 3. Scroll scenes
// The page is tall. Scrolling does not just move it, it also plays these scenes.

// Gives 0 when a block starts, 1 when you have scrolled through it.
function getProgress(block) {
    const box = block.getBoundingClientRect();
    const progress = -box.top / (box.height - window.innerHeight);
    return Math.min(Math.max(progress, 0), 1);
}

// Gives a number between a and b. mix(0, 10, 0.5) is 5.
function mix(a, b, amount) {
    return a + (b - a) * amount;
}

// Text at the top of the page
const hero = document.querySelector("#top");
const title = document.querySelector(".title");
const captions = document.querySelectorAll(".caption");

function playHero() {
    const p = getProgress(hero);
    title.style.opacity = 1 - p * 8;
    captions[0].style.opacity = p > 0.14 && p < 0.42 ? 1 : 0;
    captions[1].style.opacity = p > 0.7 ? 1 : 0;
}

// Parts: split the scroll into 4 equal steps.
const parts = document.querySelector("#parts");

function playParts() {
    parts.dataset.step = Math.min(Math.floor(getProgress(parts) * 4) + 1, 4);
}

// Spaceship: scrolling moves the slider from 5 down to 1.01.
const trip = document.querySelector("#trip");

function playTrip() {
    const left = 1 - getProgress(trip);
    distance.value = 1.01 + 3.99 * left * left;
    showTime();
}

// Falling in: only the text. The camera below does the falling.
const fall = document.querySelector("#fall");
const fallText = document.querySelector("#fall-text");

function playFall() {
    fallText.style.opacity = 1 - getProgress(fall) * 3;
}

// Headings stretch and pictures settle while they move up the screen.
const growing = document.querySelectorAll("h2, .frame");

function playGrowing() {
    growing.forEach(function (item) {
        const top = item.getBoundingClientRect().top / window.innerHeight;
        // 0 at the bottom of the screen, 1 when it is 40% from the top.
        const grow = Math.min(Math.max((1 - top) / 0.6, 0), 1);
        item.style.setProperty("--grow", grow);
    });
}

// The light gets redder from the top of the page to the bottom.
const colours = [
    [190, 215, 255],
    [255, 238, 200],
    [255, 190, 100],
    [255, 125, 50],
    [255, 70, 40]
];
const stars = document.querySelector(".stars");

function playLight() {
    const p = window.scrollY / (document.body.scrollHeight - window.innerHeight);

    // Find the two colours we are between, and mix them.
    const place = Math.min(p, 0.999) * (colours.length - 1);
    const a = colours[Math.floor(place)];
    const b = colours[Math.floor(place) + 1];
    const mixed = a.map(function (value, i) {
        return Math.round(mix(value, b[i], place % 1));
    });
    document.documentElement.style.setProperty("--light", "rgb(" + mixed.join(", ") + ")");

    // Inside the black hole there are no stars.
    stars.style.opacity = 1 - getProgress(fall);
}

// Underline the menu link of the section on screen.
const links = document.querySelectorAll("nav a:not(.home)");

function playMenu() {
    links.forEach(function (link) {
        const box = document.querySelector(link.getAttribute("href")).getBoundingClientRect();
        const middle = window.innerHeight / 2;
        link.setAttribute("aria-current", box.top < middle && box.bottom > middle);
    });

    // The shadow behind the menu fades in during the first screen.
    const shadow = Math.min(window.scrollY / window.innerHeight, 1);
    document.querySelector("nav").style.setProperty("--shadow", shadow);
}

let lastTrip = -1;

function playAll() {
    playHero();
    playParts();
    playFall();
    playGrowing();

    // Only move the ship when its own scene moved, so dragging the slider still works.
    if (getProgress(trip) !== lastTrip) {
        lastTrip = getProgress(trip);
        playTrip();
    }
}


// 4. The camera
// There is only one black hole on the page. It never leaves, it only changes position,
// size and angle. That is why you cannot see where one section ends and the next begins.

// The angle comes from 66 frames of a NASA video: 0 is from the side, 65 is from above.
const FRAMES = 66;
const scene = document.querySelector("#scene");
const bentSky = document.querySelector(".bent-sky");
const shadeOne = document.querySelector(".one");
const shadeTwo = document.querySelector(".two");
const pen = document.querySelector("#hole").getContext("2d");
const frames = [];
let shots = [];

// Where is this element while its scene is pinned to the screen?
function findSpot(selector) {
    const element = document.querySelector(selector);
    const box = element.getBoundingClientRect();
    const stage = element.closest(".stage").getBoundingClientRect();
    return { left: box.left, top: box.top - stage.top, width: box.width, height: box.height };
}

// One shot is one camera position. "at" and "p" say when: how far through which block.
// x and y are the middle of the black hole, size is its width, all in pixels.
function planShots() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const wide = w > 800;
    const ring = findSpot(".horizon");
    const half = findSpot(".half-hole");

    // The dark middle is 21% of the picture, so divide by 0.21 to make it fit a circle.
    const ringShot = { x: ring.left + ring.width / 2, y: ring.top + ring.height / 2, size: ring.width / 0.19, frame: 65, glow: 0.7, two: 1 };
    const tripShot = { x: 0, y: half.top + half.height / 2, size: half.height / 0.21, frame: 65, glow: 0.6 };

    const start = { x: w * 0.5, y: h * 0.42, size: w * 1.18, frame: 0 };
    const above = wide ? { x: w * 0.7, y: h * 0.51, size: h * 0.92, frame: 65 } : { x: w * 0.5, y: h * 0.42, size: w, frame: 65 };
    const beside = wide ? { x: w * 0.76, y: h * 0.52, size: h * 0.95 } : { x: w * 0.5, y: h * 0.74, size: w * 0.95 };

    const shadow = wide ? { x: w * 0.36, y: h * 0.5, size: w * 1.6 } : { x: w * 0.5, y: h * 0.31, size: w * 1.9 };
    const disc = wide ? { x: w * 0.8, y: h * 0.48, size: w * 1.95 } : { x: w * 1.1, y: h * 0.3, size: w * 2.7 };
    const farSide = wide ? { x: w * 0.36, y: h * 0.5 + w * 0.24, size: w * 2.2 } : { x: w * 0.5, y: h * 0.3 + w * 0.32, size: w * 2.7 };
    const underside = wide ? { x: w * 0.36, y: h * 0.5 - w * 0.26, size: w * 2.4 } : { x: w * 0.5, y: h * 0.3 - w * 0.34, size: w * 3 };

    const tiny = { x: w * 0.5, y: h * 0.5, size: h * 0.06, frame: 65, glow: 0 };
    const front = { x: w * 0.5, y: h * 0.5, size: Math.min(w, h * 0.92), frame: 65 };

    shots = [
        { at: "#top", p: 0, ...start },
        { at: "#top", p: 0.2, ...start },
        { at: "#top", p: 0.72, ...above },
        { at: "#top", p: 1, ...above },
        { at: "#what .intro", p: 0, ...beside, frame: 44 },

        { at: "#parts", p: 0, ...shadow, frame: 0, one: 1 },
        { at: "#parts", p: 0.18, ...shadow, frame: 0, one: 1 },
        { at: "#parts", p: 0.3, ...disc, frame: 0, one: 1 },
        { at: "#parts", p: 0.43, ...disc, frame: 0, one: 1 },
        { at: "#parts", p: 0.55, ...farSide, frame: 0, one: 1 },
        { at: "#parts", p: 0.68, ...farSide, frame: 0, one: 1 },
        { at: "#parts", p: 0.8, ...underside, frame: 0, one: 1 },
        { at: "#parts", p: 1, ...underside, frame: 0, one: 1 },

        { at: "#scale", p: 0, ...ringShot },
        { at: "#scale", p: 1, ...ringShot },
        { at: "#time .intro", p: 0, ...beside, frame: 65 },
        { at: "#trip", p: 0, ...tripShot },
        { at: "#trip", p: 1, ...tripShot },

        { at: "#pictures .intro", p: 0, ...beside, frame: 26 },
        { at: ".gallery", p: 0, ...tiny },
        { at: ".gallery", p: 1, ...tiny },
        { at: "#fall", p: 0, ...front },
        { at: "#fall", p: 0.08, ...front },
        { at: "#fall", p: 1, ...front, size: front.size * 18 }
    ];

    // Turn "at" and "p" into a scroll position in pixels.
    shots.forEach(function (shot) {
        const block = document.querySelector(shot.at);
        const top = block.getBoundingClientRect().top + window.scrollY;
        shot.scroll = top + shot.p * (block.offsetHeight - h);
    });
}

function moveCamera(scroll) {
    // Find the shot before and the shot after this scroll position.
    let next = shots.findIndex(function (shot) {
        return shot.scroll > scroll;
    });
    if (next === -1) {
        next = shots.length - 1;
    }
    const b = shots[next];
    const a = shots[Math.max(next - 1, 0)];

    // How far are we between them? The last line makes it start and stop gently.
    let t = b.scroll === a.scroll ? 1 : (scroll - a.scroll) / (b.scroll - a.scroll);
    t = Math.min(Math.max(t, 0), 1);
    t = t * t * (3 - 2 * t);

    // Growing from 1 to 2 should feel as fast as growing from 2 to 4, so multiply instead of add.
    const size = a.size * Math.pow(b.size / a.size, t);
    const x = mix(a.x, b.x, t);
    const y = mix(a.y, b.y, t);
    const frame = frames[Math.round(mix(a.frame, b.frame, t))];

    scene.style.transform = "translate(" + x + "px, " + y + "px) scale(" + size / 1000 + ")";
    scene.style.opacity = mix(a.glow ?? 1, b.glow ?? 1, t);
    // Hide the bent stars when we are so close that they would only be a blur.
    bentSky.style.opacity = Math.min(2 * window.innerWidth / size, 1);
    shadeOne.style.opacity = mix(a.one ?? 0, b.one ?? 0, t);
    shadeTwo.style.opacity = mix(a.two ?? 0, b.two ?? 0, t);

    // Skip a frame that has not finished loading.
    if (frame.complete) {
        pen.drawImage(frame, 0, 0, 2000, 2000);
    }
}

// The camera is a little lazy: 60 times a second it moves 14% of the way to where you scrolled.
let cameraScroll = window.scrollY;
let moving = false;

function followScroll() {
    cameraScroll = mix(cameraScroll, window.scrollY, 0.14);
    moveCamera(cameraScroll);

    moving = Math.abs(cameraScroll - window.scrollY) > 0.5;
    if (moving) {
        requestAnimationFrame(followScroll);
    }
}

function startCamera() {
    if (!moving) {
        moving = true;
        requestAnimationFrame(followScroll);
    }
}

// Load the frames. When the first one is ready, draw it.
for (let i = 0; i < FRAMES; i++) {
    frames[i] = new Image();
    frames[i].src = "assets/tilt/" + i + ".jpg";
}
frames[0].addEventListener("load", function () {
    pen.drawImage(frames[0], 0, 0, 2000, 2000);
});


// 5. Start everything
// The colour and the menu always follow the scroll, because nothing moves.
window.addEventListener("scroll", playLight);
window.addEventListener("scroll", playMenu);
playLight();
playMenu();

// Some people turn off animations because movement makes them feel sick.
const canMove = window.matchMedia("(prefers-reduced-motion: no-preference) and (min-height: 600px)");

if (canMove.matches) {
    window.addEventListener("scroll", playAll);
    window.addEventListener("scroll", startCamera);
    window.addEventListener("resize", function () {
        planShots();
        playAll();
        startCamera();
    });
    // The font and pictures can change the height of the page, so plan again when they are ready.
    window.addEventListener("load", function () {
        planShots();
        startCamera();
    });
    planShots();
    playAll();
    startCamera();
}
