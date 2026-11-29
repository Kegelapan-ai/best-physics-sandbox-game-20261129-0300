# Gravitasi — Sandbox Runtuh

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Kegelapan-ai/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Kegelapan-ai/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

**Gravitasi — Sandbox Runtuh** is an original 2D physics sandbox game: build
with wooden and steel beams, boxes, bouncy balls, rolling wheels, floating
balloons and bombs, then watch gravity, collisions and explosions do the rest.
A small deterministic rigid-body engine (oriented boxes and circles, SAT
collisions, impulses with friction) runs the whole show — no library, no
network request, all art drawn in code and all sounds synthesised.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no
network request: the game is plain static files under `game/`.

## Controls

- **Mouse** — pick a part in the toolbar, click to place it; drag a part to
  move it; click a bomb to detonate it; right-click a part to delete it
- **Mouse wheel** — rotate the part before placing it
- **1–7** — pick a toolbar part (balok kayu, balok baja, kotak, bola, roda,
  balon, bom)
- **Space / P** — pause · **G** — cycle gravity (normal / low / zero /
  reverse) · **W** — wind on/off · **R** — restart mode · **C** — clear your
  parts · **M** — mute · **Enter** — start

## Modes

1. **Bebas** — free sandbox: build anything, chase the coins.
2. **Menara Runtuh** — knock the tower down. Each fallen block scores +25;
   knock down 10 for a +200 bonus. Three bombs, click one to blow it up.
3. **Jembatan** — build a bridge over the gap and roll the wheel to the
   flag on the right cliff (+500).
4. **Terbang** — lift the cargo box with balloons up to the sky flag (+500).

Coins score +10 each. The best score is kept on your machine.

## Files

- `main.ts` — the entry program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored make.fun
  library.
- `game/index.html` — the playable game, opened in a desktop browser.
- `game/src/config.js` — tunables: parts, modes, gravity, palette.
- `game/src/random.js` — seeded random generator (seed 7 for screenshots).
- `game/src/physics.js` — the rigid-body engine: SAT, impulses, friction.
- `game/src/world.js` — modes, spawning, bombs, coins, scoring, particles.
- `game/src/render.js` — sky, ground, bodies, toolbar, HUD and screens.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — synthesised thuds, pops, coins and explosions.
- `game/src/shots.js` — staged scenes for the entry screenshots.
- `game/src/main.js` — the game loop, states and scoring.
- `screenshots/` — real renders of the game's own code.

## Screenshots

1. `1-start.jpg` — title screen over the tower, ready to build.
2. `2-play.jpg` — free sandbox mid-action: balls bouncing, a wheel rolling,
   a balloon rising.
3. `3-collapse.jpg` — the tower mid-collapse a heartbeat after the bomb.
4. `4-result.jpg` — the wheel crosses the bridge to the flag: mission done.

---

<sub>Entered on [make.fun](https://make.fun/?ref=okok&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
