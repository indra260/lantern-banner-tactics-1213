// Board rendering: tide flats, lantern pines, signal hills and ember beds,
// with unit silhouettes distinct enough to read at contact-sheet size.
import { BOARD_W, BOARD_H } from "./data-maps.js";
import { classOf } from "./data-units.js";
import { terrainAt } from "./pathfinding.js";

export const LAYOUT = {
  width: 1280, height: 720,
  boardX: 24, boardY: 92, tile: 62,
  panelX: 792, panelW: 464,
};
export const boardW = () => BOARD_W * LAYOUT.tile;
export const boardH = () => BOARD_H * LAYOUT.tile;
export const tileCenter = (x, y) => ({
  x: LAYOUT.boardX + x * LAYOUT.tile + LAYOUT.tile / 2,
  y: LAYOUT.boardY + y * LAYOUT.tile + LAYOUT.tile / 2,
});
export function tileAtPixel(px, py) {
  const x = Math.floor((px - LAYOUT.boardX) / LAYOUT.tile);
  const y = Math.floor((py - LAYOUT.boardY) / LAYOUT.tile);
  return x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H ? { x, y } : null;
}

// Deterministic scatter so a tile looks the same on every frame and run.
function scatter(x, y, n) {
  let s = (x * 73856093) ^ (y * 19349663) ^ (n * 83492791);
  s = Math.imul(s ^ (s >>> 13), 1274126177);
  return ((s ^ (s >>> 16)) >>> 0) / 4294967296;
}

const TILE_FILL = {
  plain: ["#274b52", "#23434b"], forest: ["#1e4234", "#1a3a2e"],
  hill: ["#5c5a3d", "#524f35"], water: ["#173d5e", "#143653"],
  wall: ["#4a4f5c", "#414654"], bridge: ["#6e5233", "#634a2d"],
  shrine: ["#2c5a58", "#27504e"], ember: ["#4a2a20", "#42251c"],
};

