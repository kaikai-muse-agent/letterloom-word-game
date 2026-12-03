// shots.js — the staged states the four screenshots are taken from. Each one
// is built by playing real words through the real submit logic, along explicit
// row paths, so the numbers on screen are the game's own numbers, never
// painted on. The four states form one coherent playthrough, in order:
//
//   cover    — mid-game after STAR + LOOM + WEAVE (13/25 woven, 215 points,
//               WEAVE just finished row 3: its +135 floater is still up)
//   howto    — the fresh how-to screen (0/25, 12 threads)
//   fullwarp — after STAR + LOOM + WEAVE + PLANET (18/25, 375 points,
//               PLANET just finished row 4: FULL WARP banner up)
//   end      — the finished cloth after + HERBS + STARE + LOOMS
//               (25/25, 1100 points, best word HERBS +335 — one word that
//               closed row 5 and columns 1–4 at once)
//
// Usage: ?shot=cover | ?shot=howto | ?shot=fullwarp | ?shot=end
// A ?shot= value freezes animation time (no banner fade, no floater drift)
// so the capture is identical on every run.

import { newLoom, submitPath } from './weave.js';

// Cell ids are row * 5 + col. These are the row paths the staged words take.
const ROW_PATHS = {
  STAR: [0, 1, 2, 3],
  LOOM: [5, 6, 7, 8],
  WEAVE: [10, 11, 12, 13, 14],
  PLANET: [15, 16, 17, 18, 14, 19],
  HERBS: [20, 21, 22, 23, 24],
  STARE: [0, 1, 2, 3, 4],
  LOOMS: [5, 6, 7, 8, 9],
};

function playWord(loom, word, nowMs) {
  const report = submitPath(loom, ROW_PATHS[word], nowMs);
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
  const weaveReport = playWord(loom, 'WEAVE', nowMs);
  if (shot === 'cover') {
    // Mid-game: the banner from WEAVE's warp has expired; the +135 floater
    // rises from WEAVE's last cell, E (518, 366), as the cover's action moment.
    loom.warpFlash = null;
    loom.floaters = [{ text: `+${weaveReport.points}`, x: 518, y: 366, born: nowMs, life: 60000 }];
    return { loom, frozenMs: nowMs, tracePath: ROW_PATHS.WEAVE };
  }
  const planetReport = playWord(loom, 'PLANET', nowMs);
  if (shot === 'fullwarp') {
    // Keep the FULL WARP banner up and the floater rising from PLANET's
    // last cell, T (518, 468).
    loom.warpFlash = { label: planetReport.warps.map((w) => w.label).join(' + '), until: nowMs + 60000 };
    loom.floaters = [{ text: `+${planetReport.points}`, x: 518, y: 468, born: nowMs, life: 60000 }];
    return { loom, frozenMs: nowMs, tracePath: ROW_PATHS.PLANET };
  }
  playWord(loom, 'HERBS', nowMs);
  playWord(loom, 'STARE', nowMs);
  const loomsReport = playWord(loom, 'LOOMS', nowMs);
  if (shot === 'end') {
    loom.floaters = [{ text: `+${loomsReport.points}`, x: 518, y: 570, born: nowMs, life: 60000 }];
    return { loom, frozenMs: nowMs, tracePath: ROW_PATHS.LOOMS };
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
