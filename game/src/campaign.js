// Campaign meta that lives between battles: the roster ledger, boons won
// after each mission, stars for beating par, and embers banked for style.
import { MISSIONS, BOONS } from "./data-maps.js";
import { PLAYER_CLASSES } from "./data-units.js";

export function newCampaign() {
  return {
    missionIndex: 0,
    boons: [],
    stars: {},
    embers: 0,
    victories: 0,
    fallen: [],
    ledger: ["The banner is lit. Six bearers answer the ninth tide."],
  };
}

export function applyBoonsToUnit(campaign, unit) {
  const has = (id) => campaign.boons.includes(id);
  if (unit.side !== "player") return unit;
  if (has("oil")) unit.atk += 1;
  if (has("glass")) unit.hit += 8;
  if (has("boots") && ["archer", "cleric", "alchemist"].includes(unit.kind)) unit.move += 1;
  if (has("plate") && ["knight", "warden"].includes(unit.kind)) {
    unit.maxHp += 4; unit.hp += 4; unit.def += 1;
  }
  return unit;
}

export function boonChoices(campaign, rng) {
  const pool = BOONS.filter((b) => !campaign.boons.includes(b.id));
  const picks = [];
  const copy = [...pool];
  while (picks.length < Math.min(3, copy.length)) {
    const i = Math.floor(rng() * copy.length);
    picks.push(copy.splice(i, 1)[0]);
  }
  return picks;
}

export function recordVictory(campaign, mission, turns, survivors) {
  const stars = turns <= mission.par ? 3 : turns <= mission.par + 3 ? 2 : 1;
  campaign.stars[mission.id] = Math.max(campaign.stars[mission.id] || 0, stars);
  campaign.victories += 1;
  const embers = 40 + stars * 25 + survivors * 10;
  campaign.embers += embers;
  campaign.ledger.unshift(
    mission.name + " won in " + turns + " turns · " + stars + "★ · +" + embers + " embers");
  return { stars, embers };
}

export function totalStars(campaign) {
  return Object.values(campaign.stars).reduce((a, b) => a + b, 0);
}

export function rosterLines(campaign) {
  return Object.values(PLAYER_CLASSES).map((c) => {
    const fallen = campaign.fallen.includes(c.id);
    return {
      name: c.bearer, role: c.name, glyph: c.glyph, color: c.color,
      state: fallen ? "Fallen — returns next mission" : "Ready",
    };
  });
}

export function campaignProgress(campaign) {
  return {
    done: Object.keys(campaign.stars).length,
    total: MISSIONS.length,
    stars: totalStars(campaign),
    maxStars: MISSIONS.length * 3,
    embers: campaign.embers,
    boons: campaign.boons.map((id) => BOONS.find((b) => b.id === id)?.name || id),
  };
}