function drawTile(ctx, state, x, y) {
  const t = LAYOUT.tile;
  const px = LAYOUT.boardX + x * t, py = LAYOUT.boardY + y * t;
  const terr = terrainAt(state, x, y);
  const fills = TILE_FILL[terr.id] || TILE_FILL.plain;
  ctx.fillStyle = fills[(x + y) % 2];
  ctx.fillRect(px, py, t, t);
  ctx.strokeStyle = "rgba(10,18,26,0.55)";
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, t - 1, t - 1);
  if (terr.id === "water") {
    ctx.strokeStyle = "rgba(127,209,192,0.5)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const wy = py + 18 + i * 24 + scatter(x, y, i) * 6;
      ctx.beginPath();
      ctx.moveTo(px + 8, wy);
      ctx.quadraticCurveTo(px + t / 2, wy - 6, px + t - 8, wy);
      ctx.stroke();
    }
  } else if (terr.id === "forest") {
    for (let i = 0; i < 3; i++) {
      const tx = px + 14 + scatter(x, y, i) * (t - 28);
      const ty = py + 16 + scatter(y, x, i + 4) * (t - 26);
      ctx.fillStyle = "#123528";
      ctx.beginPath();
      ctx.moveTo(tx, ty - 15); ctx.lineTo(tx - 10, ty + 9); ctx.lineTo(tx + 10, ty + 9);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(242,181,68,0.85)";
      ctx.beginPath(); ctx.arc(tx, ty - 3, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (terr.id === "hill") {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.moveTo(px + 6, py + t - 10); ctx.lineTo(px + t / 2, py + 12);
    ctx.lineTo(px + t - 6, py + t - 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#f2b544"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + t / 2, py + 12); ctx.lineTo(px + t / 2, py + 26);
    ctx.lineTo(px + t / 2 + 11, py + 19); ctx.lineTo(px + t / 2, py + 26);
    ctx.stroke();
  } else if (terr.id === "wall") {
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(px + 4, py + 10, t - 8, 12);
    ctx.fillRect(px + 4, py + 34, t - 8, 12);
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    ctx.fillRect(px + 4, py + 10, t - 8, 3);
    ctx.fillRect(px + 4, py + 34, t - 8, 3);
  } else if (terr.id === "bridge") {
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 6 + i * 14, py + 6, 3, t - 12);
    ctx.strokeStyle = "#c9a15c"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px, py + 9); ctx.lineTo(px + t, py + 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px, py + t - 9); ctx.lineTo(px + t, py + t - 9); ctx.stroke();
  } else if (terr.id === "shrine") {
    const c = tileCenter(x, y);
    ctx.strokeStyle = "rgba(127,209,192,0.8)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(c.x, c.y, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#f2b544";
    ctx.beginPath(); ctx.arc(c.x, c.y - 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(c.x - 2, c.y + 2, 4, 12);
  } else if (terr.id === "ember") {
    for (let i = 0; i < 6; i++) {
      const ex = px + 9 + scatter(x, y, i) * (t - 18);
      const ey = py + 10 + scatter(y, x, i + 9) * (t - 20);
      ctx.fillStyle = i % 2 ? "#ff9a5c" : "#d95f43";
      ctx.beginPath(); ctx.arc(ex, ey, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(px + 8 + scatter(x, y, i) * (t - 18),
        py + 10 + scatter(y, x, i + 2) * (t - 20), 5, 2);
    }
  }
}

function overlayTile(ctx, x, y, fill, stroke) {
  const t = LAYOUT.tile;
  const px = LAYOUT.boardX + x * t, py = LAYOUT.boardY + y * t;
  ctx.fillStyle = fill;
  ctx.fillRect(px + 2, py + 2, t - 4, t - 4);
  if (stroke) {
    ctx.strokeStyle = stroke; ctx.lineWidth = 2;
    ctx.strokeRect(px + 3, py + 3, t - 6, t - 6);
  }
}

export function drawBoard(ctx, state) {
  // Frame and tide glow behind the grid.
  ctx.fillStyle = "#0a141f";
  ctx.fillRect(LAYOUT.boardX - 8, LAYOUT.boardY - 8, boardW() + 16, boardH() + 16);
  ctx.strokeStyle = "#8a5a17"; ctx.lineWidth = 2;
  ctx.strokeRect(LAYOUT.boardX - 8, LAYOUT.boardY - 8, boardW() + 16, boardH() + 16);
  for (let y = 0; y < BOARD_H; y++)
    for (let x = 0; x < BOARD_W; x++) drawTile(ctx, state, x, y);

  for (const t of state.moveTiles || [])
    overlayTile(ctx, t.x, t.y, "rgba(84,160,255,0.34)", "rgba(160,205,255,0.75)");
  for (const t of state.attackTiles || [])
    overlayTile(ctx, t.x, t.y, "rgba(217,95,67,0.20)", "rgba(255,122,89,0.85)");
  for (const t of state.abilityTiles || [])
    overlayTile(ctx, t.x, t.y, "rgba(242,181,68,0.26)", "rgba(242,181,68,0.9)");
  for (const t of state.splashTiles || [])
    overlayTile(ctx, t.x, t.y, "rgba(255,154,92,0.42)", "#ffb37a");

  if (state.pathPreview?.length) {
    ctx.fillStyle = "#ffe9b0";
    for (const p of state.pathPreview) {
      const c = tileCenter(p.x, p.y);
      ctx.beginPath(); ctx.arc(c.x, c.y, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (state.hover) overlayTile(ctx, state.hover.x, state.hover.y,
    "rgba(255,255,255,0.10)", "rgba(255,255,255,0.85)");
  if (state.cursor && state.screen === "battle") {
    const t = LAYOUT.tile;
    ctx.strokeStyle = "#ffe9b0"; ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(LAYOUT.boardX + state.cursor.x * t + 1,
      LAYOUT.boardY + state.cursor.y * t + 1, t - 2, t - 2);
    ctx.setLineDash([]);
  }
  const sorted = [...state.units].filter((u) => u.hp > 0)
    .sort((a, b) => a.y - b.y);
  for (const unit of sorted) drawUnit(ctx, state, unit);
  drawFloaters(ctx, state);
}

function drawUnit(ctx, state, unit) {
  const c = tileCenter(unit.x, unit.y);
  const cls = classOf(unit);
  const player = unit.side === "player";
  const acted = player && unit.acted && state.phase === "player";
  ctx.save();
  if (acted) ctx.globalAlpha = 0.55;
  // Ground shadow and side ring: teal lanterns versus ember ash.
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 20, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = player ? "#2e8f86" : "#d95f43";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 19, 20, 7, 0, 0, Math.PI * 2); ctx.stroke();
  if (state.selectedId === unit.id) {
    ctx.strokeStyle = "#ffe9b0"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(c.x, c.y - 2, 27, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffe9b0";
    ctx.beginPath();
    ctx.moveTo(c.x - 7, c.y - 42); ctx.lineTo(c.x + 7, c.y - 42); ctx.lineTo(c.x, c.y - 33);
    ctx.closePath(); ctx.fill();
  }
  drawSilhouette(ctx, cls.shape, c.x, c.y, cls.color, cls.trim, player);
  // Class glyph chip.
  ctx.fillStyle = player ? "#123a3a" : "#3d1a12";
  ctx.beginPath(); ctx.arc(c.x + 17, c.y - 17, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = cls.color; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = "#fff7e0";
  ctx.font = "bold 11px Georgia, serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(cls.glyph, c.x + 17, c.y - 16);
  // HP bar with numbers, readable when the sheet shrinks.
  const w = 44, frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = "rgba(6,12,18,0.85)";
  ctx.fillRect(c.x - w / 2 - 1, c.y + 23, w + 2, 9);
  ctx.fillStyle = frac > 0.5 ? "#7fd17a" : frac > 0.28 ? "#f2b544" : "#e05a4a";
  ctx.fillRect(c.x - w / 2, c.y + 24, w * frac, 7);
  ctx.fillStyle = "#fff7e0";
  ctx.font = "bold 9px Georgia, serif";
  ctx.fillText(unit.hp + "/" + unit.maxHp, c.x, c.y + 28);
  drawStatusPips(ctx, unit, c.x, c.y);
  ctx.restore();
}

function drawStatusPips(ctx, unit, cx, cy) {
  const pips = [];
  if (unit.status.marked > 0) pips.push(["◎", "#ffe9b0"]);
  if (unit.status.rooted > 0) pips.push(["✿", "#a8d97a"]);
  if (unit.status.burning > 0) pips.push(["♨", "#ff9a5c"]);
  if (unit.status.shield > 0) pips.push(["⛨", "#b9d6f2"]);
  if (unit.status.rallied > 0) pips.push(["▲", "#f2b544"]);
  pips.forEach(([g, col], i) => {
    ctx.fillStyle = col;
    ctx.font = "bold 12px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(g, cx - 20 + i * 11, cy - 24);
  });
}

// One silhouette per shape so classes differ in outline, not just colour.
function drawSilhouette(ctx, shape, x, y, color, trim, player) {
  ctx.lineJoin = "round";
  // Cloak body shared by all, then the class prop on top.
  ctx.fillStyle = color;
  ctx.strokeStyle = trim; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 13, y + 19);
  ctx.quadraticCurveTo(x - 15, y - 6, x - 6, y - 14);
  ctx.lineTo(x + 6, y - 14);
  ctx.quadraticCurveTo(x + 15, y - 6, x + 13, y + 19);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Belt and lantern glow: bearers carry light, ash-born carry none.
  ctx.fillStyle = trim;
  ctx.fillRect(x - 11, y + 6, 22, 4);
  if (player) {
    const glow = ctx.createRadialGradient(x - 14, y - 8, 1, x - 14, y - 8, 17);
    glow.addColorStop(0, "rgba(255,233,176,0.75)");
    glow.addColorStop(1, "rgba(255,233,176,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x - 14, y - 8, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffe9b0";
    ctx.beginPath(); ctx.arc(x - 14, y - 8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = trim; ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 17.5, y - 13.5, 7, 10);
  }
  ctx.fillStyle = player ? "#f3d9b0" : "#2a2f3a";
  ctx.beginPath(); ctx.arc(x, y - 17, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = trim; ctx.stroke();
  ctx.strokeStyle = trim; ctx.fillStyle = trim; ctx.lineWidth = 3;
  if (shape === "banner") {
    ctx.beginPath(); ctx.moveTo(x + 12, y + 16); ctx.lineTo(x + 12, y - 34); ctx.stroke();
    ctx.fillStyle = "#f2b544";
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 34); ctx.lineTo(x + 30, y - 28); ctx.lineTo(x + 12, y - 20);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x - 14, y - 8, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffe9b0"; ctx.fill();
  } else if (shape === "bow") {
    ctx.beginPath(); ctx.arc(x + 13, y - 2, 16, -1.25, 1.25); ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 13 + 16 * Math.cos(-1.25), y - 2 + 16 * Math.sin(-1.25));
    ctx.lineTo(x + 13 + 16 * Math.cos(1.25), y - 2 + 16 * Math.sin(1.25));
    ctx.stroke();
  } else if (shape === "staff" || shape === "hat") {
    ctx.beginPath(); ctx.moveTo(x + 13, y + 18); ctx.lineTo(x + 16, y - 26); ctx.stroke();
    ctx.fillStyle = "#ffe9b0";
    ctx.beginPath(); ctx.arc(x + 16, y - 29, 5.5, 0, Math.PI * 2); ctx.fill();
    if (shape === "hat") {
      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.moveTo(x - 12, y - 21); ctx.lineTo(x + 12, y - 21); ctx.lineTo(x + 2, y - 38);
      ctx.closePath(); ctx.fill();
    }
  } else if (shape === "flask") {
    ctx.fillStyle = "#ff9a5c";
    ctx.beginPath(); ctx.arc(x + 15, y + 2, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = trim; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillRect(x + 12, y - 12, 6, 7);
  } else if (shape === "spear") {
    ctx.beginPath(); ctx.moveTo(x + 8, y + 18); ctx.lineTo(x + 22, y - 28); ctx.stroke();
    ctx.fillStyle = "#d9e8c8";
    ctx.beginPath();
    ctx.moveTo(x + 22, y - 34); ctx.lineTo(x + 18, y - 24); ctx.lineTo(x + 26, y - 25);
    ctx.closePath(); ctx.fill();
  } else if (shape === "shield" || shape === "helm") {
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 12); ctx.lineTo(x + 16, y - 12); ctx.lineTo(x + 16, y + 6);
    ctx.quadraticCurveTo(x + 16, y + 18, x + 6, y + 21);
    ctx.quadraticCurveTo(x - 4, y + 18, x - 4, y + 6);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
    if (shape === "helm") {
      ctx.fillStyle = "#e05a4a";
      ctx.fillRect(x - 2, y - 30, 5, 12);
    }
  } else if (shape === "horns") {
    ctx.beginPath(); ctx.moveTo(x - 8, y - 22); ctx.quadraticCurveTo(x - 18, y - 32, x - 13, y - 38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 8, y - 22); ctx.quadraticCurveTo(x + 18, y - 32, x + 13, y - 38); ctx.stroke();
  } else if (shape === "hound") {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(x, y + 8, 19, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 17, y - 2, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 8); ctx.lineTo(x + 10, y - 18); ctx.lineTo(x + 17, y - 11);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffe9b0";
    ctx.beginPath(); ctx.arc(x + 19, y - 4, 2, 0, Math.PI * 2); ctx.fill();
  } else if (shape === "crown") {
    ctx.fillStyle = "#f2b544";
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 23); ctx.lineTo(x - 10, y - 33); ctx.lineTo(x - 4, y - 26);
    ctx.lineTo(x, y - 35); ctx.lineTo(x + 5, y - 26); ctx.lineTo(x + 10, y - 33);
    ctx.lineTo(x + 10, y - 23); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#7a1f1f"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 13, y + 16); ctx.lineTo(x + 20, y - 24); ctx.stroke();
  }
}

function drawFloaters(ctx, state) {
  for (const f of state.floaters || []) {
    const c = tileCenter(f.x, f.y);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f.age / 60);
    ctx.font = "bold 20px Georgia, serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(6,12,18,0.9)";
    const yy = c.y - 34 - f.age * 0.55;
    ctx.strokeText(f.text, c.x, yy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, c.x, yy);
    ctx.restore();
  }
}
