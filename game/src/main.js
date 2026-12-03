// main.js — LETTERLOOM's entry point: builds the loom, wires input and sound,
// runs the frame loop, and exposes a small driving handle for tests
// (window.__letterloom) so a headless browser can play a whole game for real.

import { newLoom, submitPath, tickLoom } from './weave.js';
import { render, W, H, cellCenter } from './render.js';
import { newTrace, traceWord, traceType, bindInput } from './input.js';
import { buildShotState, shotFromUrl } from './shots.js';
import { playWeave, playWarp, playBad, playWin } from './audio.js';

const canvas = document.getElementById('loom');
const ctx = canvas.getContext('2d');

const shot = shotFromUrl();
let loom;
let trace = newTrace();
let frozenMs = null;

if (shot) {
  const staged = buildShotState(shot);
  loom = staged.loom;
  frozenMs = staged.frozenMs;
  if (staged.tracePath) trace.path = [...staged.tracePath];
} else {
  loom = newLoom();
}

let lastFrame = performance.now();

function nowMs() {
  return frozenMs ?? performance.now();
}

function frame(now) {
  const dt = Math.min(100, now - lastFrame);
  lastFrame = now;
  void dt;
  tickLoom(loom, nowMs());
  render(ctx, loom, trace.path, traceWord(trace), nowMs());
  if (frozenMs === null) requestAnimationFrame(frame);
}

function clearTrace() {
  trace.path = [];
  trace.dragging = false;
  trace.typed = '';
}

function submit() {
  if (loom.screen !== 'play' || trace.path.length === 0) return;
  const report = submitPath(loom, [...trace.path], nowMs());
  const lastCell = trace.path[trace.path.length - 1];
  const at = cellCenter(lastCell);
  const floater = loom.floaters[loom.floaters.length - 1];
  if (floater && report.ok) {
    floater.x = at.x;
    floater.y = at.y - 10;
  }
  if (report.ok) {
    if (report.warps.length > 0) playWarp();
    else playWeave();
    if (report.finishedCloth) playWin();
  } else if (['not-a-word', 'too-short', 'duplicate', 'already-woven'].includes(report.reason)) {
    playBad();
  }
  clearTrace();
}

bindInput(canvas, loom, trace, {
  submit,
  clearTrace,
  startGame: () => { loom.screen = 'play'; },
  newGame: () => {
    const fresh = newLoom();
    fresh.screen = 'play';
    loom = fresh;
    clearTrace();
  },
  showHowto: () => { loom.screen = 'howto'; },
});

// A driving handle for headless tests: play the game for real, step the
// timers by hand, read the state back. Nothing here paints fake state.
window.__letterloom = {
  get state() { return loom; },
  get trace() { return trace; },
  submit,
  clearTrace,
  typeWord(word) {
    // Type the word letter by letter through the same trace the keyboard
    // uses, then submit it. Returns the submit report.
    clearTrace();
    for (const ch of word) traceType(trace, ch, loom.woven);
    const before = loom.words.length;
    submit();
    return loom.words.length > before ? loom.words[loom.words.length - 1] : null;
  },
  step(ms) {
    tickLoom(loom, nowMs() + ms);
    render(ctx, loom, trace.path, traceWord(trace), nowMs() + ms);
  },
};

requestAnimationFrame(frame);
