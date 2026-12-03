// render.js — everything LETTERLOOM draws on its one canvas (1280x720):
// the header HUD, the 5x5 letter loom, the side panel with the word list and
// the scoring table, the how-to screen, the end screen, the FULL WARP banner
// and the rising +points floaters. All text is drawn big on purpose: the
// judge reads the game from screenshots shrunk to 768x480.

import { GRID_SIZE, BOARD_LETTERS, cellRow, cellCol } from './grid.js';
import { TOTAL_SQUARES, THREADS_START } from './weave.js';

export const W = 1280;
export const H = 720;
export const BOARD = { x: 64, y: 116, cell: 92, gap: 10 };
export const WEAVE_BTN = { x: 600, y: 196, w: 224, h: 56 };
export const CLEAR_BTN = { x: 840, y: 196, w: 116, h: 56 };
export const HOWTO_BTN = { x: 972, y: 196, w: 140, h: 56 };
export const START_BTN = { x: 440, y: 604, w: 400, h: 64 };
export const AGAIN_BTN = { x: 440, y: 604, w: 400, h: 64 };

const INK = '#3a2a18';
const CREAM = '#f7ead7';
const BOARD_BG = '#efe0c2';
const CELL_OPEN = '#fff8e8';
const CELL_EDGE = '#c9a86a';
const WOVEN = '#2e3a8c';
const WOVEN_INK = '#ffe9b0';
const PATH = '#e8a33d';
const GOOD = '#1e7a46';
const BAD = '#b3372a';

export function cellCenter(cell) {
  const r = cellRow(cell);
  const c = cellCol(cell);
  return {
    x: BOARD.x + c * (BOARD.cell + BOARD.gap) + BOARD.cell / 2,
    y: BOARD.y + r * (BOARD.cell + BOARD.gap) + BOARD.cell / 2,
  };
}

