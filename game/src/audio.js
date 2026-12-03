// audio.js — LETTERLOOM's sounds, synthesised with plain Web Audio (no audio
// files, no network). A short pluck when a word weaves in, a two-note chime
// for a full warp, a low thud for a rejected word. Silent until the player
// first interacts, as browsers require.

let ctx = null;

function ensureCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function blip(freq, startAt, dur, type, vol) {
  const ac = ensureCtx();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(vol, startAt + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(startAt);
    osc.stop(startAt + dur + 0.05);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

export function playWeave() {
  const ac = ensureCtx();
  if (!ac) return;
  const t = ac.currentTime;
  blip(523.25, t, 0.18, 'triangle', 0.12);
  blip(783.99, t + 0.07, 0.22, 'triangle', 0.10);
}

export function playWarp() {
  const ac = ensureCtx();
  if (!ac) return;
  const t = ac.currentTime;
  blip(392.0, t, 0.2, 'triangle', 0.12);
  blip(523.25, t + 0.09, 0.2, 'triangle', 0.12);
  blip(659.25, t + 0.18, 0.3, 'triangle', 0.12);
}

export function playBad() {
  const ac = ensureCtx();
  if (!ac) return;
  blip(160, ac.currentTime, 0.16, 'sine', 0.09);
}

export function playWin() {
  const ac = ensureCtx();
  if (!ac) return;
  const t = ac.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => blip(f, t + i * 0.11, 0.3, 'triangle', 0.11));
}
