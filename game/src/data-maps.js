// Four campaign missions on a 12 by 9 grid. Terrain letters match TERRAIN in
// data-units.js. Each mission names its objective in plain words, because a
// tactics map that ends needs a finish line the player can read at a glance.
export const BOARD_W = 12;
export const BOARD_H = 9;

export const MISSIONS = [
  {
    id: "ford", name: "1 · The Lantern Ford", par: 6,
    objective: "Rout the ash-born at the ford",
    story: "The ninth tide took the road. Carry the banner across the ford before the ash-born snuff it.",
    rows: [
      "..f....ww...",
      ".f...f.ww.h.",
      "....h..==...",
      "..f....ww.f.",
      ".s....f==...",
      "....f..ww...",
      ".h.....ww.f.",
      "...f...==...",
      "..f..h.ww...",
    ],
    player: [
      ["knight", 1, 4], ["archer", 0, 2], ["cleric", 0, 5],
      ["alchemist", 1, 6], ["ranger", 2, 3], ["warden", 2, 5],
    ],
    enemy: [
      ["imp", 9, 2], ["imp", 10, 6], ["hound", 9, 4],
      ["cinder", 11, 3], ["imp", 8, 7],
    ],
  },
  {
    id: "pines", name: "2 · Pines of the Ninth Tide", par: 7,
    objective: "Rout the ambush among the lantern pines",
    story: "Something nests in the pines and it hates lamplight. Flare marks strip its cover away.",
    rows: [
      ".ff..h..ff..",
      "f..f....f.h.",
      "..f.ff......",
      ".h...ee..f..",
      "...f.ee...s.",
      "..ff....f...",
      ".f...h...ff.",
      "....f..f....",
      ".s..f....h..",
    ],
    player: [
      ["knight", 1, 4], ["archer", 0, 6], ["cleric", 0, 3],
      ["alchemist", 1, 7], ["ranger", 2, 4], ["warden", 2, 5],
    ],
    enemy: [
      ["hound", 8, 2], ["hound", 9, 6], ["cinder", 10, 4],
      ["witch", 11, 2], ["imp", 8, 5], ["imp", 9, 3],
    ],
  },
  {
    id: "harbour", name: "3 · The Drowned Harbour", par: 8,
    objective: "Defeat the Ashen Captain",
    story: "The harbour wall still stands above the tide. The Captain waits on it, counting banners.",
    rows: [
      "..f..ww..h..",
      "....#ww.....",
      ".h...==..f..",
      "....#ww..#..",
      ".s..#ww..#s.",
      ".....==.....",
      "..f.#ww..f..",
      "....#ww..h..",
      ".h..fww.....",
    ],
    player: [
      ["knight", 1, 4], ["archer", 0, 2], ["cleric", 0, 6],
      ["alchemist", 1, 7], ["ranger", 2, 3], ["warden", 2, 5],
    ],
    enemy: [
      ["hollow", 8, 4], ["cinder", 10, 2], ["witch", 10, 6],
      ["hound", 8, 7], ["captain", 10, 4], ["imp", 8, 1],
    ],
  },
  {
    id: "bannerfall", name: "4 · Bannerfall at Dawn", par: 9,
    objective: "Defeat the Captain and rout the rest",
    story: "Dawn, ember beds, and every ash-born thing left in the marsh. Light the last shrine by winning.",
    rows: [
      ".f..ee...f..",
      "...f..h.....",
      ".h...ee..ff.",
      "..ff....h...",
      ".s...ee...s.",
      "....h....f..",
      ".ff...ee....",
      ".....f...h..",
      "..h..f...f..",
    ],
    player: [
      ["knight", 1, 4], ["archer", 0, 2], ["cleric", 0, 6],
      ["alchemist", 1, 7], ["ranger", 2, 3], ["warden", 2, 5],
    ],
    enemy: [
      ["hollow", 9, 3], ["imp", 9, 5], ["witch", 11, 4],
      ["cinder", 10, 1], ["hound", 8, 7], ["captain", 10, 4],
      ["imp", 8, 2],
    ],
  },
];

export const BOONS = [
  { id: "oil", name: "Bright Oil", text: "+1 Atk for every lantern-bearer, forever." },
  { id: "boots", name: "Marsh Boots", text: "+1 Move for the Archer, Cleric and Alchemist." },
  { id: "plate", name: "Harbour Plate", text: "+4 Max HP and +1 Def for Knight and Warden." },
  { id: "glass", name: "Ground Glass", text: "+8 Hit for everyone. Cover matters less." },
  { id: "embers", name: "Banked Embers", text: "Abilities recharge 1 turn faster." },
  { id: "tide", name: "Tide Blessing", text: "Shrines heal 8, and the Cleric mends for 13." },
];

export function missionById(id) {
  return MISSIONS.find((m) => m.id === id) || MISSIONS[0];
}
