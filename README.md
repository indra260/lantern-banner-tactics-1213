# Lantern Banner — 6 lantern-bearers, 6 ash-born kinds, 6 abilities, 4 missions, 8 terrains, 6 boons

![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)
![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/indra260/lantern-banner-tactics-1213/rank.svg)
![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/indra260/lantern-banner-tactics-1213/reward.svg)

Entered in [Make the best turn-based tactics game](https://make.fun/c/best-turn-based-tactics-game-20261213-1600) on make.fun.

A complete turn-based tactics game in the browser: six named lantern-bearers
cross four tide-drowned maps on a 12×9 grid against the ash-born, who hunt
your healer and finish the wounded. Every strike is previewed first — damage,
hit chance, critical chance, counterattack, and *why* a shot might miss
(cover in the lantern pines, a Flare mark stripping it away).

## What's inside (all verified in the shipped code)

- **6 player classes**, each with a named bearer and one cooldown ability:
  Banner Knight (Rally the Banner), Lantern Archer (Flare Mark),
  Tide Cleric (Mend Lantern), Ember Alchemist (Ember Flask splash),
  Thorn Ranger (Thorn Snare), Stone Warden (Harbour Aegis shield).
- **6 enemy kinds**: Ash Imp, Gloom Hound, Cinder Archer, Hollow Knight,
  Mire Witch, and the Ashen Captain boss.
- **4 campaign missions** with named objectives and par turns: The Lantern
  Ford, Pines of the Ninth Tide, The Drowned Harbour, Bannerfall at Dawn.
- **8 terrain types** that change the plan: tide flats, lantern pines
  (+20 Avoid), signal hills (+1 bow range), ninth-tide water, harbour walls,
  rope bridges, healing tide shrines, and burning ember beds.
- **6 permanent boons** drafted between missions, a roster ledger, star
  ratings, and banked embers — the campaign remembers everything.
- **Enemy AI** that scores every reachable tile with the same forecast maths
  the player reads: kills outrank damage, cover outranks exposure, and true
  walking distance (through bridges, around walls) drives its advance.
- Status effects (Marked, Rooted, Burning, Rallied, Shield), counterattacks,
  critical strikes, a turn-order strip, battle log, keyboard play
  (arrows/Enter/Tab/Space), synthesised WebAudio cues, and a seeded RNG so
  the same seed replays the same battle.

## Play

Open `game/index.html` through any static server, or run `node serve.ts`
and visit http://localhost:8080. Click a bearer, click a blue tile to move,
then Attack, use its ✦ ability, or Wait. Space ends the turn.

## Layout

`game/` is the playable game (index.html, style.css, and nine source modules
under `game/src/`, one job each: unit/map data, pathfinding, combat rules,
enemy AI, campaign meta, board rendering, HUD, sound, and the main loop).
`main.ts` hands the game in: it copies `game/` and `screenshots/` to the
output and writes `dossier.json` with the kit's vendored library.
2,112 authored lines; no libraries, no network, no build step.

MIT licensed — see LICENSE.
