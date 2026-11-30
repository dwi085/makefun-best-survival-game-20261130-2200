[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/dwi085/makefun-best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/dwi085/makefun-best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# Ember Isle — a survival game

Entry for make.fun's **"Make the best survival game"** bounty. Stranded on a wild isle: gather wood, stone and berries by day, build a campfire and a shelter, eat and cook to stay fed — and survive the wolves that come out at night. How many days can you last?

## Play it

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network, no account, no build step — plain static files.

## Controls

- **WASD / arrows** — move (or click the ground to walk there)
- **E** — gather: chop pine, break rock, pick berries; sleep in a shelter at night
- **Space** — swing your axe (wolves take 3 hits; a slain wolf drops raw meat)
- **1** — build a campfire (5 wood + 3 stone; wolves fear its light, it heals you nearby)
- **2** — build a shelter (8 wood + 2 stone; sleep the night away, wake healed)
- **3** — eat berries (+30 hunger)
- **4** — cook meat at a campfire (+48 hunger)
- **P** — pause · **M** — mute · **R** — restart after game over

## The loop

Hunger drains over time; at zero hunger your health drains. Days last 150 seconds (92 of daylight). Each night more wolves hunt you, but a campfire keeps them at bay and a shelter lets you skip the night. Dawn regrows trees and bushes. You lose when your health hits zero — your score is the days you survived.

## Files

- `game/` — the game itself: `index.html` plus `src/` (config, seeded world generation, entities, crafting, audio, input, rendering, screenshot scenes, main loop)
- `main.ts` — the make.fun hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` with the vendored kit library
- `screenshots/` — four real renders of the game: morning gathering, dusk campfire, night wolves, day-two camp
- `vendor/makefun-game.ts` — the kit library, unchanged

## License

MIT — see `LICENSE`.
