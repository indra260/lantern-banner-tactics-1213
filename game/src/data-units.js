// Unit classes of Lantern Banner: six lantern-bearers the player commands and
// six ash-born kinds the enemy fields. Every class carries one named ability
// with a cooldown, so a turn is a small puzzle of who spends what, where.
export const PLAYER_CLASSES = {
  knight: {
    id: "knight", name: "Banner Knight", bearer: "Mira Vale", glyph: "K",
    hp: 26, atk: 9, def: 4, move: 4, rangeMin: 1, rangeMax: 1, hit: 92,
    color: "#f2b544", trim: "#8a5a17", shape: "banner",
    weapon: "Tide-steel lance",
    ability: { id: "rally", name: "Rally the Banner", cooldown: 3, kind: "self",
      text: "Allies within 2 tiles gain +2 Move and +15 Hit this turn." },
    blurb: "Carries the lit banner. Where Mira stands, the line holds.",
  },
  archer: {
    id: "archer", name: "Lantern Archer", bearer: "Sef Arlo", glyph: "A",
    hp: 18, atk: 8, def: 2, move: 4, rangeMin: 2, rangeMax: 3, hit: 88,
    color: "#7fd1c0", trim: "#1f5c52", shape: "bow",
    weapon: "Glass-tipped bow",
    ability: { id: "flare", name: "Flare Mark", cooldown: 2, kind: "enemy", range: 4,
      text: "Mark an enemy: it loses cover and takes +20 Hit from everyone." },
    blurb: "Shoots by lantern-light; hills stretch Sef's reach by one tile.",
  },
  cleric: {
    id: "cleric", name: "Tide Cleric", bearer: "Wren Oka", glyph: "C",
    hp: 19, atk: 6, def: 3, move: 4, rangeMin: 1, rangeMax: 2, hit: 90,
    color: "#f3e7cf", trim: "#2e8f86", shape: "staff",
    weapon: "Saltwood staff",
    ability: { id: "mend", name: "Mend Lantern", cooldown: 1, kind: "ally", range: 3,
      text: "Restore 9 HP to an ally and cleanse Burning or Rooted." },
    blurb: "Keeps the flames lit and the bearers standing.",
  },
  alchemist: {
    id: "alchemist", name: "Ember Alchemist", bearer: "Piotr Ash", glyph: "E",
    hp: 17, atk: 7, def: 2, move: 4, rangeMin: 2, rangeMax: 3, hit: 85,
    color: "#ff9a5c", trim: "#8a3a17", shape: "flask",
    weapon: "Ember flasks",
    ability: { id: "flask", name: "Ember Flask", cooldown: 2, kind: "tile", range: 3,
      text: "Splash a tile and its neighbours for 6 damage and Burning." },
    blurb: "Piotr bottles the ninth tide's fire. Handle with distance.",
  },
  ranger: {
    id: "ranger", name: "Thorn Ranger", bearer: "Ilya Fen", glyph: "R",
    hp: 20, atk: 8, def: 3, move: 5, rangeMin: 1, rangeMax: 2, hit: 90,
    color: "#a8d97a", trim: "#3d621f", shape: "spear",
    weapon: "Thorn spear",
    ability: { id: "snare", name: "Thorn Snare", cooldown: 2, kind: "enemy", range: 2,
      text: "Root an enemy in place for its next turn and deal 3 damage." },
    blurb: "Fastest feet in the marsh; Ilya decides who gets to move.",
  },
  warden: {
    id: "warden", name: "Stone Warden", bearer: "Bram Holt", glyph: "W",
    hp: 32, atk: 7, def: 6, move: 3, rangeMin: 1, rangeMax: 1, hit: 90,
    color: "#b9c6d6", trim: "#43536b", shape: "shield",
    weapon: "Harbour maul",
    ability: { id: "aegis", name: "Harbour Aegis", cooldown: 3, kind: "ally", range: 2,
      text: "Give an ally (or Bram) a shield that absorbs the next 8 damage." },
    blurb: "A walking breakwater. Enemies break on Bram, not past him.",
  },
};

