// HUD and screens: mission banner, turn order, unit card, damage forecast,
// action buttons, battle log, campaign ledger, and the title / boon /
// victory screens. Buttons are rebuilt each frame into state.buttons.
import { LAYOUT } from "./render-board.js";
import { classOf } from "./data-units.js";
import { MISSIONS } from "./data-maps.js";
import { forecast, statusLabels, unitTitle } from "./rules-combat.js";
import { terrainAt } from "./pathfinding.js";
import { campaignProgress, rosterLines } from "./campaign.js";

const INK = "#0d1622", PARCH = "#f3e7cf", AMBER = "#f2b544",
  TEAL = "#2e8f86", EMBER = "#d95f43", MUTED = "#b8c4c9";

function panel(ctx, x, y, w, h, fill = "rgba(16,30,42,0.94)") {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = "rgba(242,181,68,0.45)"; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size = 14, color = PARCH, align = "left", bold = false) {
  ctx.fillStyle = color;
  ctx.font = (bold ? "bold " : "") + size + "px Georgia, serif";
  ctx.textAlign = align; ctx.textBaseline = "alphabetic";
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size = 13, color = PARCH, lh = 17) {
  ctx.font = size + "px Georgia, serif";
  const words = s.split(" ");
  let line = "", yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      text(ctx, line.trim(), x, yy, size, color); line = ""; yy += lh;
    }
    line += w + " ";
  }
  if (line.trim()) text(ctx, line.trim(), x, yy, size, color);
  return yy + lh;
}
function button(ctx, state, id, x, y, w, h, label, enabled = true, hot = false) {
  state.buttons.push({ id, x, y, w, h, enabled });
  ctx.fillStyle = !enabled ? "rgba(70,80,90,0.55)"
    : hot ? "#8a5a17" : "rgba(46,143,134,0.85)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = hot ? AMBER : "rgba(243,231,207,0.5)"; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 5, 15,
    enabled ? "#fff7e0" : "#9aa7ad", "center", true);
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = "rgba(10,20,31,0.96)";
  ctx.fillRect(0, 0, LAYOUT.width, 78);
  ctx.strokeStyle = "rgba(242,181,68,0.5)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 78); ctx.lineTo(LAYOUT.width, 78); ctx.stroke();
  // Lit banner mark.
  ctx.strokeStyle = AMBER; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(38, 62); ctx.lineTo(38, 14); ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(38, 14); ctx.lineTo(72, 22); ctx.lineTo(38, 32); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(30, 40, 6, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe9b0"; ctx.fill();
  text(ctx, "LANTERN BANNER", 86, 36, 27, PARCH, "left", true);
  text(ctx, "turn-based tactics of the ninth tide", 88, 58, 13, MUTED);
  const m = state.mission;
  if (m && state.screen === "battle") {
    text(ctx, m.name, 560, 32, 19, AMBER, "left", true);
    text(ctx, "Objective: " + m.objective, 560, 56, 14, PARCH);
    const phase = state.phase === "player" ? "YOUR TURN" : "ASH-BORN TURN";
    panel(ctx, 1052, 12, 204, 54, state.phase === "player"
      ? "rgba(23,61,58,0.95)" : "rgba(70,28,18,0.95)");
    text(ctx, "TURN " + state.turn + " · par " + m.par, 1154, 34, 14, MUTED, "center", true);
    text(ctx, phase, 1154, 57, 18,
      state.phase === "player" ? "#7fd1c0" : "#ff9a5c", "center", true);
  } else {
    const p = campaignProgress(state.campaign);
    text(ctx, "Campaign ledger · " + p.done + "/" + p.total + " missions · "
      + p.stars + "/" + p.maxStars + "★ · " + p.embers + " embers",
      560, 44, 17, AMBER, "left", true);
  }
}

