// Lantern Banner — a complete turn-based tactics game in the browser.
// Six lantern-bearers cross four tide-drowned maps against the ash-born:
// move on a grid, read the damage forecast, spend abilities on cooldown,
// survive an enemy that hunts your healer, and bank boons between missions.
import { MISSIONS, BOONS } from "./data-maps.js";
import { PLAYER_CLASSES, ENEMY_KINDS, classOf } from "./data-units.js";
import { moveRange, attackTiles, pathTo, unitAt, terrainAt, key } from "./pathfinding.js";
import { makeRng, forecast, resolveStrike, dealDamage, tickTileEffects,
  decayStatuses } from "./rules-combat.js";
import { planEnemyTurn, describePlan } from "./enemy-ai.js";
import { newCampaign, applyBoonsToUnit, boonChoices, recordVictory } from "./campaign.js";
import { drawBoard, tileAtPixel, LAYOUT } from "./render-board.js";
import { drawTopBar, drawSidePanel, drawBottomBar, drawCampaignScreen,
  drawBoonScreen, drawEndScreen, drawHelpOverlay } from "./render-hud.js";
import { sfx, setMuted, isMuted } from "./sound.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 1213);
let rng = makeRng(seed);
let nextId = 1;

const state = {
  screen: "campaign", phase: "player", turn: 1,
  mission: null, rows: [], units: [],
  campaign: newCampaign(),
  selectedId: null, forecastTargetId: null, mode: "idle",
  moveTiles: [], attackTiles: [], abilityTiles: [], splashTiles: [],
  pathPreview: [], hover: null, cursor: { x: 1, y: 4 },
  log: [], floaters: [], buttons: [], banner: "",
  boonChoices: [], help: false, muted: false, busy: false,
};

function makeUnit(side, kind, x, y) {
  const cls = side === "player" ? PLAYER_CLASSES[kind] : ENEMY_KINDS[kind];
  const unit = {
    id: nextId++, side, kind, x, y,
    name: side === "player" ? cls.bearer : cls.name,
    hp: cls.hp, maxHp: cls.hp, atk: cls.atk, def: cls.def,
    move: cls.move, rangeMin: cls.rangeMin, rangeMax: cls.rangeMax,
    hit: cls.hit, acted: false, moved: false, cooldown: 0,
    status: { marked: 0, rooted: 0, burning: 0, rallied: 0, shield: 0 },
  };
  return applyBoonsToUnit(state.campaign, unit);
}

function startMission(index) {
  const mission = MISSIONS[index];
  state.mission = mission;
  state.rows = mission.rows;
  state.turn = 1;
  state.phase = "player";
  state.screen = "battle";
  state.selectedId = null;
  state.forecastTargetId = null;
  state.mode = "idle";
  state.floaters = [];
  state.units = [
    ...mission.player.map(([k, x, y]) => makeUnit("player", k, x, y)),
    ...mission.enemy.map(([k, x, y]) => makeUnit("enemy", k, x, y)),
  ];
  state.log = [mission.story, "Objective: " + mission.objective + "."];
  clearOverlays();
  announce(mission.name + ". " + mission.objective);
  sfx.turn();
}

function clearOverlays() {
  state.moveTiles = []; state.attackTiles = [];
  state.abilityTiles = []; state.splashTiles = []; state.pathPreview = [];
}
function selected() { return state.units.find((u) => u.id === state.selectedId) || null; }
function log(line) { state.log.unshift(line); state.log = state.log.slice(0, 8); }
function announce(s) { statusEl.textContent = s; }
function floater(unit, text, color) {
  state.floaters.push({ x: unit.x, y: unit.y, text, color, age: 0 });
}

function selectUnit(unit) {
  state.selectedId = unit ? unit.id : null;
  state.forecastTargetId = null;
  clearOverlays();
  if (!unit) { state.mode = "idle"; return; }
  state.cursor = { x: unit.x, y: unit.y };
  if (unit.side === "player" && !unit.acted && state.phase === "player") {
    state.mode = unit.moved ? "moved" : "idle";
    if (!unit.moved) {
      const bonus = unit.status.rallied > 0 ? 2 : 0;
      state.moveTiles = moveRange(state, unit, bonus).tiles;
    }
    state.attackTiles = attackTiles(state, unit)
      .filter((t) => { const u = unitAt(state, t.x, t.y); return u && u.side === "enemy"; });
  } else {
    state.mode = "inspect";
    state.attackTiles = attackTiles(state, unit);
    state.moveTiles = moveRange(state, unit).tiles;
  }
  sfx.select();
}

