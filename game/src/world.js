// world.js — seeded nine-region mountain pass: terrain, paths, hazards,
// gear, foes, and how the pass changes on the return journey.
import { makeRng, randInt, pick } from "./rng.js";
import { GEAR } from "./gear.js";

export const W = 54, H = 33, RW = 18, RH = 11;
const ORDER = [[7, 8, 9], [6, 5, 4], [1, 2, 3]];
export const REGION_NAMES = {
  1: "Trailhead Pines", 2: "Toll Bridge", 3: "Scree Slope",
  4: "Goat Ledges", 5: "Dark Cave", 6: "Ward Shrine",
  7: "Curse Mist", 8: "Beast Rocks", 9: "Summit Shrine",
};
export function regionAt(x, y) {
  const col = Math.min(2, Math.floor(x / RW));
  const row = Math.min(2, Math.floor(y / RH));
  return ORDER[row][col];
}
export function regionCenter(n) {
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 3; col++)
      if (ORDER[row][col] === n)
        return { x: col * RW + 9, y: row * RH + 5 };
  return { x: 9, y: 27 };
}
// Ground themes only: '.' is reserved for the carved path, '*' for the
// objective and '+' for the ward-charm, so each glyph means one thing.
const THEMES = {
  1: [",", ",", "T", ","], 2: [",", ",", "T", "="],
  3: [":", ",", "^", ","], 4: ["^", ",", ",", "#"],
  5: ["#", ",", ",", "#"], 6: [",", ",", "T", ","],
  7: ["~", ",", "^", ","], 8: ["#", "^", ",", ","],
  9: ["^", ",", ",", "^"],
};

export function generateWorld(seed) {
  const rng = makeRng(seed * 2654435761);
  const grid = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) {
      const theme = THEMES[regionAt(x, y)];
      row.push(pick(rng, theme));
    }
    grid.push(row);
  }
  // Border of peaks so the pass reads as one mountain bowl.
  for (let x = 0; x < W; x++) { grid[0][x] = "^"; grid[H - 1][x] = "^"; }
  for (let y = 0; y < H; y++) { grid[y][0] = "^"; grid[y][W - 1] = "^"; }
  // Carve a two-wide path through region centres 1..9 (all connected).
  const carve = (x, y) => {
    if (x > 0 && y > 0 && x < W - 1 && y < H - 1) grid[y][x] = ".";
  };
  for (let n = 1; n < 9; n++) {
    let { x, y } = regionCenter(n);
    const t = regionCenter(n + 1);
    while (x !== t.x) { carve(x, y); carve(x, y + 1); x += Math.sign(t.x - x); }
    while (y !== t.y) { carve(x, y); carve(x + 1, y); y += Math.sign(t.y - y); }
    carve(x, y); carve(x, y + 1);
  }
  // Hazard bands sit ON the path: gear, or pay in blood.
  const band = (region, glyph) => {
    const c = regionCenter(region);
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -1; dx <= 1; dx++) grid[c.y + dy][c.x + dx] = glyph;
  };
  band(3, ":"); // scree — rope gates it
  band(7, "~"); // curse-mist — ward-charm gates it
  const items = [];
  for (const g of GEAR) {
    const c = regionCenter(g.region);
    items.push({ kind: "gear", id: g.id, glyph: g.glyph,
      x: c.x - 3, y: c.y - 2 });
    grid[c.y - 2][c.x - 3] = ".";
  }
  for (const n of [1, 4, 6, 8]) {
    const c = regionCenter(n);
    items.push({ kind: "rations", glyph: "%", x: c.x + 3, y: c.y + 2 });
    items.push({ kind: "herb", glyph: "h", x: c.x + 4, y: c.y - 2 });
  }
  const foes = [
    { glyph: "g", name: "toll-goblin", hp: 6, ...offset(2, 2, 0) },
    { glyph: "w", name: "pass-wolf", hp: 7, ...offset(4, 0, 1) },
    { glyph: "g", name: "bridge-robber", hp: 8, ...offset(6, 2, 0) },
    { glyph: "s", name: "mist-shade", hp: 8, ...offset(7, 3, 0) },
    { glyph: "B", name: "beast-guard", hp: 11, ...offset(8, 1, 0) },
  ];
  function offset(n, dx, dy) {
    const c = regionCenter(n);
    return { x: c.x + dx, y: c.y + dy };
  }
  const start = regionCenter(1), summit = regionCenter(9);
  grid[start.y][start.x - 4] = "E";
  grid[summit.y][summit.x] = "*";
  return { grid, items, foes, rng,
    start: { x: start.x - 2, y: start.y },
    exit: { x: start.x - 4, y: start.y },
    objective: { x: summit.x, y: summit.y } };
}

export const WALLS = new Set(["^", "#", "T", "X"]);
export function isWalkable(world, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return false;
  return !WALLS.has(world.grid[y][x]);
}
// Taking the objective changes the pass: storm, rockfall sealing the old
// cave road, a goat-track detour torn open, and fresh storm-foes.
export function changePassForReturn(world, state) {
  state.storm = true;
  const cave = regionCenter(5);
  for (let dy = -3; dy <= 3; dy++)
    for (let dx = 5; dx <= 7; dx++)
      world.grid[cave.y + dy][cave.x + dx] = "X"; // rockfall
  for (let x = cave.x - 8; x <= cave.x + 9; x++)
    world.grid[cave.y + 4][x] = "."; // goat-track detour south
  for (let y = cave.y; y <= cave.y + 4; y++) {
    world.grid[y][cave.x - 8] = ".";
    world.grid[y][cave.x + 9] = ".";
  }
  for (const n of [8, 6, 4, 2]) {
    const c = regionCenter(n);
    world.foes.push({ glyph: "W", name: "storm-wolf", hp: 8,
      x: c.x - 2, y: c.y + 1 });
  }
  for (let i = 0; i < 40; i++) {
    const x = randInt(world.rng, 2, W - 3);
    const y = randInt(world.rng, 2, H - 3);
    if (world.grid[y][x] === ",") world.grid[y][x] = "~";
  }
  return "STORM! Rockfall (X) seals the old cave road — take the goat-track detour. Storm-wolves (W) hunt the pass now.";
}
export function regionLabel(state, n) {
  return (state.storm ? "Storm-" : "") + REGION_NAMES[n];
}
