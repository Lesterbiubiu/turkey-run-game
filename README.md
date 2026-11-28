# Don't Be Dinner! — The Great Turkey Escape

A turkey escape game for the make.fun bounty
[Make the best turkey escape game](https://make.fun/bounty/turkey-run-game-01).
Thanksgiving is coming, the farmer is behind you, the oven is warm and the
carving knife is swinging. Run 1000 metres through the farm at dusk and live.

## How to play

| Input | Action |
|---|---|
| Space / ↑ / click / tap | Jump (press again mid-air for a double jump) |
| ↓ / S | Slide under trouble |
| P or Esc | Pause |
| M | Mute / unmute |
| R | Restart |

On a phone, use the on-screen **JUMP** and **SLIDE** buttons.

## The run

- **The farmer** chases you the whole way. Every stumble brings him closer —
  lose all 3 hearts and he catches you.
- **Obstacles:** hay bales and fences (jump), the brick **oven** (double jump),
  the swinging **carving knife** (time your pass), **mud puddles** (they slow
  you down) and scarecrows.
- **Pickups:** corn (+10, combos pay more), pumpkins (+25), golden feathers
  (+50 and a heart back).
- **Escape:** reach 1000 m and Thanksgiving is cancelled — for this turkey.
- The sky changes as you run: dawn gold, noon blue, long dusk. Best score and
  best distance are saved in your browser.

## Sound

All sounds are synthesised live with WebAudio — gobbles, jumps, coin dings,
thuds and a fanfare. No audio files, no network requests.

## Run it locally

```sh
node serve.ts            # http://localhost:8080
```

No build step: `game/` is plain static files. `node main.ts` hands the game
in (copies `game/` + `screenshots/` to the output directory and writes
`dossier.json` with the kit's `vendor/makefun-game.ts`).

## Layout

- `game/index.html` — page, canvas, touch buttons
- `game/style.css` — page layout
- `game/src/config.js` — tuning constants and helpers
- `game/src/audio.js` — synthesised sound effects
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/turkey.js` — the turkey: physics and drawing
- `game/src/farmer.js` — the chaser and his lunge
- `game/src/world.js` — obstacles, pickups, spawning, collisions
- `game/src/render.js` — sky, parallax farm, HUD, title and end screens
- `game/src/main.js` — states, the loop, scoring, endings, `?shot=` hooks
- `main.ts` — the hand-in program
- `serve.ts` — local static server
- `screenshots/` — title, gameplay, caught and escaped, rendered from this code