function refreshAttackTiles(unit) {
  state.attackTiles = attackTiles(state, unit)
    .filter((t) => { const u = unitAt(state, t.x, t.y); return u && u.side === "enemy"; });
}

function moveUnitTo(unit, x, y) {
  const bonus = unit.status.rallied > 0 ? 2 : 0;
  const range = moveRange(state, unit, bonus);
  state.pathPreview = pathTo(range, unit, x, y);
  unit.x = x; unit.y = y; unit.moved = true;
  state.mode = "moved";
  state.moveTiles = [];
  refreshAttackTiles(unit);
  const terr = terrainAt(state, x, y);
  log(unit.name + " moves onto " + terr.name.toLowerCase() + ".");
  sfx.move();
}

function endUnitTurn(unit) {
  unit.acted = true;
  state.selectedId = null;
  state.forecastTargetId = null;
  state.mode = "idle";
  clearOverlays();
  if (checkEnd()) return;
  const ready = state.units.filter((u) => u.side === "player" && u.hp > 0 && !u.acted);
  if (!ready.length) startEnemyPhase();
}

function strike(attacker, defender) {
  const result = resolveStrike(state, attacker, defender, rng);
  if (result.hit) {
    floater(defender, (result.crit ? "CRIT " : "") + "−" + result.damage,
      result.crit ? "#ffe9b0" : "#ff9a5c");
    log(attacker.name + " hits " + defender.name + " for " + result.damage
      + (result.crit ? " (critical!)" : "") + ".");
    if (result.crit) sfx.crit(); else sfx.hit();
  } else {
    floater(defender, "MISS", "#b8c4c9");
    log(attacker.name + " misses " + defender.name + " — " + result.why + ".");
    sfx.miss();
  }
  if (defender.hp <= 0) {
    floater(defender, "FALLEN", "#e05a4a");
    log(defender.name + " falls.");
    if (defender.side === "player") state.campaign.fallen.push(defender.kind);
    sfx.fall();
    return;
  }
  // Counterattack if the defender can reach back.
  const f = result.forecast;
  if (f.counter > 0 && attacker.hp > 0) {
    const dealt = dealDamage(attacker, f.counter);
    floater(attacker, "−" + dealt, "#ffb37a");
    log(defender.name + " counters for " + dealt + ".");
    if (attacker.hp <= 0) {
      log(attacker.name + " falls to the counter.");
      if (attacker.side === "player") state.campaign.fallen.push(attacker.kind);
      sfx.fall();
    }
  }
}

