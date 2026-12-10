// main.js — game state and turn loop for When the Mountain Calls.
import { generateWorld, isWalkable, changePassForReturn, regionAt,
  regionCenter } from "./world.js";
import { questForSeed } from "./quest.js";
import { resolveEncounter } from "./encounters.js";
import { render } from "./render.js";
import { MOVES, bindKeys } from "./input.js";
import { makeRng } from "./rng.js";

const els = {};
for (const id of ["banner", "map", "status", "enc", "outcome", "log",
  "legend", "controls"]) els[id] = document.getElementById(id);

let state;
function newGame(seed) {
  const world = generateWorld(seed);
  state = {
    seed, world, quest: questForSeed(seed),
    player: { ...world.start }, hp: 14, maxHp: 14, rations: 4,
    turns: 0, gear: new Set(), gearUsed: new Set(),
    carrying: false, storm: false, encounter: null,
    over: false, won: false, endText: "", encounters: 0,
    rng: makeRng(seed ^ 0x9e3779b9),
    banner: "The mountain calls. Cross nine regions, do the quest, come back alive.",
    log: ["You shoulder your pack at the trailhead E."],
  };
  return state;
}
function say(line) { state.log.push(line); }
function checkDeath(cause) {
  if (state.hp <= 0 && !state.over) {
    state.over = true; state.won = false;
    state.endText = "You died in Region " +
      regionAt(state.player.x, state.player.y) + " — " + cause +
      ". The pass keeps its secret. Death ends the run.";
    state.banner = "☠ DEATH — the run ends. See the outcome report.";
  }
}

function stepHazards(x, y) {
  const tile = state.world.grid[y][x];
  const region = regionAt(x, y);
  if (tile === ":" && !state.gear.has("rope")) {
    state.hp -= 1;
    say("Scree slides under you (-1 HP). A rope would gate this.");
  } else if (tile === ":" && state.gear.has("rope")) {
    state.gearUsed.add("rope");
  }
  if (tile === "~" && !state.gear.has("ward")) {
    state.hp -= 1;
    say("Curse-mist bites (-1 HP). A ward-charm would turn it aside.");
  } else if (tile === "~" && state.gear.has("ward")) {
    state.gearUsed.add("ward-charm");
  }
  if (region === 5 && !state.gear.has("lantern") && state.turns % 3 === 0) {
    state.hp -= 1;
    say("You grope through the dark cave (-1 HP). Find a lantern first!");
  }
  if (region === 5 && state.gear.has("lantern")) {
    state.gearUsed.add("lantern");
  }
}
function pickup(x, y) {
  const i = state.world.items.findIndex((it) => it.x === x && it.y === y);
  if (i < 0) return;
  const [it] = state.world.items.splice(i, 1);
  if (it.kind === "gear") {
    state.gear.add(it.id);
    say("Picked up gear: " + it.glyph + " " + it.id +
      " — it gates danger ahead and changes your choices.");
  } else if (it.kind === "rations") {
    state.rations += 2; say("Found rations % (+2). Bribes and hunger covered.");
  } else {
    state.hp = Math.min(state.maxHp, state.hp + 4);
    say("Ate a mountain herb h (+4 HP).");
  }
}

function arrive(x, y) {
  state.player.x = x; state.player.y = y;
  pickup(x, y);
  stepHazards(x, y);
  const obj = state.world.objective;
  if (!state.carrying && x === obj.x && y === obj.y) {
    state.carrying = true;
    state.world.grid[y][x] = ".";
    say(state.quest.doneText);
    state.banner = changePassForReturn(state.world, state);
    say("Objective carried. Now backtrack to E — the pass has changed!");
  }
  const ex = state.world.exit;
  if (state.carrying && x === ex.x && y === ex.y) {
    state.over = true; state.won = true;
    state.endText = "You brought the " + state.quest.objectiveName +
      " home through storm and rockfall. The village lights are lit.";
    state.banner = "★ VICTORY — quest done, home alive. See the outcome report.";
  }
  checkDeath("the mountain was stronger");
}
function tryMove(dx, dy) {
  const x = state.player.x + dx, y = state.player.y + dy;
  const foe = state.world.foes.find((f) => f.hp > 0 && f.x === x && f.y === y);
  if (foe) {
    state.encounter = foe;
    say("A " + foe.name + " blocks you — fight, sneak, bribe or retreat?");
    return;
  }
  if (!isWalkable(state.world, x, y)) {
    say("Blocked by " + state.world.grid[y][x] + ". Find the path (.).");
    return;
  }
  state.turns++;
  if (state.turns % 40 === 0) {
    if (state.rations > 0) { state.rations--; say("You eat a ration."); }
    else { state.hp -= 2; say("Starving (-2 HP). Rations matter."); }
  }
  arrive(x, y);
  // Storm-wolves hunt: on the return journey they close in each turn.
  if (state.storm && !state.over) {
    for (const f of state.world.foes) {
      if (f.glyph !== "W" || f.hp <= 0) continue;
      const dist = Math.abs(state.player.x - f.x) +
        Math.abs(state.player.y - f.y);
      const dx = Math.sign(state.player.x - f.x);
      const dy = Math.sign(state.player.y - f.y);
      if (dist <= 7 && dx && isWalkable(state.world, f.x + dx, f.y)) f.x += dx;
      else if (dist <= 7 && dy && isWalkable(state.world, f.x, f.y + dy)) f.y += dy;
    }
  }
}

