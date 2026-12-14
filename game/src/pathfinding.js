// Grid movement: Dijkstra over terrain costs gives the blue move range, and
// the parent links give the exact path the unit walks, tile by tile.
import { BOARD_W, BOARD_H } from "./data-maps.js";
import { TERRAIN } from "./data-units.js";

export const key = (x, y) => x + "," + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function terrainAt(state, x, y) {
  if (!inBoard(x, y)) return TERRAIN["#"];
  return TERRAIN[state.rows[y][x]] || TERRAIN["."];
}

export function unitAt(state, x, y) {
  return state.units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Reachable tiles for a unit, honouring terrain cost, blocking bodies, and
// Rooted (no movement at all). Allies may be passed through, never stopped on.
export function moveRange(state, unit, bonusMove = 0) {
  const budget = unit.status.rooted > 0 ? 0 : unit.move + bonusMove;
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const parent = new Map();
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > dist.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBoard(nx, ny)) continue;
      const terr = terrainAt(state, nx, ny);
      if (!terr.pass) continue;
      const blocker = unitAt(state, nx, ny);
      if (blocker && blocker.side !== unit.side) continue;
      const next = cur.cost + terr.cost;
      if (next > budget) continue;
      if (next < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), next);
        parent.set(key(nx, ny), key(cur.x, cur.y));
        queue.push({ x: nx, y: ny, cost: next });
      }
    }
  }
  const tiles = [];
  for (const [k, cost] of dist) {
    const [x, y] = k.split(",").map(Number);
    const occupant = unitAt(state, x, y);
    if (occupant && occupant !== unit) continue;
    tiles.push({ x, y, cost });
  }
  return { tiles, dist, parent };
}

export function pathTo(range, unit, x, y) {
  const path = [];
  let k = key(x, y);
  const start = key(unit.x, unit.y);
  let guard = 0;
  while (k !== start && guard++ < 64) {
    const [px, py] = k.split(",").map(Number);
    path.unshift({ x: px, y: py });
    k = range.parent.get(k);
    if (!k) return [];
  }
  return path;
}

// Tiles a unit could strike from a given tile: a diamond ring between its
// minimum and maximum range. Hills stretch bows and flasks by one.
export function attackTiles(state, unit, fromX = unit.x, fromY = unit.y) {
  const onHill = terrainAt(state, fromX, fromY).id === "hill";
  const max = unit.rangeMax + (onHill && unit.rangeMax >= 2 ? 1 : 0);
  const tiles = [];
  for (let y = 0; y < BOARD_H; y++) {
    for (let x = 0; x < BOARD_W; x++) {
      const d = Math.abs(x - fromX) + Math.abs(y - fromY);
      if (d >= unit.rangeMin && d <= max) tiles.push({ x, y });
    }
  }
  return tiles;
}

export function canHitFrom(state, unit, fromX, fromY, target) {
  return attackTiles(state, unit, fromX, fromY)
    .some((t) => t.x === target.x && t.y === target.y);
}

// Every enemy a unit could attack after moving anywhere in its move range.
export function threatTiles(state, unit) {
  const seen = new Set();
  const out = [];
  for (const t of moveRange(state, unit).tiles) {
    for (const a of attackTiles(state, unit, t.x, t.y)) {
      const k = key(a.x, a.y);
      if (!seen.has(k)) { seen.add(k); out.push(a); }
    }
  }
  return out;
}
