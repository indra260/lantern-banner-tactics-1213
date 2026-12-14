// Combat maths, kept pure and seeded so a forecast always matches the blow
// that follows it: damage, hit chance, cover, counters, and status ticks.
import { classOf } from "./data-units.js";
import { terrainAt, manhattan } from "./pathfinding.js";

// Small deterministic RNG (mulberry32): same seed, same battle, every run.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function coverOf(state, unit) {
  if (unit.status.marked > 0) return { def: 0, avoid: 0, name: "Flare-marked: no cover" };
  const terr = terrainAt(state, unit.x, unit.y);
  return { def: terr.def, avoid: terr.avoid, name: terr.name };
}

// The forecast panel and the resolver share this one function, so the numbers
// a player reads before committing are the numbers the game rolls against.
export function forecast(state, attacker, defender, fromX = attacker.x, fromY = attacker.y) {
  const cover = coverOf(state, defender);
  const hillBonus = terrainAt(state, fromX, fromY).id === "hill" ? 1 : 0;
  const rallyHit = attacker.status.rallied > 0 ? 15 : 0;
  const markHit = defender.status.marked > 0 ? 20 : 0;
  const damage = Math.max(1, attacker.atk + hillBonus - defender.def - cover.def);
  const hit = clamp(attacker.hit + rallyHit + markHit - cover.avoid, 35, 100);
  const crit = clamp(5 + (attacker.kind === "ranger" ? 10 : 0)
    + (defender.status.marked > 0 ? 10 : 0), 0, 40);
  const dist = Math.abs(defender.x - fromX) + Math.abs(defender.y - fromY);
  const counter = defender.hp > 0 && dist >= defender.rangeMin && dist <= defender.rangeMax
    ? Math.max(1, defender.atk - attacker.def
        - (terrainAt(state, fromX, fromY).def || 0))
    : 0;
  const reasons = [];
  if (cover.avoid) reasons.push(cover.name + " −" + cover.avoid + " Hit");
  if (markHit) reasons.push("Flare mark +20 Hit");
  if (rallyHit) reasons.push("Rallied +15 Hit");
  if (hillBonus) reasons.push("High ground +1 damage");
  if (defender.status.shield > 0) reasons.push("Shield absorbs " + defender.status.shield);
  return { damage, hit, crit, counter, cover, reasons,
    lethal: damage >= defender.hp + defender.status.shield };
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// Apply damage through a shield first; returns what actually landed.
export function dealDamage(unit, amount) {
  let left = amount;
  if (unit.status.shield > 0) {
    const absorbed = Math.min(unit.status.shield, left);
    unit.status.shield -= absorbed;
    left -= absorbed;
  }
  unit.hp = Math.max(0, unit.hp - left);
  return left;
}

// Resolve one strike. Returns a log-ready result; the caller animates it.
export function resolveStrike(state, attacker, defender, rng) {
  const f = forecast(state, attacker, defender);
  const roll = Math.floor(rng() * 100);
  if (roll >= f.hit) {
    return { hit: false, damage: 0, crit: false, forecast: f,
      why: f.cover.avoid ? "cover in the " + f.cover.name.toLowerCase() : "a clean dodge" };
  }
  const crit = Math.floor(rng() * 100) < f.crit;
  const raw = crit ? Math.round(f.damage * 1.6) : f.damage;
  const dealt = dealDamage(defender, raw);
  return { hit: true, damage: dealt, crit, forecast: f,
    why: crit ? "a critical strike" : "a solid hit" };
}

// Turn-start ticks: shrines mend, ember beds burn, burning units smoulder.
export function tickTileEffects(state, unit, boons) {
  const events = [];
  if (unit.hp <= 0) return events;
  const terr = terrainAt(state, unit.x, unit.y);
  if (terr.id === "shrine" && unit.hp < unit.maxHp) {
    const heal = Math.min(boons.includes("tide") ? 8 : 4, unit.maxHp - unit.hp);
    unit.hp += heal;
    events.push(unit.name + " rests at the shrine (+" + heal + " HP).");
  }
  if (terr.id === "ember") {
    dealDamage(unit, 3);
    events.push(unit.name + " stands in embers (−3 HP).");
  }
  if (unit.status.burning > 0 && unit.hp > 0) {
    dealDamage(unit, 3);
    events.push(unit.name + " burns (−3 HP).");
  }
  return events;
}

export function decayStatuses(unit) {
  for (const k of ["marked", "rooted", "burning", "rallied"]) {
    if (unit.status[k] > 0) unit.status[k] -= 1;
  }
  if (unit.cooldown > 0) unit.cooldown -= 1;
}

export function statusLabels(unit) {
  const out = [];
  if (unit.status.marked > 0) out.push("Marked");
  if (unit.status.rooted > 0) out.push("Rooted");
  if (unit.status.burning > 0) out.push("Burning");
  if (unit.status.rallied > 0) out.push("Rallied");
  if (unit.status.shield > 0) out.push("Shield " + unit.status.shield);
  return out;
}

export function unitTitle(unit) {
  const c = classOf(unit);
  return unit.side === "player" ? c.bearer + " · " + c.name : c.name;
}

export function distanceLabel(a, b) {
  return manhattan(a, b) + (manhattan(a, b) === 1 ? " tile" : " tiles");
}