function useAbility(unit, targetTile = null, targetUnit = null) {
  const ability = classOf(unit).ability;
  const fast = state.campaign.boons.includes("embers") ? 1 : 0;
  unit.cooldown = Math.max(1, ability.cooldown - fast);
  sfx.ability();
  if (ability.id === "rally") {
    let count = 0;
    for (const ally of state.units) {
      if (ally.side === "player" && ally.hp > 0
        && Math.abs(ally.x - unit.x) + Math.abs(ally.y - unit.y) <= 2) {
        ally.status.rallied = 2; count++;
        floater(ally, "RALLIED", "#f2b544");
      }
    }
    log(unit.name + " rallies " + count + " bearers (+2 Move, +15 Hit).");
  } else if (ability.id === "flare" && targetUnit) {
    targetUnit.status.marked = 2;
    floater(targetUnit, "MARKED", "#ffe9b0");
    log(unit.name + " flares " + targetUnit.name + " — cover stripped.");
  } else if (ability.id === "mend" && targetUnit) {
    const amount = state.campaign.boons.includes("tide") ? 13 : 9;
    const healed = Math.min(amount, targetUnit.maxHp - targetUnit.hp);
    targetUnit.hp += healed;
    targetUnit.status.burning = 0; targetUnit.status.rooted = 0;
    floater(targetUnit, "+" + healed + " HP", "#7fd17a");
    log(unit.name + " mends " + targetUnit.name + " (+" + healed + " HP).");
    sfx.heal();
  } else if (ability.id === "flask" && targetTile) {
    const splash = [{ x: targetTile.x, y: targetTile.y },
      { x: targetTile.x + 1, y: targetTile.y }, { x: targetTile.x - 1, y: targetTile.y },
      { x: targetTile.x, y: targetTile.y + 1 }, { x: targetTile.x, y: targetTile.y - 1 }];
    let hitCount = 0;
    for (const t of splash) {
      const victim = unitAt(state, t.x, t.y);
      if (victim && victim.side === "enemy") {
        dealDamage(victim, 6);
        victim.status.burning = 2;
        floater(victim, "−6 ♨", "#ff9a5c");
        hitCount++;
        if (victim.hp <= 0) log(victim.name + " burns away.");
      }
    }
    log(unit.name + "'s ember flask splashes " + hitCount + " ash-born.");
  } else if (ability.id === "snare" && targetUnit) {
    dealDamage(targetUnit, 3);
    targetUnit.status.rooted = 2;
    floater(targetUnit, "ROOTED −3", "#a8d97a");
    log(unit.name + " snares " + targetUnit.name + " in thorns.");
  } else if (ability.id === "aegis" && targetUnit) {
    targetUnit.status.shield = Math.max(targetUnit.status.shield, 8);
    floater(targetUnit, "SHIELD 8", "#b9d6f2");
    log(unit.name + " raises the Harbour Aegis over " + targetUnit.name + ".");
  }
  endUnitTurn(unit);
}

function beginAbility(unit) {
  const ability = classOf(unit).ability;
  if (!ability || unit.cooldown > 0) return;
  if (ability.kind === "self") { useAbility(unit); return; }
  state.mode = "ability";
  state.forecastTargetId = null;
  state.attackTiles = [];
  state.abilityTiles = [];
  for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d > ability.range) continue;
    const occupant = unitAt(state, x, y);
    if (ability.kind === "enemy" && occupant?.side === "enemy") state.abilityTiles.push({ x, y });
    if (ability.kind === "ally" && occupant?.side === "player") state.abilityTiles.push({ x, y });
    if (ability.kind === "tile" && terrainAt(state, x, y).pass) {
      state.abilityTiles.push({ x, y });
    }
  }
  log("Choose a target for " + ability.name + ".");
}

function checkEnd() {
  if (state.screen !== "battle") return true;
  const players = state.units.filter((u) => u.side === "player" && u.hp > 0);
  const enemies = state.units.filter((u) => u.side === "enemy" && u.hp > 0);
  const captain = state.units.find((u) => u.kind === "captain");
  const captainDown = captain && captain.hp <= 0;
  let won = false;
  if (state.mission.id === "harbour") won = captainDown;
  else won = enemies.length === 0;
  if (won) { onVictory(players.length); return true; }
  if (!players.length) {
    state.screen = "defeat";
    state.banner = "Every lantern is out, but the tide keeps the ledger. "
      + "March again — the boons you won are still yours.";
    sfx.defeat();
    return true;
  }
  return false;
}

function onVictory(survivors) {
  const { stars, embers } = recordVictory(
    state.campaign, state.mission, state.turn, survivors);
  state.banner = state.mission.name + " won in " + state.turn + " turns · "
    + stars + "★ · +" + embers + " embers · " + survivors + " bearers standing.";
  const isLast = state.campaign.missionIndex >= MISSIONS.length - 1;
  state.campaign.missionIndex = Math.min(
    MISSIONS.length - 1, state.campaign.missionIndex + 1);
  state.campaign.fallen = [];
  sfx.victory();
  if (!isLast) {
    state.boonChoices = boonChoices(state.campaign, rng);
    state.screen = state.boonChoices.length ? "boon" : "victory";
  } else {
    state.screen = "victory";
    state.banner += " Dawn breaks over the ninth tide — the banner still burns.";
  }
  announce(state.banner);
}

