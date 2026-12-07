[![best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/fadliferdian28/best-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/fadliferdian28/best-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# Alley Kickabout — Ember Street League

A complete 5-a-side street soccer game that plays offline in a desktop browser
from its own files. Ember Foxes vs Harbor Gulls, 90 seconds on the clock, one
ball, two goals, and a match that ends with a full-time whistle.

Built for the make.fun bounty
[best-soccer-game-20261207-1600](https://make.fun/bounty/best-soccer-game-20261207-1600)
("Make the best soccer game").

## How to play

- **WASD / arrow keys** — run the ringed Fox
- **Space** — shoot at the far goal (when your Fox has the ball)
- **Shift** — sprint
- **Tab** — swap the ring to another Fox
- **Mouse drag** — steer the ringed Fox toward the pointer
- **Enter** — kick off from the title screen
- **R** — play again after full time

The Foxes' keeper shuffles the goal line and dives at close shots; your
teammates press the ball, hold their shape, and shoot when the goal opens up.
A goal stops the clock for a celebration, then the conceding side kicks off.
When the clock hits zero the whistle blows for full time.

## Play it

```sh
node serve.ts        # serves this repo at http://localhost:8080
```

Then open http://localhost:8080/game/ in desktop Chrome. No network requests:
every script, sound and pixel is a file under `game/` (sounds are synthesised
live with WebAudio).

## Layout

- `game/` — the playable game as static files (`index.html` + `src/*.js`)
- `game/src/shots.js` — deterministic screenshot scenes behind
  `?shot=kickoff|play|goal|fulltime&seed=1`: each plays the real rules forward
  from a fresh world with a fixed seed and a simple autopilot
- `screenshots/` — 4 real renders of the game's own code
- `main.ts` — the entry program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` with the kit's vendored library
- `vendor/makefun-game.ts` — the kit's copy, unchanged
- `shots.json` — the screenshot scenes and their URLs

## Screenshots

The four scenes in `screenshots/` are renders of the game itself, staged with
`?shot=...&seed=1` and captured in headless Chrome at 1280×800:

1. `1-kickoff.jpg` — kickoff, Foxes to start
2. `2-play.jpg` — mid-match, the ringed Fox driving at the Gulls' goal
3. `3-goal.jpg` — a goal, and the celebration banner
4. `4-fulltime.jpg` — the final whistle and the result

## License

MIT — see [LICENSE](LICENSE).
