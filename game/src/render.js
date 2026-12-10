// render.js — draws the ASCII map, status panel, encounter and outcome.
import { W, H, regionAt, regionLabel } from "./world.js";
import { GEAR } from "./gear.js";
import { encounterChoices } from "./encounters.js";

const COLORS = {
  "@": "#ffffff", "^": "#7d94ad", "#": "#9a8f7d", "T": "#3fae5a",
  ".": "#cfe3f2", ",": "#3d5c44", ":": "#e0a458", "~": "#c792ff",
  "1": "#ffd75e", "2": "#ffd75e", "3": "#ffd75e", "4": "#ffd75e",
  "5": "#ffd75e", "6": "#ffd75e", "7": "#ffd75e", "8": "#ffd75e",
  "9": "#ffd75e",
  "*": "#ffd75e", "E": "#7dff8a", "X": "#ff6b6b", "=": "#b08954",
  "g": "#ff9d5c", "w": "#ff9d5c", "W": "#ff5c5c", "s": "#c792ff",
  "B": "#ff5c5c", "%": "#ffd75e", "h": "#7dff8a",
  "r": "#ffe28a", "l": "#ffe28a", "+": "#ffe28a", "/": "#ffe28a",
};
function esc(ch) {
  return ch === "&" ? "&amp;" : ch === "<" ? "&lt;" : ch;
}
export function mapHtml(state) {
  const { world } = state;
  const overlay = new Map();
  for (const it of world.items) overlay.set(it.x + "," + it.y, it.glyph);
  for (const f of world.foes)
    if (f.hp > 0) overlay.set(f.x + "," + f.y, f.glyph);
  let html = "";
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let ch = overlay.get(x + "," + y) || world.grid[y][x];
      // Region number badge at each region's top-left: 9 regions at a glance.
      if (x % 18 === 1 && y % 11 === 1) ch = String(regionAt(x, y));
      if (x === state.player.x && y === state.player.y) ch = "@";
      const tint = regionAt(x, y) % 2 ? "background:#0d1620;" : "";
      const bg = ch === "@" ? "background:#b8860b;"
        : "gwsBW".includes(ch) ? "background:#4a1414;"
        : ch === "*" ? "background:#5a4a00;" : tint;
      html += '<span style="color:' + (COLORS[ch] || "#aab") + ";" +
        bg + '">' + esc(ch) + "</span>";
    }
    html += "\n";
  }
  return html;
}

export function render(state, els) {
  const region = regionAt(state.player.x, state.player.y);
  document.body.className = state.storm ? "storm" : "";
  els.banner.textContent = state.banner;
  els.map.innerHTML = mapHtml(state);
  const hearts = "♥".repeat(Math.max(0, state.hp)) +
    "·".repeat(Math.max(0, state.maxHp - state.hp));
  const gearLines = GEAR.map((g) =>
    '<div class="' + (state.gear.has(g.id) ? "have" : "miss") + '">' +
    (state.gear.has(g.id) ? "[x] " : "[ ] ") + g.glyph + " " + g.name +
    " (Region " + g.region + ") — " + g.use + "</div>").join("");
  els.status.innerHTML =
    '<div class="lab">SEED &middot; REGION</div><div class="big">Seed ' +
    state.seed + " &middot; Region " + region + " / 9</div>" +
    '<div class="big">' + regionLabel(state, region) + "</div>" +
    '<div class="lab">QUEST (one per seed)</div><div class="big">' +
    state.quest.title + "</div><div>" + state.quest.goal + "</div>" +
    '<div class="lab">CLUE</div><div>' + state.quest.clue + "</div>" +
    '<div class="lab">GEAR CARRIED — gates the danger ahead</div>' +
    gearLines +
    '<div class="lab">ADVENTURER @</div><div id="hpbar">HP ' + hearts +
    " " + state.hp + "/" + state.maxHp + "</div>" +
    "<div>Rations %: <b>" + state.rations + "</b> &nbsp; Turns: <b>" +
    state.turns + "</b> &nbsp; Phase: <b>" +
    (state.carrying ? "RETURN — carrying " + state.quest.objectiveName
      : "OUTWARD") + "</b></div>";
  els.log.innerHTML = state.log.slice(-6).join("<br>");
  els.legend.innerHTML =
    "<b>LEGEND</b> &nbsp; @ you &nbsp; E trailhead/exit &nbsp; * quest objective &nbsp;" +
    " ^ peak &nbsp; # rock &nbsp; T pine &nbsp; . path &nbsp; : scree (rope!) &nbsp;" +
    " ~ curse-mist (ward!) &nbsp; X rockfall &nbsp; g/w/s/B/W foes &nbsp;" +
    " r rope &nbsp; l lantern &nbsp; + ward-charm &nbsp; / spear &nbsp; % rations &nbsp; h herb";
  els.controls.innerHTML =
    '<div class="lab">CONTROLS (keyboard turns)</div>' +
    '<span class="k">Arrows / WASD</span> move (bump a foe = encounter)<br>' +
    '<span class="k">1-4</span> choose in an encounter &nbsp; ' +
    '<span class="k">.</span> wait &nbsp; <span class="k">R</span> new seed';
  // Encounter/outcome take the panel: hide log+controls so the choice
  // (or the report) and the credits line stay on one screen.
  const focus = Boolean(state.encounter || state.over);
  els.log.parentElement.style.display = focus ? "none" : "block";
  els.controls.style.display = focus ? "none" : "block";
  renderEncounter(state, els);
  renderOutcome(state, els);
}

function renderEncounter(state, els) {
  if (!state.encounter) { els.enc.style.display = "none"; return; }
  const foe = state.encounter;
  els.enc.style.display = "block";
  els.enc.innerHTML =
    '<div class="lab">ORDINARY ENCOUNTER — your choice, your cost</div>' +
    '<div class="big">A ' + foe.name + " (" + foe.glyph +
    ") blocks the path! HP " + foe.hp + "</div>" +
    encounterChoices(state, foe).map((c) =>
      '<div class="choice"><span class="k">[' + c.key + "] " + c.name +
      "</span> — " + c.detail + "</div>").join("") +
    "<div>Press <b>1-4</b>. Fighting, sneaking, bribing and retreating " +
    "all end differently.</div>";
}
function renderOutcome(state, els) {
  if (!state.over) { els.outcome.style.display = "none"; return; }
  els.outcome.style.display = "block";
  els.outcome.innerHTML =
    '<div class="lab">RUN ENDS — OUTCOME REPORT</div>' +
    '<div class="big">' + (state.won ? "★ VICTORY — THE MOUNTAIN LETS YOU GO"
      : "☠ DEATH ON THE PASS") + "</div>" +
    "<div>" + state.endText + "</div>" +
    "<div>Seed: <b>" + state.seed + "</b> &middot; Quest: <b>" +
    state.quest.title + "</b></div>" +
    "<div>Turns: <b>" + state.turns + "</b> &middot; HP left: <b>" +
    Math.max(0, state.hp) + "/" + state.maxHp + "</b> &middot; Rations: <b>" +
    state.rations + "</b></div>" +
    "<div>Encounters faced: <b>" + state.encounters +
    "</b> &middot; Gear used: <b>" +
    ([...state.gearUsed].join(", ") || "none") + "</b></div>" +
    "<div>Objective carried home: <b>" + (state.won ? "YES" : "NO") +
    "</b></div><div>Press <b>R</b> for a new seed, a new quest.</div>";
}
