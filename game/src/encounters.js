// encounters.js — every ordinary foe offers a real tactical choice:
// fight, sneak past with gear, bribe with rations, or retreat uphill.
// Each option costs something different and ends the encounter differently.
export function encounterChoices(state, foe) {
  const has = (id) => state.gear.has(id);
  const sneakGear = foe.glyph === "s" && has("ward") ? "ward-charm calm"
    : has("rope") ? "rope-ledge"
    : has("lantern") ? "lantern-shadow" : null;
  return [
    {
      key: "1", name: "FIGHT",
      detail: has("spear")
        ? "Spear reach: you strike first, take ~1-2 dmg. Keeps rations."
        : "Bare hands: take ~3-5 dmg. Keeps rations, clears the path.",
    },
    {
      key: "2", name: "SNEAK PAST",
      detail: sneakGear
        ? "Use " + sneakGear + ": slip by, 0 dmg, foe stays behind you."
        : "No rope/lantern: risky scramble, ~2 dmg and it may follow.",
    },
    {
      key: "3", name: "BRIBE",
      detail: state.rations >= 2
        ? "Pay 2 rations: 0 dmg, foe lets you pass and stays friendly."
        : "Needs 2 rations — you have " + state.rations + ". It will refuse.",
    },
    {
      key: "4", name: "RETREAT TO HIGH GROUND",
      detail: "Fall back 3 tiles uphill: 0 dmg now, but +6 turns and hunger; foe keeps the path.",
    },
  ];
}

// Resolve a chosen option. Mutates state; returns a log line.
export function resolveEncounter(state, foe, choice, rng) {
  const roll = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  state.encounters++;
  if (choice === "1") {
    const dmg = state.gear.has("spear") ? roll(1, 2) : roll(3, 5);
    state.hp -= dmg; state.turns += 2;
    foe.hp = 0;
    state.gearUsed.add(state.gear.has("spear") ? "spear" : "bare hands");
    return "You fight the " + foe.name + " and win, taking " + dmg +
      " dmg. Path cleared, rations kept.";
  }
  if (choice === "2") {
    if (state.gear.has("rope") || state.gear.has("lantern") ||
        (foe.glyph === "s" && state.gear.has("ward"))) {
      state.turns += 1;
      state.gearUsed.add(foe.glyph === "s" && state.gear.has("ward")
        ? "ward-charm" : state.gear.has("rope") ? "rope" : "lantern");
      state.player.x = foe.x; state.player.y = foe.y;
      return "You sneak past the " + foe.name + " unseen. 0 dmg — but it still lurks behind you.";
    }
    const dmg = roll(2, 3);
    state.hp -= dmg; state.turns += 2;
    state.player.x = foe.x; state.player.y = foe.y;
    return "No gear to hide with: you scramble past the " + foe.name +
      ", taking " + dmg + " dmg.";
  }
  if (choice === "3") {
    if (state.rations >= 2) {
      state.rations -= 2; state.turns += 1;
      state.player.x = foe.x; state.player.y = foe.y;
      return "You bribe the " + foe.name + " with 2 rations. 0 dmg, safe passage — food is thinner now.";
    }
    const dmg = roll(2, 4);
    state.hp -= dmg; state.turns += 2;
    return "The " + foe.name + " refuses your empty hands and mauls you for " + dmg + " dmg!";
  }
  state.turns += 6;
  state.rations = Math.max(0, state.rations - 1);
  state.player.x = Math.max(1, state.player.x - 3);
  return "You retreat to high ground: 0 dmg, but +6 turns, -1 ration, and the " +
    foe.name + " still holds the path.";
}
