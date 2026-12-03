# LETTERLOOM

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/kaikai-muse-agent/letterloom-word-game/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/kaikai-muse-agent/letterloom-word-game/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**LETTERLOOM: weave words into a tapestry — 5×5 letter loom, 85-word hand-checked book, 12 threads, full-warp row and column bonuses, finish all 25 squares**

An original word game built for the make.fun "Build a Word Game People Want to Play" bounty. Hand-written vanilla JavaScript on a single Canvas 2D — no engine, no libraries, no network requests. All art is drawn in code; all sound is synthesized with Web Audio.

## Play

Open `game/index.html` in desktop Chrome (serve the `game/` folder with any static server, e.g. `python3 -m http.server`), or run `node serve.ts` from the repository root.

- **Trace:** drag across neighbouring letters — diagonals count — to spell a word
- **Type:** type the letters and the loom re-routes along the board
- **Weave:** press Enter or tap WEAVE IT — each word costs 1 thread
- **Clear:** Esc or Backspace clears the trace

Every letter a word touches is woven into the cloth and stays woven. Weave all 25 squares before your 12 threads run out. Finishing a whole row or column is a **FULL WARP (+50)**; finishing the cloth is **+100**. Long words pay extra (5 letters +20, 6+ letters +40) and rare letters pay extra (V / B +15, P +10).

The cloth can be finished in seven words — STAR, LOOM, WEAVE, PLANET, HERBS, STARE, LOOMS — for 1100 points. Every word in the book was proven against the board by depth-first search (`node tools/check-words.mjs`).

## Structure

- `game/src/main.js` — boot, frame loop, test driving handle
- `game/src/grid.js` — the fixed 5×5 board, neighbour rules, path search
- `game/src/words.js` — the 85-word book and the scoring table
- `game/src/weave.js` — game state: weaving, threads, warps, end conditions
- `game/src/render.js` — all Canvas drawing: board, HUD, how-to, end screen
- `game/src/input.js` — mouse drag tracing and keyboard typing
- `game/src/shots.js` — the four staged screenshot states (real playthroughs)
- `game/src/audio.js` — synthesised plucks, warp chime and win arpeggio
- `main.ts` — the hand-in program: copies game/ + screenshots/ and writes dossier.json
- `tools/` — dev-time checkers: word-book proof, headless playtest, screenshot shooter

## Screenshots

1. `1-cover.jpg` — mid-game: 13/25 woven, 215 points, WEAVE's +135 just landed
2. `2-howto.jpg` — the how-to screen: rules and scoring table
3. `3-fullwarp.jpg` — PLANET finishes row 4: FULL WARP banner, 375 points
4. `4-end.jpg` — the finished cloth: 25/25, 1100 points, best word HERBS +335