export function drawSidePanel(ctx, state) {
  const x = LAYOUT.panelX, w = LAYOUT.panelW;
  panel(ctx, x, 92, w, 558);
  let y = 122;
  y = drawTurnOrder(ctx, state, x + 16, y, w - 32);
  y += 6;
  const sel = state.units.find((u) => u.id === state.selectedId);
  const target = state.forecastTargetId
    ? state.units.find((u) => u.id === state.forecastTargetId) : null;
  if (sel && target && sel.side !== target.side) {
    y = drawForecast(ctx, state, sel, target, x + 16, y, w - 32);
  } else if (sel) {
    y = drawUnitCard(ctx, state, sel, x + 16, y, w - 32);
  } else {
    text(ctx, "Select a lantern-bearer", x + 16, y + 4, 18, AMBER, "left", true);
    y = wrap(ctx, "Blue tiles are where they can move. Red tiles are where "
      + "they can strike. Forest and hills give cover; a Flare mark strips it.",
      x + 16, y + 28, w - 32, 13.5, PARCH, 19) + 4;
    y = drawTerrainLegend(ctx, x + 16, y, w - 32);
  }
  y = drawActions(ctx, state, sel, x + 16, Math.max(y, 452), w - 32);
  drawLog(ctx, state, x + 16, y + 8, w - 32);
}

function drawTurnOrder(ctx, state, x, y, w) {
  text(ctx, "TURN ORDER", x, y, 12, MUTED, "left", true);
  const alive = state.units.filter((u) => u.hp > 0);
  const order = [...alive.filter((u) => u.side === "player"),
    ...alive.filter((u) => u.side === "enemy")];
  let cx = x;
  order.forEach((u, i) => {
    const cls = classOf(u);
    const done = u.side === "player" && u.acted;
    ctx.save();
    if (done) ctx.globalAlpha = 0.4;
    ctx.fillStyle = u.side === "player" ? "#173d3a" : "#3d1a12";
    ctx.beginPath(); ctx.roundRect(cx, y + 8, 30, 34, 6); ctx.fill();
    ctx.strokeStyle = state.selectedId === u.id ? "#ffe9b0" : cls.color;
    ctx.lineWidth = state.selectedId === u.id ? 2.5 : 1.5; ctx.stroke();
    text(ctx, cls.glyph, cx + 15, y + 27, 14, "#fff7e0", "center", true);
    text(ctx, String(u.hp), cx + 15, y + 39, 10, MUTED, "center", true);
    ctx.restore();
    cx += 34;
    if (i === alive.filter((a) => a.side === "player").length - 1) {
      text(ctx, "›", cx - 2, y + 30, 16, AMBER, "center", true);
      cx += 10;
    }
    if (cx > x + w - 34) cx = x + w - 34;
  });
  const left = alive.filter((u) => u.side === "player" && !u.acted).length;
  const foes = alive.filter((u) => u.side === "enemy").length;
  text(ctx, state.phase === "player"
    ? left + " bearers ready · " + foes + " ash-born remain"
    : "The ash-born are moving…", x, y + 62, 13, MUTED);
  return y + 70;
}

function statLine(ctx, x, y, pairs) {
  let cx = x;
  for (const [k, v] of pairs) {
    text(ctx, k, cx, y, 11, MUTED, "left", true);
    text(ctx, String(v), cx + ctx.measureText(k).width + 14, y, 15, PARCH, "left", true);
    cx += 86;
  }
}

