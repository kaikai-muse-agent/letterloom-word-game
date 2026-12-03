// input.js — how the player talks to the loom: drag across the board to trace
// a word, type its letters (the loom follows the letters along neighbour
// cells), Enter or the WEAVE IT button to submit, Esc to clear the trace.
// Buttons are hit-tested against the rects render.js exports.

import { areNeighbours, findPaths, wordOfPath } from './grid.js';
import { cellAtPoint, WEAVE_BTN, CLEAR_BTN, HOWTO_BTN, START_BTN, AGAIN_BTN } from './render.js';

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

// The live trace: the cells the player has picked this turn, in order, plus
// the letters typed so far (kept in step so typing can re-route).
export function newTrace() {
  return { path: [], dragging: false, typed: '' };
}

export function traceWord(trace) {
  return wordOfPath(trace.path);
}

// Extend the trace with a cell the pointer just entered: only a fresh cell
// next to the last one joins; tapping the second-to-last cell steps back.
export function traceEnter(trace, cell) {
  if (cell < 0) return;
  const path = trace.path;
  if (path.length >= 2 && path[path.length - 2] === cell) {
    path.pop();
  } else {
    if (path.includes(cell)) return;
    if (path.length === 0 || areNeighbours(path[path.length - 1], cell)) path.push(cell);
    else return;
  }
  trace.typed = wordOfPath(path);
}

// Type one letter: re-route the whole typed string over the board and take
// the route that keeps the current trace when it can (so L-A-N-E finds the
// row-3 L even when the first L picked was the row-1 one), preferring routes
// that weave the most fresh squares. A letter with no route anywhere is
// ignored instead of stranding the trace. `woven` is the loom's woven array,
// or null when no squares are woven yet.
export function traceType(trace, letter, woven = null) {
  const ch = letter.toUpperCase();
  const typed = trace.typed + ch;
  const paths = findPaths(typed);
  if (paths.length === 0) return;
  const freshOf = (p) => (woven ? p.filter((c) => !woven[c]).length : p.length);
  const continuing = paths.find((p) => trace.path.every((cell, i) => p[i] === cell));
  const best = [...paths].sort((a, b) => freshOf(b) - freshOf(a))[0];
  trace.path = continuing && freshOf(continuing) === freshOf(best) ? continuing : best;
  trace.typed = typed;
}

// Wire the canvas + keyboard to a loom. `hooks` is what the game does with
// the trace: submit(), clearTrace(), startGame(), newGame(), showHowto().
export function bindInput(canvas, loom, trace, hooks) {
  const toLocal = (ev) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (ev.clientX - rect.left) * scaleX, y: (ev.clientY - rect.top) * scaleY };
  };

  canvas.addEventListener('mousedown', (ev) => {
    const { x, y } = toLocal(ev);
    if (loom.screen === 'howto' && inside(START_BTN, x, y)) { hooks.startGame(); return; }
    if (loom.screen === 'end' && inside(AGAIN_BTN, x, y)) { hooks.newGame(); return; }
    if (loom.screen !== 'play') return;
    if (inside(WEAVE_BTN, x, y)) { hooks.submit(); return; }
    if (inside(CLEAR_BTN, x, y)) { hooks.clearTrace(); return; }
    if (inside(HOWTO_BTN, x, y)) { hooks.showHowto(); return; }
    const cell = cellAtPoint(x, y);
    if (cell >= 0) {
      trace.dragging = true;
      trace.path = [cell];
      trace.typed = wordOfPath(trace.path);
    }
  });

  canvas.addEventListener('mousemove', (ev) => {
    if (!trace.dragging || loom.screen !== 'play') return;
    const { x, y } = toLocal(ev);
    traceEnter(trace, cellAtPoint(x, y));
  });

  const endDrag = () => { trace.dragging = false; };
  canvas.addEventListener('mouseup', endDrag);
  canvas.addEventListener('mouseleave', endDrag);

  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      if (loom.screen === 'howto') hooks.startGame();
      else if (loom.screen === 'end') hooks.newGame();
      else hooks.submit();
      return;
    }
    if (loom.screen !== 'play') return;
    if (ev.key === 'Escape' || ev.key === 'Backspace') { hooks.clearTrace(); return; }
    if (/^[a-zA-Z]$/.test(ev.key)) traceType(trace, ev.key, loom.woven);
  });
}