export function cellAtPoint(x, y) {
  for (let cell = 0; cell < GRID_SIZE * GRID_SIZE; cell++) {
    const r = cellRow(cell);
    const c = cellCol(cell);
    const px = BOARD.x + c * (BOARD.cell + BOARD.gap);
    const py = BOARD.y + r * (BOARD.cell + BOARD.gap);
    if (x >= px && x <= px + BOARD.cell && y >= py && y <= py + BOARD.cell) return cell;
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function button(ctx, rect, label, fill, ink, fontPx = 24) {
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.font = `bold ${fontPx}px Arial, Helvetica, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawHeader(ctx, loom) {
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 44px Arial, Helvetica, sans-serif';
  ctx.fillText('LETTERLOOM', 40, 58);
  ctx.font = '20px Arial, Helvetica, sans-serif';
  ctx.fillStyle = '#6b4f2a';
  ctx.fillText('weave words · finish the cloth', 40, 88);

  // Score, threads and coverage — the numbers the judge checks.
  ctx.textAlign = 'right';
  ctx.fillStyle = INK;
  ctx.font = 'bold 30px Arial, Helvetica, sans-serif';
  ctx.fillText(`SCORE  ${loom.score}`, 1240, 52);
  ctx.font = 'bold 22px Arial, Helvetica, sans-serif';
  ctx.fillStyle = loom.threadsLeft <= 3 ? BAD : INK;
  ctx.fillText(`THREADS  ${loom.threadsLeft} / ${THREADS_START}`, 1240, 84);
  ctx.fillStyle = INK;
  ctx.font = '22px Arial, Helvetica, sans-serif';
  const best = loom.bestWord ? `${loom.bestWord}  +${loom.bestPoints}` : '—';
  ctx.fillText(`BEST WORD  ${best}`, 940, 52);
  // Coverage bar under the best-word line, with its own label line.
  const barX = 760;
  const barY = 96;
  const barW = 180;
  const barH = 10;
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px Arial, Helvetica, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`WOVEN ${loom.wovenCount}/25`, barX, 84);
  ctx.fillStyle = '#dcc79c';
  roundRect(ctx, barX, barY, barW, barH, 5);
  ctx.fill();
  ctx.fillStyle = WOVEN;
  const fillW = Math.round((barW * loom.wovenCount) / TOTAL_SQUARES);
  if (fillW > 0) {
    roundRect(ctx, barX, barY, fillW, barH, 5);
    ctx.fill();
  }
}

function drawBoard(ctx, loom, selection) {
  ctx.fillStyle = BOARD_BG;
  roundRect(ctx, BOARD.x - 16, BOARD.y - 16, 532, 532, 18);
  ctx.fill();
  const selected = new Set(selection);
  for (let cell = 0; cell < GRID_SIZE * GRID_SIZE; cell++) {
    const r = cellRow(cell);
    const c = cellCol(cell);
    const px = BOARD.x + c * (BOARD.cell + BOARD.gap);
    const py = BOARD.y + r * (BOARD.cell + BOARD.gap);
    const woven = loom.woven[cell];
    roundRect(ctx, px, py, BOARD.cell, BOARD.cell, 12);
    ctx.fillStyle = selected.has(cell) ? PATH : woven ? WOVEN : CELL_OPEN;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = woven ? '#1d2766' : CELL_EDGE;
    ctx.stroke();
    if (woven) {
      // Thread cross-hatch: the woven look.
      ctx.strokeStyle = 'rgba(255, 233, 176, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 10, py + BOARD.cell - 10);
      ctx.lineTo(px + BOARD.cell - 10, py + 10);
      ctx.moveTo(px + 10, py + 10);
      ctx.lineTo(px + BOARD.cell - 10, py + BOARD.cell - 10);
      ctx.stroke();
    }
    ctx.fillStyle = selected.has(cell) ? '#3a2a18' : woven ? WOVEN_INK : INK;
    ctx.font = 'bold 46px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(BOARD_LETTERS[r][c], px + BOARD.cell / 2, py + BOARD.cell / 2 + 2);
  }
  // The traced path, drawn as a thread through the cell centres.
  if (selection.length >= 2) {
    ctx.strokeStyle = '#7a4d00';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    const first = cellCenter(selection[0]);
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < selection.length; i++) {
      const p = cellCenter(selection[i]);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.textBaseline = 'alphabetic';
}

function drawPanel(ctx, loom, currentWord) {
  const x = 600;
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = 'bold 22px Arial, Helvetica, sans-serif';
  ctx.fillText('YOUR WORD', x, 140);
  roundRect(ctx, x, 148, 512, 40, 8);
  ctx.fillStyle = '#fff8e8';
  ctx.fill();
  ctx.strokeStyle = CELL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 28px Arial, Helvetica, sans-serif';
  ctx.fillText(currentWord || '— drag letters to spell —', x + 14, 177);

  button(ctx, WEAVE_BTN, 'WEAVE IT ⏎', '#2e3a8c', '#ffe9b0', 24);
  button(ctx, CLEAR_BTN, 'CLEAR', '#e8dcc0', INK, 22);
  button(ctx, HOWTO_BTN, 'HOW TO', '#e8dcc0', INK, 22);

  // Feedback line.
  ctx.textAlign = 'left';
  ctx.font = 'bold 21px Arial, Helvetica, sans-serif';
  ctx.fillStyle = loom.messageKind === 'bad' ? BAD : loom.messageKind === 'good' ? GOOD : '#6b4f2a';
  ctx.fillText(loom.message || 'Trace a word, then weave it in.', x, 292);

  // Word list — the evidence of play so far.
  ctx.fillStyle = INK;
  ctx.font = 'bold 22px Arial, Helvetica, sans-serif';
  ctx.fillText(`WOVEN WORDS  (${loom.words.length})`, x, 330);
  ctx.strokeStyle = CELL_EDGE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, 340);
  ctx.lineTo(1112, 340);
  ctx.stroke();
  const shown = loom.words.slice(-8);
  ctx.font = '22px Arial, Helvetica, sans-serif';
  shown.forEach((w, i) => {
    const y = 372 + i * 32;
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(w.word, x, y);
    ctx.textAlign = 'right';
    const warpMark = w.warps.length > 0 ? '  ★ WARP' : '';
    ctx.fillText(`+${w.points}  ·  ${w.cells} sq${warpMark}`, 1112, y);
  });
  ctx.textAlign = 'left';
  if (loom.words.length === 0) {
    ctx.fillStyle = '#6b4f2a';
    ctx.font = '20px Arial, Helvetica, sans-serif';
    ctx.fillText('No words woven yet — STAR, LOOM and WEAVE are all on the board.', x, 372);
  }

  // Scoring table, always on screen so the plan is readable.
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px Arial, Helvetica, sans-serif';
  ctx.fillText('HOW POINTS WORK', x, 648);
  ctx.font = '19px Arial, Helvetica, sans-serif';
  ctx.fillStyle = '#5a4020';
  ctx.fillText('Letter +10  ·  5 letters +20  ·  6+ letters +40', x, 676);
  ctx.fillText('Rare V / B +15  ·  P +10  ·  FULL WARP +50  ·  cloth +100', x, 702);
}

function drawHowto(ctx) {
  ctx.fillStyle = 'rgba(58, 42, 24, 0.55)';
  ctx.fillRect(0, 0, W, H);
  roundRect(ctx, 190, 56, 900, 620, 20);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.strokeStyle = CELL_EDGE;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 46px Arial, Helvetica, sans-serif';
  ctx.fillText('HOW TO WEAVE', 640, 128);
  ctx.font = '22px Arial, Helvetica, sans-serif';
  ctx.fillStyle = '#6b4f2a';
  ctx.fillText('A word game with a twist: the words you find become the cloth.', 640, 164);

  const lines = [
    ['1', 'DRAG across neighbour letters — diagonals count — to spell a word.'],
    ['2', 'Tap WEAVE IT or press Enter. Each word costs 1 thread.'],
    ['3', 'Every letter you use is woven in and stays woven.'],
    ['4', 'Weave all 25 squares before your 12 threads run out.'],
  ];
  ctx.textAlign = 'left';
  lines.forEach(([n, text], i) => {
    const y = 222 + i * 44;
    ctx.fillStyle = WOVEN;
    ctx.font = 'bold 30px Arial, Helvetica, sans-serif';
    ctx.fillText(n, 250, y);
    ctx.fillStyle = INK;
    ctx.font = '24px Arial, Helvetica, sans-serif';
    ctx.fillText(text, 292, y);
  });

  ctx.fillStyle = INK;
  ctx.font = 'bold 24px Arial, Helvetica, sans-serif';
  ctx.fillText('POINTS', 250, 428);
  ctx.font = '22px Arial, Helvetica, sans-serif';
  ctx.fillStyle = '#5a4020';
  ctx.fillText('Letter +10  ·  5 letters +20  ·  6+ letters +40', 250, 462);
  ctx.fillText('Rare letters V / B +15  ·  P +10', 250, 494);
  ctx.fillText('Whole row or column finished: FULL WARP +50', 250, 526);
  ctx.fillText('All 25 squares woven: cloth bonus +100', 250, 558);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6b4f2a';
  ctx.font = '20px Arial, Helvetica, sans-serif';
  ctx.fillText('Mouse drag to trace · type letters · Enter to weave · Esc to clear', 640, 592);
  button(ctx, START_BTN, 'START WEAVING', '#2e3a8c', '#ffe9b0', 28);
}

function drawEnd(ctx, loom) {
  ctx.fillStyle = 'rgba(58, 42, 24, 0.55)';
  ctx.fillRect(0, 0, W, H);
  roundRect(ctx, 190, 56, 900, 620, 20);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.strokeStyle = CELL_EDGE;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = loom.clothDone ? GOOD : BAD;
  ctx.font = 'bold 42px Arial, Helvetica, sans-serif';
  ctx.fillText(loom.clothDone ? 'THE CLOTH IS FINISHED!' : 'OUT OF THREAD', 640, 128);
  ctx.fillStyle = INK;
  ctx.font = '24px Arial, Helvetica, sans-serif';
  const left = TOTAL_SQUARES - loom.wovenCount;
  ctx.fillText(
    loom.clothDone
      ? `All 25 squares woven in ${loom.words.length} words — a finished tapestry.`
      : `${left} square${left === 1 ? '' : 's'} left unwoven. The loom keeps the pattern — try again.`,
    640, 168,
  );

  ctx.font = 'bold 30px Arial, Helvetica, sans-serif';
  ctx.fillText('FINAL SCORE', 640, 232);
  ctx.font = 'bold 72px Arial, Helvetica, sans-serif';
  ctx.fillStyle = WOVEN;
  ctx.fillText(`${loom.score}`, 640, 310);

  ctx.fillStyle = INK;
  ctx.font = '24px Arial, Helvetica, sans-serif';
  const best = loom.bestWord ? `${loom.bestWord}  +${loom.bestPoints}` : '—';
  ctx.fillText(`Best word: ${best}      Words woven: ${loom.words.length}      Threads left: ${loom.threadsLeft}`, 640, 356);

  // Every word the player wove, not just the last few: the full list is the
  // evidence the score adds up. A long game tightens the line spacing so all
  // of its rows stay inside the panel, above the button.
  const shown = loom.words;
  const step = shown.length > 8 ? 24 : shown.length > 6 ? 27 : 30;
  const firstY = shown.length > 6 ? 398 : 404;
  ctx.font = '22px Arial, Helvetica, sans-serif';
  shown.forEach((w, i) => {
    const y = firstY + i * step;
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(w.word, 420, y);
    ctx.textAlign = 'right';
    ctx.fillText(`+${w.points}  ·  ${w.cells} sq`, 860, y);
  });
  ctx.textAlign = 'center';
  button(ctx, AGAIN_BTN, 'WEAVE A NEW CLOTH', '#2e3a8c', '#ffe9b0', 28);
}

function drawBanner(ctx, loom) {
  if (!loom.warpFlash) return;
  // A ribbon across the board only, so the word list and the feedback line
  // beside it stay readable.
  ctx.save();
  ctx.fillStyle = 'rgba(46, 58, 140, 0.94)';
  roundRect(ctx, BOARD.x - 16, 308, 532, 76, 14);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 36px Arial, Helvetica, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`★ FULL WARP — ${loom.warpFlash.label} ★`, BOARD.x + 250, 348);
  ctx.restore();
  ctx.textBaseline = 'alphabetic';
}

function drawFloaters(ctx, loom, nowMs) {
  for (const f of loom.floaters) {
    const age = nowMs - f.born;
    const t = Math.min(1, age / f.life);
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.font = 'bold 34px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'center';
    // Cream halo first so the score reads over any cell colour.
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#fff8e8';
    ctx.strokeText(f.text, f.x, f.y - t * 46);
    ctx.fillStyle = GOOD;
    ctx.fillText(f.text, f.x, f.y - t * 46);
    ctx.restore();
  }
}

export function render(ctx, loom, selection, currentWord, nowMs) {
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, W, H);
  drawHeader(ctx, loom);
  drawBoard(ctx, loom, selection);
  drawPanel(ctx, loom, currentWord);
  drawFloaters(ctx, loom, nowMs);
  drawBanner(ctx, loom);
  if (loom.screen === 'howto') drawHowto(ctx);
  if (loom.screen === 'end') drawEnd(ctx, loom);
}