function drawUnitCard(ctx, state, unit, x, y, w) {
  const cls = classOf(unit);
  ctx.fillStyle = cls.color;
  ctx.beginPath(); ctx.arc(x + 18, y + 12, 16, 0, Math.PI * 2); ctx.fill();
  text(ctx, cls.glyph, x + 18, y + 18, 16, INK, "center", true);
  text(ctx, unitTitle(unit), x + 44, y + 10, 18, PARCH, "left", true);
  text(ctx, cls.weapon + " · range " + unit.rangeMin + "–" + unit.rangeMax,
    x + 44, y + 30, 12.5, MUTED);
  const frac = unit.hp / unit.maxHp;
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.beginPath(); ctx.roundRect(x, y + 40, w, 14, 6); ctx.fill();
  ctx.fillStyle = frac > 0.5 ? "#7fd17a" : frac > 0.28 ? AMBER : "#e05a4a";
  ctx.beginPath(); ctx.roundRect(x, y + 40, w * frac, 14, 6); ctx.fill();
  text(ctx, "HP " + unit.hp + " / " + unit.maxHp, x + w / 2, y + 51, 12, INK, "center", true);
  statLine(ctx, x, y + 76, [["ATK", unit.atk], ["DEF", unit.def],
    ["MOVE", unit.move], ["HIT", unit.hit + "%"]]);
  const terr = terrainAt(state, unit.x, unit.y);
  let yy = wrap(ctx, "Standing on " + terr.name + " — " + terr.note,
    x, y + 98, w, 12.5, MUTED, 16);
  const labels = statusLabels(unit);
  if (labels.length) {
    text(ctx, labels.join(" · "), x, yy + 2, 13, AMBER, "left", true);
    yy += 20;
  }
  if (unit.side === "player" && cls.ability) {
    const ready = unit.cooldown <= 0;
    panel(ctx, x, yy + 4, w, 58, ready ? "rgba(58,42,18,0.9)" : "rgba(40,46,54,0.9)");
    text(ctx, "✦ " + cls.ability.name + (ready ? " — ready" : " — " + unit.cooldown + " turns"),
      x + 12, yy + 26, 15, ready ? AMBER : MUTED, "left", true);
    wrap(ctx, cls.ability.text, x + 12, yy + 46, w - 24, 12.5, PARCH, 16);
    yy += 70;
  } else {
    yy = wrap(ctx, cls.blurb, x, yy + 8, w, 13, PARCH, 18);
  }
  return yy + 6;
}

function drawForecast(ctx, state, attacker, defender, x, y, w) {
  const f = forecast(state, attacker, defender);
  text(ctx, "⚔ DAMAGE FORECAST", x, y + 4, 15, EMBER, "left", true);
  const a = classOf(attacker), d = classOf(defender);
  text(ctx, a.name + " → " + d.name, x, y + 30, 17, PARCH, "left", true);
  const rows = [
    ["Damage", f.damage + (f.lethal ? "  — LETHAL" : "")],
    ["Hit chance", f.hit + "%"],
    ["Critical", f.crit + "%  (×1.6 damage)"],
    ["Defender HP", defender.hp + " → " + Math.max(0, defender.hp - f.damage)],
    ["Counterattack", f.counter ? f.counter + " damage back" : "none — out of reach"],
  ];
  let yy = y + 56;
  for (const [k, v] of rows) {
    text(ctx, k, x, yy, 13.5, MUTED);
    text(ctx, v, x + w, yy, 15, k === "Damage" && f.lethal ? "#ff9a5c" : PARCH,
      "right", true);
    yy += 24;
  }
  if (f.reasons.length) {
    yy = wrap(ctx, "Why: " + f.reasons.join("; ") + ".", x, yy + 2, w, 12.5, AMBER, 17);
  }
  yy = wrap(ctx, "Click the target again to strike, or right-click / Esc to step back.",
    x, yy + 4, w, 12.5, MUTED, 17);
  return yy + 4;
}

function drawTerrainLegend(ctx, x, y, w) {
  const rows = [
    ["#1e4234", "Lantern pines", "+20 Avoid, +1 Def"],
    ["#5c5a3d", "Signal hill", "+1 bow range, +1 Def"],
    ["#173d5e", "Ninth-tide water", "impassable"],
    ["#2c5a58", "Tide shrine", "heals 4 HP"],
    ["#4a2a20", "Ember bed", "burns 3 HP"],
  ];
  let yy = y;
  for (const [col, name, note] of rows) {
    ctx.fillStyle = col;
    ctx.fillRect(x, yy - 11, 16, 16);
    ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.strokeRect(x, yy - 11, 16, 16);
    text(ctx, name, x + 24, yy + 2, 13, PARCH, "left", true);
    text(ctx, note, x + w, yy + 2, 12.5, MUTED, "right");
    yy += 23;
  }
  return yy + 4;
}

