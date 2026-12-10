// quest.js — the seed picks exactly one of three quests, with a true clue.
export const QUESTS = [
  {
    id: "relic",
    title: "RECOVER THE RELIC",
    goal: "Take the Sun Relic (*) in Region 9, then return to the trailhead E.",
    clue: "TRUE CLUE: the Sun Relic (*) waits in Region 9, past Beast Rocks. Ward-charm turns curse-mist aside.",
    objectiveGlyph: "*",
    objectiveName: "Sun Relic",
    doneText: "You lift the Sun Relic. The mountain answers with a storm.",
  },
  {
    id: "curse",
    title: "BREAK THE CURSE",
    goal: "Reach the curse stone (*) in Region 9 and break it, then return to E.",
    clue: "TRUE CLUE: the curse stone (*) truly stands in Region 9. Without the ward-charm its mist bites every step.",
    objectiveGlyph: "*",
    objectiveName: "broken curse stone",
    doneText: "The curse stone cracks. Cold mist pours down the pass.",
  },
  {
    id: "beast",
    title: "DRIVE OUT THE BEAST",
    goal: "Drive the pass-beast (*) from Region 9, then return to the trailhead E.",
    clue: "TRUE CLUE: the pass-beast (*) truly lairs in Region 9. A spear makes it think twice; bare hands do not.",
    objectiveGlyph: "*",
    objectiveName: "beast's torn banner",
    doneText: "The beast flees over the ridge. Thunder rolls after it.",
  },
];
export function questForSeed(seed) {
  return QUESTS[Math.abs(seed) % QUESTS.length];
}