function startEnemyPhase() {
  if (checkEnd()) return;
  state.phase = "enemy";
  state.selectedId = null;
  clearOverlays();
  log("— Ash-born turn " + state.turn + " —");
  const queue = state.units.filter((u) => u.side === "enemy" && u.hp > 0);
  let i = 0;
  const step = () => {
    if (state.screen !== "battle") return;
    if (i >= queue.length) { startPlayerTurn(); return; }
    const unit = queue[i++];
    if (unit.hp <= 0) { step(); return; }
    for (const e of tickTileEffects(state, unit, state.campaign.boons)) log(e);
    if (unit.hp <= 0) { log(unit.name + " succumbs."); if (checkEnd()) return; step(); return; }
    const plan = planEnemyTurn(state, unit);
    log(describePlan(unit, plan));
    state.selectedId = unit.id;
    if (plan.moveTo) { unit.x = plan.moveTo.x; unit.y = plan.moveTo.y; }
    if (plan.type === "attack" && plan.target.hp > 0) {
      strike(unit, plan.target);
    }
    decayStatuses(unit);
    if (checkEnd()) return;
    setTimeout(step, params.get("shot") ? 0 : 620);
  };
  setTimeout(step, params.get("shot") ? 0 : 450);
}

function startPlayerTurn() {
  state.turn += 1;
  state.phase = "player";
  state.selectedId = null;
  for (const unit of state.units) {
    if (unit.hp <= 0) continue;
    if (unit.side === "player") {
      unit.acted = false; unit.moved = false;
      for (const e of tickTileEffects(state, unit, state.campaign.boons)) log(e);
      decayStatuses(unit);
    }
  }
  log("— Your turn " + state.turn + " —");
  sfx.turn();
  checkEnd();
}

function endTurn() {
  if (state.phase !== "player" || state.screen !== "battle") return;
  for (const u of state.units) if (u.side === "player") u.acted = true;
  startEnemyPhase();
}

// ---- Input ---------------------------------------------------------------
function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (LAYOUT.width / rect.width),
    y: (event.clientY - rect.top) * (LAYOUT.height / rect.height),
  };
}

function handleButton(id) {
  const unit = selected();
  if (id === "help") state.help = true;
  else if (id === "closehelp") state.help = false;
  else if (id === "sound") {
    state.muted = !isMuted(); setMuted(state.muted);
  } else if (id === "endturn") endTurn();
  else if (id === "wait" && unit) { log(unit.name + " waits, lantern raised."); endUnitTurn(unit); }
  else if (id === "attack" && unit) {
    state.mode = "moved"; refreshAttackTiles(unit);
    log("Click a red-ringed ash-born to read the forecast.");
  } else if (id === "ability" && unit) beginAbility(unit);
  else if (id.startsWith("mission:")) startMission(Number(id.split(":")[1]));
  else if (id.startsWith("boon:")) {
    const boon = BOONS.find((b) => b.id === id.split(":")[1]);
    if (boon && !state.campaign.boons.includes(boon.id)) {
      state.campaign.boons.push(boon.id);
      state.campaign.ledger.unshift("Boon won: " + boon.name + " — " + boon.text);
    }
    state.screen = "campaign";
  } else if (id === "next") startMission(state.campaign.missionIndex);
  else if (id === "campaign") state.screen = "campaign";
}

function handleTile(tile) {
  if (state.screen !== "battle" || state.phase !== "player" || state.help) return;
  state.cursor = tile;
  const occupant = unitAt(state, tile.x, tile.y);
  const unit = selected();
  if (unit && state.mode === "ability"
    && state.abilityTiles.some((t) => t.x === tile.x && t.y === tile.y)) {
    useAbility(unit, tile, occupant);
    return;
  }
  if (unit && unit.side === "player" && !unit.acted && occupant?.side === "enemy") {
    const inRange = state.attackTiles.some((t) => t.x === tile.x && t.y === tile.y);
    if (inRange) {
      if (state.forecastTargetId === occupant.id) {
        strike(unit, occupant);
        endUnitTurn(unit);
      } else {
        state.forecastTargetId = occupant.id;
        const f = forecast(state, unit, occupant);
        announce("Forecast: " + f.damage + " damage, " + f.hit + "% hit. Click again to strike.");
        sfx.select();
      }
      return;
    }
  }
  if (unit && unit.side === "player" && !unit.moved && !unit.acted
    && state.moveTiles.some((t) => t.x === tile.x && t.y === tile.y)
    && (!occupant || occupant === unit)) {
    moveUnitTo(unit, tile.x, tile.y);
    return;
  }
  if (occupant) selectUnit(occupant);
  else if (unit && unit.moved) { /* keep action menu open */ }
  else selectUnit(null);
}