function drawActions(ctx, state, sel, x, y, w) {
  const bw = (w - 12) / 2;
  const mine = state.phase === "player" && state.screen === "battle";
  const cls = sel ? classOf(sel) : null;
  const canAct = mine && sel && sel.side === "player" && !sel.acted;
  button(ctx, state, "attack", x, y, bw, 42,
    "⚔ Attack", canAct && state.mode !== "ability");
  button(ctx, state, "ability", x + bw + 12, y, bw, 42,
    cls?.ability ? "✦ " + cls.ability.name.split(" ")[0] : "✦ Ability",
    canAct && cls?.ability && sel.cooldown <= 0, true);
  button(ctx, state, "wait", x, y + 52, bw, 42, "◷ Wait", canAct);
  button(ctx, state, "endturn", x + bw + 12, y + 52, bw, 42,
    "End Turn ⏎", mine, true);
  return y + 104;
}

function drawLog(ctx, state, x, y, w) {
  text(ctx, "BATTLE LOG", x, y, 11, MUTED, "left", true);
  let yy = y + 18;
  for (const line of state.log.slice(0, 4)) {
    yy = wrap(ctx, "· " + line, x, yy, w, 12, PARCH, 15);
    if (yy > 642) break;
  }
}

export function drawBottomBar(ctx, state) {
  ctx.fillStyle = "rgba(10,20,31,0.96)";
  ctx.fillRect(0, 666, LAYOUT.width, 54);
  ctx.strokeStyle = "rgba(242,181,68,0.35)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, 666); ctx.lineTo(LAYOUT.width, 666); ctx.stroke();
  const p = campaignProgress(state.campaign);
  text(ctx, "Click unit → blue tile moves · red tile strikes · Tab next bearer · "
    + "Space end turn · H help · M sound", 24, 690, 13.5, MUTED);
  text(ctx, "Ledger: " + p.stars + "★ · " + p.embers + " embers · boons: "
    + (p.boons.length ? p.boons.join(", ") : "none yet"),
    24, 710, 12.5, AMBER);
  button(ctx, state, "help", 1092, 676, 76, 34, "Help", true);
  button(ctx, state, "sound", 1180, 676, 76, 34, state.muted ? "Muted" : "Sound", true);
}

// ---- Full screens -------------------------------------------------------
export function drawCampaignScreen(ctx, state) {
  panel(ctx, 24, 92, 744, 558);
  text(ctx, "THE CAMPAIGN OF THE NINTH TIDE", 48, 138, 24, AMBER, "left", true);
  wrap(ctx, "Four maps stand between the banner and dawn. Win a mission, "
    + "choose one boon, and carry it into every battle after. Beat par for "
    + "three stars; the ledger remembers everything.",
    48, 166, 696, 14.5, PARCH, 21);
  let y = 232;
  MISSIONS.forEach((m, i) => {
    const stars = state.campaign.stars[m.id] || 0;
    const unlocked = i <= state.campaign.missionIndex;
    const current = i === state.campaign.missionIndex;
    panel(ctx, 48, y, 696, 78, current ? "rgba(58,42,18,0.95)" : "rgba(20,36,50,0.9)");
    text(ctx, m.name, 68, y + 30, 19, unlocked ? PARCH : MUTED, "left", true);
    text(ctx, m.objective + " · par " + m.par + " turns", 68, y + 54, 13, MUTED);
    text(ctx, stars ? "★".repeat(stars) + "☆".repeat(3 - stars) : "☆☆☆",
      724, y + 38, 20, AMBER, "right", true);
    if (unlocked) {
      state.buttons.push({ id: "mission:" + i, x: 48, y, w: 696, h: 78, enabled: true });
    }
    y += 92;
  });
  text(ctx, "Click a mission to march. Your six bearers, their abilities and "
    + "every boon travel with you.", 48, y + 16, 13, MUTED);
  // Roster ledger on the right.
  const x = LAYOUT.panelX, w = LAYOUT.panelW;
  panel(ctx, x, 92, w, 558);
  text(ctx, "ROSTER LEDGER", x + 16, 126, 15, AMBER, "left", true);
  let yy = 150;
  for (const r of rosterLines(state.campaign)) {
    ctx.fillStyle = r.color;
    ctx.beginPath(); ctx.arc(x + 30, yy + 4, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, r.glyph, x + 30, yy + 9, 13, INK, "center", true);
    text(ctx, r.name, x + 54, yy + 2, 15.5, PARCH, "left", true);
    text(ctx, r.role + " · " + r.state, x + 54, yy + 21, 12, MUTED);
    yy += 46;
  }
  text(ctx, "CAMPAIGN LOG", x + 16, yy + 14, 12, MUTED, "left", true);
  yy += 38;
  for (const line of state.campaign.ledger.slice(0, 5)) {
    yy = wrap(ctx, "· " + line, x + 16, yy, w - 32, 12.5, PARCH, 16);
  }
}

