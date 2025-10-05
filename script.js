// items: F = farmer, W = wolf, G = goat, C = cabbage
const initial = { F: "L", W: "L", G: "L", C: "L" };
let state = {};
let carried = null; // 'W' | 'G' | 'C' | null
let moves = 0;
let animating = false;
let boatSide = "L"; // Track the boat's visual side

const leftItems = document.getElementById("left-items");
const rightItems = document.getElementById("right-items");
const boatEl = document.getElementById("boat");
const boatContent = document.getElementById("boat-content");
const crossBtn = document.getElementById("cross-btn");
const resetBtn = document.getElementById("reset-btn");
const solveBtn = document.getElementById("solve-btn");
const movesEl = document.getElementById("moves");
const statusEl = document.getElementById("status");

const meta = {
  F: { emoji: "🧑‍🌾", label: "Farmer", img: "images/farmer.png" },
  W: { emoji: "🐺", label: "Wolf", img: "images/wolf.png" },
  G: { emoji: "🐐", label: "Goat", img: "images/goat.png" },
  C: { emoji: "🥬", label: "Cabbage", img: "images/cabbage.png" },
};

function uidFromState(s) {
  // string id like LLLL or RLRL for F W G C
  return [s.F, s.W, s.G, s.C].map((x) => (x === "L" ? "L" : "R")).join("");
}

function clone(s) {
  return { F: s.F, W: s.W, G: s.G, C: s.C };
}

function reset() {
  state = clone(initial);
  carried = null;
  moves = 0;
  animating = false;
   boatSide = "L"; // Reset boat position
  render();
  setStatus("Ready");
}

function other(side) {
  return side === "L" ? "R" : "L";
}

function render() {
  // clear
  leftItems.innerHTML = "";
  rightItems.innerHTML = "";

  // boat location: same as farmer
  boatEl.classList.toggle("left", boatSide === "L");
  boatEl.classList.toggle("right", boatSide === "R");

  // render items
  ["W", "G", "C", "F"].forEach((key) => {
    const side = key === carried ? "boat" : state[key];
    const el = document.createElement("div");
    el.className = "item";
    el.dataset.key = key;
    if (meta[key].img) {
      el.innerHTML = `<img src="${meta[key].img}" alt="${meta[key].label}" class="animal-img"><div class="label">${meta[key].label}</div>`;
    } else {
      el.innerHTML = `<div class="emoji">${meta[key].emoji}</div><div class="label">${meta[key].label}</div>`;
    }
    if (key !== "F") el.addEventListener("click", () => onItemClick(key));
    if (side === "boat") {
      // show in boat
    } else if (side === "L") leftItems.appendChild(el);
    else rightItems.appendChild(el);
  });

  // boat content
  boatContent.innerHTML = "";
  const farmerSpan = document.createElement("div");
  farmerSpan.className = "item";
//   farmerSpan.innerHTML = `<div class="emoji">${meta.F.emoji}</div><div class="label">Farmer</div>`;
  farmerSpan.innerHTML = `<img src="${meta.F.img}" alt="${meta.F.emoji}" class="animal-img"><div class="label">${meta.F.label}</div>`;
  boatContent.appendChild(farmerSpan);
  if (carried) {
    const el = document.createElement("div");
    el.className = "item selected";
    if (meta[carried].img) {
      el.innerHTML = `<img src="${meta[carried].img}" alt="${meta[carried].label}" class="animal-img"><div class="label">${meta[carried].label}</div>`;
    } else {
      el.innerHTML = `<div class="emoji">${meta[carried].emoji}</div><div class="label">${meta[carried].label}</div>`;
    }
    boatContent.appendChild(el);
  }

  movesEl.querySelector("strong").textContent = moves;
}

function onItemClick(key) {
  if (animating) return;
  // only allow carrying if item is on same side as farmer
  if (state[key] !== state.F) {
    setStatus("That item is not on the same shore as the farmer.");
    return;
  }
  // toggle selection
  if (carried === key) {
    carried = null;
    setStatus("Item removed from boat.");
  } else {
    carried = key;
    setStatus(`${meta[key].label} loaded into boat.`);
  }
  render();
}

function setStatus(txt) {
  statusEl.textContent = txt;
}

function checkLoss(s) {
  // s is a state object
  // if farmer not on a side, and on that side goat & wolf are together => loss
  const left = [];
  const right = [];
  ["W", "G", "C"].forEach((k) => {
    if (s[k] === "L") left.push(k);
    else right.push(k);
  });
  // farmer on left or right
  if (s.F !== "L") {
    // farmer not on left
    if (left.includes("W") && left.includes("G"))
      return { lose: true, reason: "wolf-goat" };
    if (left.includes("G") && left.includes("C"))
      return { lose: true, reason: "goat-cabbage" };
  }
  if (s.F !== "R") {
    if (right.includes("W") && right.includes("G"))
      return { lose: true, reason: "wolf-goat" };
    if (right.includes("G") && right.includes("C"))
      return { lose: true, reason: "goat-cabbage" };
  }
  return { lose: false };
}

