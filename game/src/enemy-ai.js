// The ash-born brain: every enemy scores every tile it can reach against
// every lantern-bearer it could strike from there, then takes the best line.
// Kills outrank damage, cover outranks exposure, and the Cleric is worth
// hunting — the AI plays the same forecast maths the player reads.
import { moveRange, attackTiles, terrainAt, manhattan, unitAt, key, inBoard }
  from "./pathfinding.js";
import { forecast } from "./rules-combat.js";

// True walking distance to the nearest foe, through bridges and around
// walls, so the ash-born cross the harbour instead of hugging its wall.
export function distanceField(state, foes) {
  const dist = new Map();
  const queue = [];
  for (const foe of foes) { dist.set(key(foe.x, foe.y), 0); queue.push(foe); }
  while (queue.length) {
    const cur = queue.shift();
    const d = dist.get(key(cur.x, cur.y));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBoard(nx, ny) || dist.has(key(nx, ny))) continue;
      if (!terrainAt(state, nx, ny).pass) continue;
      dist.set(key(nx, ny), d + 1);
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

function targetValue(target) {
  let v = 0;
  if (target.kind === "cleric") v += 26;      // silence the healer first
  if (target.kind === "knight") v += 18;      // the banner matters
  if (target.kind === "alchemist") v += 12;  // splash hurts groups
  v += (1 - target.hp / target.maxHp) * 22;   // finish the wounded
  return v;
}

function tileSafety(state, unit, x, y) {
  const terr = terrainAt(state, x, y);
  let s = terr.def * 7 + terr.avoid * 0.35;
  if (terr.id === "ember") s -= 30;
  if (terr.id === "shrine") s += 8;
  // Standing where three lantern-bearers can answer is a poor bargain.
  for (const foe of state.units) {
    if (foe.side !== "player" || foe.hp <= 0) continue;
    const d = Math.abs(foe.x - x) + Math.abs(foe.y - y);
    if (d <= foe.move + foe.rangeMax) s -= 5;
    if (d === 1 && foe.atk >= 8) s -= 4;
  }
  return s;
}

export function planEnemyTurn(state, unit) {
  const foes = state.units.filter((u) => u.side === "player" && u.hp > 0);
  if (!foes.length) return { type: "wait" };
  const range = moveRange(state, unit);
  const field = distanceField(state, foes);
  let best = null;
  for (const tile of range.tiles) {
    const safety = tileSafety(state, unit, tile.x, tile.y);
    const reach = attackTiles(state, unit, tile.x, tile.y);
    let struck = false;
    for (const foe of foes) {
      if (!reach.some((t) => t.x === foe.x && t.y === foe.y)) continue;
      struck = true;
      const f = forecast(state, unit, foe, tile.x, tile.y);
      const expected = f.damage * (f.hit / 100);
      let score = expected * 6 + targetValue(foe) + safety;
      if (f.lethal) score += 90;
      if (f.counter > 0) score -= f.counter * 2.2;
      if (foe.status.shield > 0) score -= 10;
      score -= tile.cost * 0.4;
      if (!best || score > best.score) {
        best = { type: "attack", moveTo: tile, target: foe, score, forecast: f };
      }
    }
    if (!struck) {
      // No strike from here: advance toward the nearest bearer, preferring
      // cover on the way, so the enemy force visibly closes the distance.
      const nearest = field.get(key(tile.x, tile.y)) ?? 99;
      const score = -nearest * 9 + safety - tile.cost * 0.3;
      if (!best || score > best.score) {
        best = { type: "advance", moveTo: tile, target: null, score };
      }
    }
  }
  if (!best) return { type: "wait" };
  if (best.moveTo.x === unit.x && best.moveTo.y === unit.y && best.type === "advance") {
    return { type: "wait", moveTo: best.moveTo };
  }
  const occupant = unitAt(state, best.moveTo.x, best.moveTo.y);
  if (occupant && occupant !== unit) return { type: "wait" };
  return best;
}

// A one-line read of the enemy plan for the battle log, so its intent is
// legible instead of mysterious.
export function describePlan(unit, plan) {
  if (plan.type === "attack") {
    return unit.name + " hunts " + plan.target.name
      + " (" + plan.forecast.damage + " dmg, " + plan.forecast.hit + "%).";
  }
  if (plan.type === "advance") return unit.name + " advances through the tide.";
  return unit.name + " waits in the gloom.";
}

export function nearestFoe(state, unit) {
  const foes = state.units.filter((u) => u.side !== unit.side && u.hp > 0);
  foes.sort((a, b) => manhattan(a, unit) - manhattan(b, unit));
  return foes[0] || null;
}