export function drawBoonScreen(ctx, state) {
  ctx.fillStyle = "rgba(6,12,18,0.72)";
  ctx.fillRect(0, 78, LAYOUT.width, 588);
  panel(ctx, 240, 150, 800, 420);
  text(ctx, "VICTORY — CHOOSE A BOON", 640, 206, 30, AMBER, "center", true);
  text(ctx, state.banner || "", 640, 238, 15, PARCH, "center");
  const choices = state.boonChoices || [];
  choices.forEach((b, i) => {
    const x = 276 + i * 252;
    panel(ctx, x, 272, 232, 190, "rgba(23,61,58,0.95)");
    text(ctx, "✦", x + 116, 322, 30, AMBER, "center", true);
    text(ctx, b.name, x + 116, 358, 19, PARCH, "center", true);
    wrap(ctx, b.text, x + 18, 388, 196, 13.5, MUTED, 19);
    state.buttons.push({ id: "boon:" + b.id, x, y: 272, w: 232, h: 190, enabled: true });
  });
  text(ctx, "The boon is permanent for the rest of the campaign.",
    640, 512, 13.5, MUTED, "center");
}

export function drawEndScreen(ctx, state) {
  ctx.fillStyle = "rgba(6,12,18,0.68)";
  ctx.fillRect(0, 78, LAYOUT.width, 588);
  panel(ctx, 340, 170, 600, 380);
  const won = state.screen === "victory";
  text(ctx, won ? "☀ THE BANNER STILL BURNS" : "✕ THE LANTERNS GO OUT",
    640, 238, 30, won ? AMBER : EMBER, "center", true);
  wrap(ctx, state.banner || "", 420, 278, 440, 15, PARCH, 22);
  const p = campaignProgress(state.campaign);
  text(ctx, "Campaign: " + p.done + "/" + p.total + " missions · " + p.stars
    + "/" + p.maxStars + "★ · " + p.embers + " embers banked",
    640, 392, 15, AMBER, "center", true);
  if (won && state.campaign.missionIndex < MISSIONS.length) {
    button(ctx, state, "next", 470, 430, 340, 52, "March to the next mission →", true, true);
  }
  button(ctx, state, "campaign", 470, 494, 340, 46, "Back to the campaign ledger", true);
}

export function drawHelpOverlay(ctx, state) {
  ctx.fillStyle = "rgba(6,12,18,0.78)";
  ctx.fillRect(0, 78, LAYOUT.width, 588);
  panel(ctx, 300, 120, 680, 500);
  text(ctx, "HOW THE BANNER FIGHTS", 640, 168, 26, AMBER, "center", true);
  const lines = [
    "1 · Click a lantern-bearer. Blue tiles are its move range (forest and hills cost 2).",
    "2 · Click a blue tile to move, then Attack, use its ✦ ability, or Wait.",
    "3 · Hover or click an ash-born in red range to read the damage forecast first.",
    "4 · Forest gives +20 Avoid; hills stretch bows and add damage; shrines heal;",
    "     ember beds burn. A Flare mark strips cover from its target.",
    "5 · Abilities recharge over turns: Rally, Flare, Mend, Ember Flask, Snare, Aegis.",
    "6 · The ash-born hunt your Cleric and finish the wounded — guard them.",
    "Keys: arrows move the cursor, Enter selects, Tab next bearer, Space ends turn,",
    "Esc steps back, H help, M sound. Win all four missions before the tide turns.",
  ];
  let y = 208;
  for (const line of lines) { text(ctx, line, 344, y, 15, PARCH); y += 30; }
  button(ctx, state, "closehelp", 520, 540, 240, 46, "Back to battle", true, true);
}