canvas.addEventListener("click", (event) => {
  const p = canvasPos(event);
  const btn = [...state.buttons].reverse()
    .find((b) => b.enabled && p.x >= b.x && p.x <= b.x + b.w
      && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { handleButton(btn.id); return; }
  const tile = tileAtPixel(p.x, p.y);
  if (tile) handleTile(tile);
});
canvas.addEventListener("contextmenu", (event) => {
  event.preventDefault();
  state.forecastTargetId = null;
  if (state.mode === "ability") { const u = selected(); if (u) selectUnit(u); }
});
canvas.addEventListener("mousemove", (event) => {
  const p = canvasPos(event);
  const tile = tileAtPixel(p.x, p.y);
  state.hover = tile;
  const unit = selected();
  if (tile && unit && state.mode === "ability"
    && classOf(unit).ability?.kind === "tile") {
    state.splashTiles = [{ x: tile.x, y: tile.y },
      { x: tile.x + 1, y: tile.y }, { x: tile.x - 1, y: tile.y },
      { x: tile.x, y: tile.y + 1 }, { x: tile.x, y: tile.y - 1 }];
  } else state.splashTiles = [];
  if (tile && unit && !unit.moved && unit.side === "player"
    && state.moveTiles.some((t) => t.x === tile.x && t.y === tile.y)) {
    const bonus = unit.status.rallied > 0 ? 2 : 0;
    state.pathPreview = pathTo(moveRange(state, unit, bonus), unit, tile.x, tile.y);
  }
});
window.addEventListener("keydown", (event) => {
  const k = event.key.toLowerCase();
  if (k === "h") state.help = !state.help;
  else if (k === "m") { state.muted = !isMuted(); setMuted(state.muted); }
  else if (k === "escape") {
    state.help = false; state.forecastTargetId = null;
    const u = selected(); if (u && state.mode === "ability") selectUnit(u);
  } else if (k === " " || k === "spacebar") { event.preventDefault(); endTurn(); }
  else if (k === "tab") {
    event.preventDefault();
    const ready = state.units.filter((u) => u.side === "player" && u.hp > 0 && !u.acted);
    if (ready.length) {
      const idx = ready.findIndex((u) => u.id === state.selectedId);
      selectUnit(ready[(idx + 1) % ready.length]);
    }
  } else if (k.startsWith("arrow")) {
    event.preventDefault();
    const d = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] }[k];
    state.cursor = {
      x: Math.max(0, Math.min(11, state.cursor.x + d[0])),
      y: Math.max(0, Math.min(8, state.cursor.y + d[1])),
    };
    state.hover = state.cursor;
  } else if (k === "enter") handleTile(state.cursor);
});

