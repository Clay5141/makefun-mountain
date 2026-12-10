// input.js — keyboard turns only: arrows/WASD move, 1-4 choose, R restart.
export const MOVES = {
  ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0], // vi keys too
};
export function bindKeys(handler) {
  window.addEventListener("keydown", (ev) => {
    if (MOVES[ev.key] || "1234.rR".includes(ev.key)) ev.preventDefault();
    handler(ev.key);
  });
}
