// weave.js — one game of LETTERLOOM: the cloth, the thread budget, the score,
// and what counts as a finished row, column or cloth.
//
// Rules (also printed on the how-to screen):
//   * Drag across neighbouring letters (diagonals count) to spell a word,
//     then press Enter or tap WEAVE IT. A word costs one thread.
//   * Every letter a word touches is woven into the cloth and stays woven.
//   * Weave all 25 squares before the 12 threads run out.
//   * Finishing a whole row or column is a FULL WARP (+50). Finishing the
//     cloth is +100. Long words and rare letters (V, B, P) pay extra.

import { GRID_SIZE, cellRow, cellCol, isLegalPath, wordOfPath } from './grid.js';
import { isKnownWord, scoreWord, WARP_BONUS, CLOTH_BONUS } from './words.js';

export const THREADS_START = 12;
export const TOTAL_SQUARES = GRID_SIZE * GRID_SIZE;

export function newLoom() {
  return {
    screen: 'howto', // 'howto' | 'play' | 'end'
    woven: new Array(TOTAL_SQUARES).fill(false),
    wovenCount: 0,
    threadsLeft: THREADS_START,
    score: 0,
    words: [], // { word, points, cells, warps: ['row 1' | 'col 3'] }
    usedWords: new Set(),
    bestWord: null,
    bestPoints: 0,
    warpsDone: new Set(), // 'r0'..'r4', 'c0'..'c4'
    warpFlash: null, // { label, until } — the FULL WARP banner, or null
    clothDone: false,
    message: '', // feedback line under the board ('Not a word', 'Already woven', ...)
    messageKind: 'info', // 'info' | 'good' | 'bad'
    floaters: [], // { text, x, y, born, life } — rising +points text
    endedAt: null,
  };
}

// Rows and columns of the board, as cell lists, for warp checks.
export function rowCells(row) {
  const out = [];
  for (let c = 0; c < GRID_SIZE; c++) out.push(row * GRID_SIZE + c);
  return out;
}
export function colCells(col) {
  const out = [];
  for (let r = 0; r < GRID_SIZE; r++) out.push(r * GRID_SIZE + col);
  return out;
}

// The warps (whole rows/columns) a set of newly woven cells completes,
// skipping ones already celebrated.
function freshWarps(loom, freshCells) {
  const found = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    const key = `r${r}`;
    if (!loom.warpsDone.has(key) && rowCells(r).every((c) => loom.woven[c])) {
      found.push({ key, label: `ROW ${r + 1}` });
    }
  }
  for (let c = 0; c < GRID_SIZE; c++) {
    const key = `c${c}`;
    if (!loom.warpsDone.has(key) && colCells(c).every((cell) => loom.woven[cell])) {
      found.push({ key, label: `COLUMN ${c + 1}` });
    }
  }
  return found;
}

// Submit a path the player traced. Returns a small report the renderer and
// the sound player read: { ok, word, points, reason }.
// A bad word never costs a thread; a good one always costs exactly one.
export function submitPath(loom, path, nowMs) {
  if (loom.screen !== 'play') return { ok: false, reason: 'not-playing' };
  if (!isLegalPath(path)) return { ok: false, reason: 'bad-path' };
  const word = wordOfPath(path);
  if (word.length < 3) {
    loom.message = `"${word}" is too short — words need 3 letters or more.`;
    loom.messageKind = 'bad';
    return { ok: false, word, reason: 'too-short' };
  }
  if (!isKnownWord(word)) {
    loom.message = `"${word}" is not in the loom's word book. Try another path.`;
    loom.messageKind = 'bad';
    return { ok: false, word, reason: 'not-a-word' };
  }
  if (loom.usedWords.has(word)) {
    loom.message = `"${word}" is already woven in. Find a new word.`;
    loom.messageKind = 'bad';
    return { ok: false, word, reason: 'duplicate' };
  }
  if (loom.threadsLeft <= 0) {
    loom.message = 'No threads left!';
    loom.messageKind = 'bad';
    return { ok: false, word, reason: 'no-threads' };
  }
  const fresh = path.filter((c) => !loom.woven[c]);
  if (fresh.length === 0) {
    loom.message = `"${word}" is already fully woven in — find letters not yet woven.`;
    loom.messageKind = 'bad';
    return { ok: false, word, reason: 'already-woven' };
  }

  // Weave the word in: mark its cells, count the fresh squares.
  for (const c of path) loom.woven[c] = true;
  loom.wovenCount += fresh.length;
  loom.threadsLeft -= 1;
  loom.usedWords.add(word);

  let points = scoreWord(word);
  const warps = freshWarps(loom, fresh);
  for (const w of warps) {
    loom.warpsDone.add(w.key);
    points += WARP_BONUS;
  }
  const finishedCloth = loom.wovenCount === TOTAL_SQUARES;
  if (finishedCloth) {
    points += CLOTH_BONUS;
    loom.clothDone = true;
  }
  loom.score += points;
  loom.words.push({ word, points, cells: fresh.length, warps: warps.map((w) => w.label) });
  if (points > loom.bestPoints) { loom.bestPoints = points; loom.bestWord = word; }
  loom.floaters.push({ text: `+${points}`, x: 0, y: 0, born: nowMs, life: 1100 });

  if (warps.length > 0) {
    loom.warpFlash = { label: warps.map((w) => w.label).join(' + '), until: nowMs + 1800 };
    loom.message = `FULL WARP! ${warps.map((w) => w.label).join(' and ')} complete — +${WARP_BONUS} each.`;
    loom.messageKind = 'good';
  } else if (finishedCloth) {
    loom.message = `The cloth is finished! +${CLOTH_BONUS} cloth bonus.`;
    loom.messageKind = 'good';
  } else {
    loom.message = `"${word}" woven — ${points} points, ${fresh.length} new square${fresh.length === 1 ? '' : 's'}.`;
    loom.messageKind = 'good';
  }

  if (finishedCloth || loom.threadsLeft <= 0) {
    loom.screen = 'end';
    loom.endedAt = nowMs;
  }
  return { ok: true, word, points, fresh: fresh.length, warps, finishedCloth };
}

// Advance timers (banner expiry, floater fade). Pure time step, no input.
export function tickLoom(loom, nowMs) {
  if (loom.warpFlash && nowMs >= loom.warpFlash.until) loom.warpFlash = null;
  loom.floaters = loom.floaters.filter((f) => nowMs - f.born < f.life);
}

// One line the end screen shows: how the game ended.
export function endLine(loom) {
  if (loom.clothDone) return 'THE CLOTH IS FINISHED';
  return `OUT OF THREAD — ${TOTAL_SQUARES - loom.wovenCount} SQUARE${TOTAL_SQUARES - loom.wovenCount === 1 ? '' : 'S'} LEFT UNWOVEN`;
}
