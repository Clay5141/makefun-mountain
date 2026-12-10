// gear.js — gear found in the pass gates danger and shapes every choice.
export const GEAR = [
  {
    id: "rope", glyph: "r", name: "Rope", region: 2,
    use: "scree (:) safe; sneak on ledges",
  },
  {
    id: "lantern", glyph: "l", name: "Lantern", region: 4,
    use: "dark cave (5) safe; sneak in shadow",
  },
  {
    id: "ward", glyph: "+", name: "Ward-Charm", region: 6,
    use: "curse-mist (~) harmless; calms shades",
  },
  {
    id: "spear", glyph: "/", name: "Spear", region: 7,
    use: "fight at reach, far less damage",
  },
];
export function gearById(id) {
  return GEAR.find((g) => g.id === id);
}
export function gearSummary(carried) {
  return GEAR.map((g) =>
    (carried.has(g.id) ? "[x] " : "[ ] ") + g.glyph + " " + g.name +
    " — " + g.use).join("\n");
}
