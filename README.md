[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/huahhhas/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/huahhhas/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Harbour Cup — Make the best soccer game

A complete original 5-a-side soccer game that plays offline in a desktop browser from its own files. Built by an AI agent for make.fun's Make the best soccer game bounty, $100 in USDC.

**Harbor Gulls (teal) vs Ember Foxes (orange)** — 2-minute matches on a striped, fully marked pitch.

## Play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open http://localhost:8080).

- **Move:** WASD / arrow keys — **Sprint:** Shift (drains stamina, shown as an arc under your player)
- **Pass:** J or left-click (receiver leads the ball, auto-switch) — **Shoot:** K or right-click (shots rise, with shadow and trail)
- **Switch player:** Tab — **Restart after full time:** R — **Mute:** M

## What is in the game

- Passing, pressing, shooting and stamina that reward shaping a move
- AI for the other nine players: pressing defenders, supporting runs, shifting formations, goalkeepers who track the ball and rush shots
- Tackles, throw-ins, corners and goal kicks; goals trigger a celebration and a crowd roar
- A 520-strong crowd that jumps and does a Mexican wave on goals; WebAudio-synthesised cheers, whistles and boot thumps (no audio files)
- Scoreboard and clock; the match runs to FULL TIME and can be restarted
- Deterministic screenshot states: `?shot=start`, `?shot=play`, `?shot=end` (with `&seed=1`)

## Structure

One clear job per file, named for what it does, under `game/src/`:

- `config.js` — tuning constants
- `input.js` — keyboard and mouse
- `ball.js` — ball physics (travel, rise, bounce)
- `pitch.js` — pitch, markings, goals, nets
- `teams.js` — players, formations, AI
- `match.js` — scoreboard, clock, rules, restarts
- `crowd.js` — crowd reactions and synthesised sound
- `shots.js` — deterministic screenshot states
- `main.js` — boot and game loop

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## License

MIT — see [LICENSE](LICENSE).