export const ENEMY_KINDS = {
  imp: {
    id: "imp", name: "Ash Imp", glyph: "i",
    hp: 13, atk: 7, def: 1, move: 5, rangeMin: 1, rangeMax: 1, hit: 86,
    color: "#e07856", trim: "#6e2a18", shape: "horns",
    weapon: "Cinder claws", blurb: "Quick, spiteful, and drawn to bright things.",
  },
  hound: {
    id: "hound", name: "Gloom Hound", glyph: "h",
    hp: 16, atk: 8, def: 2, move: 6, rangeMin: 1, rangeMax: 1, hit: 88,
    color: "#8d7bb8", trim: "#3c2f5e", shape: "hound",
    weapon: "Dusk fangs", blurb: "It hunts by the smell of lamp oil.",
  },
  cinder: {
    id: "cinder", name: "Cinder Archer", glyph: "c",
    hp: 15, atk: 8, def: 2, move: 4, rangeMin: 2, rangeMax: 3, hit: 86,
    color: "#d95f43", trim: "#5e2013", shape: "bow",
    weapon: "Ash bow", blurb: "Its arrows smoulder long after they land.",
  },
  hollow: {
    id: "hollow", name: "Hollow Knight", glyph: "H",
    hp: 26, atk: 9, def: 5, move: 4, rangeMin: 1, rangeMax: 1, hit: 90,
    color: "#6b7a8d", trim: "#232c38", shape: "helm",
    weapon: "Rusted greatblade", blurb: "Armour with nobody left inside to argue.",
  },
  witch: {
    id: "witch", name: "Mire Witch", glyph: "m",
    hp: 16, atk: 9, def: 2, move: 4, rangeMin: 2, rangeMax: 3, hit: 87,
    color: "#5fae8f", trim: "#173d2e", shape: "hat",
    weapon: "Bog hexes", blurb: "Her hexes leave the ground itself unkind.",
  },
  captain: {
    id: "captain", name: "Ashen Captain", glyph: "★",
    hp: 38, atk: 11, def: 5, move: 4, rangeMin: 1, rangeMax: 2, hit: 92,
    color: "#f0d48a", trim: "#7a1f1f", shape: "crown",
    weapon: "Banner-eater blade", blurb: "It collects lit banners. Yours is next.",
  },
};

export const TERRAIN = {
  ".": { id: "plain", name: "Tide flats", cost: 1, def: 0, avoid: 0, pass: true,
    note: "Open ground. No cover." },
  "f": { id: "forest", name: "Lantern pines", cost: 2, def: 1, avoid: 20, pass: true,
    note: "+1 Def, +20 Avoid. Costs 2 Move." },
  "h": { id: "hill", name: "Signal hill", cost: 2, def: 1, avoid: 10, pass: true,
    note: "+1 Def, +10 Avoid, +1 bow range. Costs 2 Move." },
  "w": { id: "water", name: "Ninth-tide water", cost: 99, def: 0, avoid: 0, pass: false,
    note: "Too deep to wade. Blocks movement." },
  "#": { id: "wall", name: "Harbour wall", cost: 99, def: 0, avoid: 0, pass: false,
    note: "Solid stone. Blocks movement." },
  "=": { id: "bridge", name: "Rope bridge", cost: 1, def: 0, avoid: 0, pass: true,
    note: "A bridge over the tide. No cover." },
  "s": { id: "shrine", name: "Tide shrine", cost: 1, def: 1, avoid: 10, pass: true,
    note: "Heals 4 HP at turn start. +1 Def." },
  "e": { id: "ember", name: "Ember bed", cost: 1, def: 0, avoid: 0, pass: true,
    note: "Burns for 3 HP at turn start. Cross quickly." },
};

export function classOf(unit) {
  return unit.side === "player" ? PLAYER_CLASSES[unit.kind] : ENEMY_KINDS[unit.kind];
}

export function allClassNames() {
  return [...Object.values(PLAYER_CLASSES), ...Object.values(ENEMY_KINDS)]
    .map((c) => c.name);
}