// ---- Screenshot staging (real game states, seeded) ----------------------
function stageShot(name) {
  rng = makeRng(1213);
  if (name === "campaign") {
    state.campaign.stars = { ford: 3, pines: 2 };
    state.campaign.missionIndex = 2;
    state.campaign.boons = ["oil", "glass"];
    state.campaign.embers = 315;
    state.campaign.ledger = [
      "Boon won: Ground Glass — +8 Hit for everyone.",
      "2 · Pines of the Ninth Tide won in 8 turns · 2★ · +130 embers",
      "Boon won: Bright Oil — +1 Atk for every lantern-bearer.",
      "1 · The Lantern Ford won in 5 turns · 3★ · +175 embers",
    ];
    state.screen = "campaign";
    return;
  }
  if (name === "ability") {
    state.campaign.boons = ["oil", "glass"];
    state.campaign.stars = { ford: 3, pines: 2 };
    state.campaign.embers = 315;
    startMission(2);
    const place = (kind, x, y, hp) => {
      const u = state.units.find((v) => v.kind === kind);
      u.x = x; u.y = y; if (hp) u.hp = hp; return u;
    };
    place("knight", 1, 4); place("warden", 2, 5, 24); place("cleric", 1, 6);
    place("ranger", 3, 3); place("archer", 2, 2);
    const alch = place("alchemist", 3, 5);
    place("hollow", 6, 5, 19); place("captain", 7, 5, 31);
    place("cinder", 10, 2); place("witch", 10, 6);
    place("hound", 8, 7); place("imp", 9, 1);
    state.turn = 4;
    state.log = ["Piotr Ash readies an ember flask over the rope bridge.",
      "Objective: Defeat the Ashen Captain."];
    selectUnit(alch);
    alch.moved = true; state.mode = "moved"; state.moveTiles = [];
    beginAbility(alch);
    state.hover = { x: 6, y: 5 };
    state.splashTiles = [{ x: 6, y: 5 }, { x: 7, y: 5 }, { x: 5, y: 5 },
      { x: 6, y: 4 }, { x: 6, y: 6 }];
    return;
  }
  if (name === "boon") {
    state.campaign.boons = ["oil"];
    state.campaign.stars = { ford: 3, pines: 2 };
    state.campaign.embers = 315;
    startMission(1);
    state.banner = "2 · Pines of the Ninth Tide won in 7 turns · 3★ · +175 embers · 6 bearers standing.";
    state.boonChoices = BOONS.filter((b) => ["boots", "plate", "embers"].includes(b.id));
    state.screen = "boon";
    return;
  }
  // cover: mid-battle in the pines, archer selected, forecast open.
  state.campaign.boons = ["oil"];
  state.campaign.stars = { ford: 3 };
  state.campaign.embers = 175;
  startMission(1);
  const place = (kind, x, y, hp) => {
    const u = state.units.find((v) => v.kind === kind);
    u.x = x; u.y = y; if (hp) u.hp = hp; return u;
  };
  place("knight", 4, 4); place("warden", 5, 5, 26); place("cleric", 3, 5);
  place("ranger", 5, 3, 15); place("alchemist", 3, 7);
  const archer = place("archer", 4, 6);
  place("hound", 7, 3, 11); place("cinder", 8, 5);
  const witch = place("witch", 7, 6, 13);
  place("imp", 8, 4); place("hound", 9, 6);
  state.units = state.units.filter((u) => !(u.kind === "imp" && u.x === 9));
  witch.status.marked = 2;
  state.turn = 3;
  state.log = ["Sef Arlo flares the Mire Witch — cover stripped.",
    "Gloom Hound hunts Wren Oka (7 dmg, 88%).",
    "Objective: Rout the ambush among the lantern pines."];
  selectUnit(archer);
  state.forecastTargetId = witch.id;
  state.hover = { x: witch.x, y: witch.y };
}

const shot = params.get("shot");
if (shot) stageShot(shot);
else if (params.get("mission")) startMission(Number(params.get("mission")) || 0);

// Headless playtest hook: lets a test drive real turns and read the result.
window.__lanternBanner = {
  state, startMission, selectUnit, handleTile, handleButton, endTurn,
  planEnemyTurn, forecast,
  summary() {
    return {
      screen: state.screen, turn: state.turn, phase: state.phase,
      players: state.units.filter((u) => u.side === "player" && u.hp > 0).length,
      enemies: state.units.filter((u) => u.side === "enemy" && u.hp > 0).length,
      log: state.log.slice(0, 3),
    };
  },
};

function frame() {
  state.buttons = [];
  ctx.fillStyle = "#0d1622";
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
  drawTopBar(ctx, state);
  if (state.screen === "campaign") {
    drawCampaignScreen(ctx, state);
  } else {
    drawBoard(ctx, state);
    drawSidePanel(ctx, state);
    if (state.screen === "boon") drawBoonScreen(ctx, state);
    if (state.screen === "victory" || state.screen === "defeat") drawEndScreen(ctx, state);
  }
  drawBottomBar(ctx, state);
  if (state.help) drawHelpOverlay(ctx, state);
  for (const f of state.floaters) f.age += 1;
  state.floaters = state.floaters.filter((f) => f.age < 60);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