function cross() {
  if (animating) return;
  animating = true;

  // Move the boat visually first
  const newSide = other(boatSide);
  boatSide = newSide;
  render();

  // Wait for the boat's transition to finish
  boatEl.addEventListener("transitionend", onBoatArrived);

  function onBoatArrived(e) {
    // Only respond to transform transition
    if (e.propertyName !== "transform") return;

    boatEl.removeEventListener("transitionend", onBoatArrived);

    // Now move the farmer and carried item (if any)

    // Now move the carried item (if any)
   state.F = newSide;
    if (carried) {
      state[carried] = newSide;
      carried = null;
    }
    moves += 1;

    // Check for loss or win
    const loss = checkLoss(state);
    render();
    if (loss.lose) {
        showEatingScene(loss.reason);
      setStatus("You lost — " + loss.reason);
      animating = false;
      return;
    }
    if (
      state.F === "R" &&
      state.W === "R" &&
      state.G === "R" &&
      state.C === "R"
    ) {
        showWinningScene();
      setStatus("🎉 You solved it in " + moves + " moves!");
      animating = false;
      return;
    }
    setStatus("Crossed.");
    animating = false;
  }
}
function showWinningScene() {
  const scene = document.createElement('div');
  scene.className = 'win-scene';
  scene.textContent = "🎉 You won! 🎉 You solved it in " + moves + " moves!";
  document.body.appendChild(scene);

  setTimeout(() => {
    scene.remove();
    reset();
  }, 3000);
}
function showEatingScene(type) {
  const scene = document.createElement('div');
  scene.className = 'eating-scene';
  scene.textContent = (type === 'goat-cabbage') 
    ? 'You lost - 🐐 Goat ate the 🥬 Cabbage!' 
    : 'You lost - 🐺 Wolf ate the 🐐 Goat!';
  document.body.appendChild(scene);

  setTimeout(() => {
    scene.remove();
    reset();
  }, 3000);
}
// BFS solver — finds shortest path of safe states
function neighbors(s) {
  const res = [];
  const side = s.F;
  // farmer goes alone
  const alone = clone(s);
  alone.F = other(side);
  if (!checkLoss(alone).lose) res.push(alone);
  // farmer carries any item that's on same side
  ["W", "G", "C"].forEach((it) => {
    if (s[it] === side) {
      const ns = clone(s);
      ns.F = other(side);
      ns[it] = other(side);
      if (!checkLoss(ns).lose) res.push(ns);
    }
  });
  return res;
}

function stateEq(a, b) {
  return a.F === b.F && a.W === b.W && a.G === b.G && a.C === b.C;
}

function bfsSolve() {
  const start = clone(initial);
  const goal = { F: "R", W: "R", G: "R", C: "R" };
  const q = [start];
  const prev = {}; // map id -> previous id
  const id = (s) => uidFromState(s);
  prev[id(start)] = null;
  let found = false;
  while (q.length) {
    const cur = q.shift();
    if (uidFromState(cur) === uidFromState(goal)) {
      found = true;
      break;
    }
    for (const n of neighbors(cur)) {
      const nid = id(n);
      if (!(nid in prev)) {
        prev[nid] = id(cur);
        q.push(n);
      }
    }
  }
  if (!found) {
    return null;
  }
  // reconstruct path
  const path = [];
  let curId = uidFromState(goal);
  while (curId !== null) {
    const s = idToState(curId);
    path.push(s);
    curId = prev[curId];
  }
  path.reverse();
  return path;

  function idToState(str) {
    return { F: str[0], W: str[1], G: str[2], C: str[3] };
  }
}

function animateSolution(path) {
  if (!path || !path.length) {
    setStatus("No solution found");
    return;
  }
  animating = true;
  setStatus("Animating solution...");
  let i = 0;
  const interval = setInterval(() => {
    if (i >= path.length) {
      clearInterval(interval);
      animating = false;
      setStatus("Animation finished");
      return;
    }
    state = path[i];
    carried = null;
    moves = i;
    render();
    i++;
  }, 700);
}

// wire buttons
crossBtn.addEventListener("click", () => {
  if (animating) return;
  cross();
});
resetBtn.addEventListener("click", () => {
  reset();
});
solveBtn.addEventListener("click", () => {
  const p = bfsSolve();
  if (p) animateSolution(p);
  else setStatus("No solution");
});

// init
reset();