function onKey(key) {
  if (key === "r" || key === "R") {
    newGame(state.seed + 1); render(state, els); return;
  }
  if (state.over) return;
  if (state.encounter) {
    if ("1234".includes(key)) {
      const foe = state.encounter;
      state.encounter = null;
      say(resolveEncounter(state, foe, key, state.rng));
      if (foe.hp <= 0) arrive(foe.x, foe.y);
      else { pickup(state.player.x, state.player.y);
        stepHazards(state.player.x, state.player.y); }
      checkDeath("slain by the " + foe.name);
    }
    render(state, els); return;
  }
  if (key === ".") { state.turns++; say("You wait, listening to the wind."); }
  else if (MOVES[key]) tryMove(MOVES[key][0], MOVES[key][1]);
  render(state, els);
}
// Deterministic demo scenes for screenshots: #shot=cover|encounter|return|outcome
function setupShot(name) {
  newGame(20261211);
  const put = (region, dx, dy) => {
    const c = regionCenter(region);
    state.player = { x: c.x + dx, y: c.y + dy };
  };
  const takeGear = (ids) => {
    for (const id of ids) state.gear.add(id);
    state.world.items = state.world.items.filter(
      (it) => !(it.kind === "gear" && ids.includes(it.id)));
  };
  if (name === "cover") {
    put(2, -2, 0); takeGear(["rope"]);
    state.turns = 18; state.rations = 5;
    say("Rope found in Region 2 — scree in Region 3 is now safe.");
    say("Follow the path . east, then north through all nine regions.");
  } else if (name === "encounter") {
    put(2, 1, 0);
    takeGear(["rope"]);
    state.turns = 34; state.rations = 4; state.hp = 12;
    state.encounter = state.world.foes[0];
    state.banner = "ORDINARY ENCOUNTER — fight / sneak / bribe / retreat: pick your cost.";
  } else if (name === "return") {
    takeGear(["rope", "lantern", "ward", "spear"]);
    state.carrying = true; state.turns = 96; state.hp = 9; state.rations = 2;
    state.world.grid[state.world.objective.y][state.world.objective.x] = ".";
    state.banner = changePassForReturn(state.world, state);
    put(6, 0, 0);
    say("Objective carried: " + state.quest.objectiveName + ".");
    say("Old cave road sealed by rockfall X — detour south, storm-wolves W hunt.");
  } else if (name === "outcome") {
    takeGear(["rope", "lantern", "ward", "spear"]);
    state.gearUsed = new Set(["rope", "lantern", "ward-charm", "spear"]);
    state.carrying = true; state.storm = true;
    state.world.grid[state.world.objective.y][state.world.objective.x] = ".";
    state.turns = 141; state.hp = 6; state.rations = 1; state.encounters = 7;
    put(1, -2, 0);
    state.over = true; state.won = true;
    state.endText = "You brought the " + state.quest.objectiveName +
      " home through storm and rockfall. The village lights are lit.";
    state.banner = "★ VICTORY — quest done, home alive. See the outcome report.";
    say("Home. The mountain closes behind you.");
  }
  render(state, els);
}
const shot = (location.hash.match(/shot=(\w+)/) || [])[1];
if (shot) setupShot(shot);
else { newGame(20261211); render(state, els); }
bindKeys(onKey);
