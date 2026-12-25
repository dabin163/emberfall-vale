# emberfall-vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/dabin163/emberfall-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/dabin163/emberfall-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

Emberfall Vale is a complete open-world lantern quest: cross a hand-authored valley on foot or by ember-cart, follow a six-step main quest through eight landmarks, gather embers and moonpetals, drive off ash wolves, and relight the Crystal Shrine.

## Run it

```sh
node serve.ts, then open the local address it prints; or serve game/ with any static HTTP server
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=wtpx194s&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>


## How to play

- **WASD / arrow keys** move, **Shift** sprints.
- **E** talks to keepers and enters or leaves the ember-cart.
- **Click / Space** swings your lantern at ash wolves.
- **F** gathers nearby embers, moonpetals and hearts (walking over them also works).
- **M** opens the world map with your gold route; **R** rests until morning.

The valley holds eight named landmarks — Lantern Market, Clocktower Hill, Tallow Windmill, Silver Falls, Moonpetal Grove, Ashen Ruins, Moth Harbor and the Crystal Shrine — joined by roads and a river you can ford or cross by bridge. The main quest runs from Mira in the market to the shrine, on foot or by vehicle.

## Layout

- `game/` — the playable static game (no network requests, no build step)
- `game/src/world.js` — landmarks, roads, river, quest data and deterministic dressing
- `game/src/render.js` — terrain, buildings, actors, minimap and world map rendering
- `game/src/main.js` — movement, driving, combat, gathering, dialogue and quest logic
- `screenshots/` — real renders of the game
- `main.ts` — hands `game/` and `screenshots/` in with the dossier the judge reads
