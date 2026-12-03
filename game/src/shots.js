// shots.js — the staged states the four screenshots are taken from. Each one
// is built by playing real words through the real submit logic, along explicit
// paths, so the numbers on screen are the game's own numbers, never painted
// on. The four states form one coherent playthrough, in order:
//
//   cover    — the late game, one square from the cloth: STAR + LOOM + WEAVE
//              + STARE + LOOMS + HEAR + PEAL have woven 21/25, then PLANETS
//              threads through four already-woven letters (P, L, A, E) to add
//              the last 3 new squares of its path and close ROW 4 and
//              COLUMN 5 at once (24/25, 915 points, 4 threads left, only the
//              B square still open; PLANETS' +220 floater is still up and its
//              path stays traced, orange over the blue woven cells)
//   howto    — the fresh how-to screen (0/25, 12 threads)
//   fullwarp — mid-playthrough, just after HEAR closed COLUMN 3 (19/25,
//              545 points, FULL WARP banner up, +90 floater rising)
//   end      — the finished cloth after HERBS adds the last square (25/25,
//              1200 points in 9 words, best word HERBS +285 — one word that
//              closed row 5, column 4 and the cloth at once)
//
// Usage: ?shot=cover | ?shot=howto | ?shot=fullwarp | ?shot=end
// A ?shot= value freezes animation time (no banner fade, no floater drift)
// so the capture is identical on every run.

import { newLoom, submitPath } from './weave.js';

// Cell ids are row * 5 + col. These are the paths the staged words take.
// PLANETS is the cover word: it reuses the woven P, L, A and E, steps down
// to N and T for two new squares, and lands on the corner S for the third.
const WORD_PATHS = {
  STAR: [0, 1, 2, 3],
  LOOM: [5, 6, 7, 8],
  WEAVE: [10, 11, 12, 13, 14],
  STARE: [0, 1, 2, 3, 4],
  LOOMS: [5, 6, 7, 8, 9],
  HEAR: [20, 21, 17, 22],
  PEAL: [15, 11, 17, 16],
  PLANETS: [15, 16, 17, 18, 14, 19, 24],
  HERBS: [20, 21, 22, 23, 24],
};

function playWord(loom, word, nowMs) {
  const report = submitPath(loom, WORD_PATHS[word], nowMs);
  if (!report.ok) throw new Error(`shot setup: ${word} rejected (${report.reason})`);
  return report;
}

export function buildShotState(shot) {
  const loom = newLoom();
  const nowMs = 1000;
  if (shot === 'howto') {
    loom.screen = 'howto';
    return { loom, frozenMs: nowMs };
  }
  loom.screen = 'play';
  playWord(loom, 'STAR', nowMs);
  playWord(loom, 'LOOM', nowMs);
  playWord(loom, 'WEAVE', nowMs);
  playWord(loom, 'STARE', nowMs);
  playWord(loom, 'LOOMS', nowMs);
  const hearReport = playWord(loom, 'HEAR', nowMs);
  if (shot === 'fullwarp') {
    // Keep the FULL WARP banner up and the floater rising from HEAR's last
    // cell, R (314, 570).
    loom.warpFlash = { label: hearReport.warps.map((w) => w.label).join(' + '), until: nowMs + 60000 };
    loom.floaters = [{ text: `+${hearReport.points}`, x: 314, y: 570, born: nowMs, life: 60000 }];
    return { loom, frozenMs: nowMs, tracePath: WORD_PATHS.HEAR };
  }
  playWord(loom, 'PEAL', nowMs);
  const planetsReport = playWord(loom, 'PLANETS', nowMs);
  if (shot === 'cover') {
    // The banner from PLANETS' double warp has expired; its +220 floater
    // rises from the corner S (518, 570) and its path stays traced, so the
    // letters it reused read orange over the woven blue while the three
    // squares it newly wove (N, T, S) read plain orange.
    loom.warpFlash = null;
    loom.floaters = [{ text: `+${planetsReport.points}`, x: 518, y: 570, born: nowMs, life: 60000 }];
    return { loom, frozenMs: nowMs, tracePath: WORD_PATHS.PLANETS };
  }
  const herbsReport = playWord(loom, 'HERBS', nowMs);
  if (shot === 'end') {
    loom.floaters = [{ text: `+${herbsReport.points}`, x: 518, y: 570, born: nowMs, life: 60000 }];
    return { loom, frozenMs: nowMs, tracePath: WORD_PATHS.HERBS };
  }
  return { loom, frozenMs: nowMs };
}

// Read ?shot= from the page URL; null when the player is just playing.
export function shotFromUrl() {
  try {
    const shot = new URLSearchParams(window.location.search).get('shot');
    return ['cover', 'howto', 'fullwarp', 'end'].includes(shot) ? shot : null;
  } catch {
    return null;
  }
}
