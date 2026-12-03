// grid.js — the 5x5 letter loom: a fixed, hand-built board and the geometry of a
// legal word path (each step moves to a neighbouring cell, diagonals included).

export const GRID_SIZE = 5;

// One fixed board, chosen by hand so the cloth can be finished in seven long
// words (STAR / LOOM / WEAVE / PLANET / HERBS / STARE / LOOMS) and so every
// word in words.js has a real path on it. A fixed board keeps every
// playthrough identical and every screenshot reproducible from the same seed.
export const BOARD_LETTERS = [
  ['S', 'T', 'A', 'R', 'E'],
  ['L', 'O', 'O', 'M', 'S'],
  ['W', 'E', 'A', 'V', 'E'],
  ['P', 'L', 'A', 'N', 'T'],
  ['H', 'E', 'R', 'B', 'S'],
];

// A cell id is row * 5 + col, 0..24. Row 0 is the top of the cloth.
export function cellRow(cell) { return Math.floor(cell / GRID_SIZE); }
export function cellCol(cell) { return cell % GRID_SIZE; }
export function cellAt(row, col) { return row * GRID_SIZE + col; }
export function letterAt(cell) { return BOARD_LETTERS[cellRow(cell)][cellCol(cell)]; }

// True when two cells touch: same row/col/diagonal neighbours, never itself.
export function areNeighbours(a, b) {
  if (a === b) return false;
  const dr = Math.abs(cellRow(a) - cellRow(b));
  const dc = Math.abs(cellCol(a) - cellCol(b));
  return dr <= 1 && dc <= 1;
}

// True when a path is a legal word walk: every cell used once, every step
// lands on a neighbour of the previous cell.
export function isLegalPath(path) {
  if (!Array.isArray(path) || path.length < 1) return false;
  const seen = new Set();
  for (let i = 0; i < path.length; i++) {
    const cell = path[i];
    if (cell < 0 || cell >= GRID_SIZE * GRID_SIZE) return false;
    if (seen.has(cell)) return false;
    seen.add(cell);
    if (i > 0 && !areNeighbours(path[i - 1], cell)) return false;
  }
  return true;
}

// The word spelled by a path, letter by letter.
export function wordOfPath(path) {
  return path.map(letterAt).join('');
}

// Depth-first search: every path on the board that spells `word`. Used by the
// built-in word list check and by keyboard typing (type a letter, take the
// first unused neighbour that carries it).
export function findPaths(word, used = new Set()) {
  const letters = word.toUpperCase().split('');
  const found = [];
  const walk = (cell, depth, path) => {
    if (letterAt(cell) !== letters[depth]) return;
    if (used.has(cell)) return;
    const next = [...path, cell];
    if (depth === letters.length - 1) { found.push(next); return; }
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cand = cellAt(r, c);
        if (!used.has(cand) && !next.includes(cand) && areNeighbours(cell, cand)) {
          walk(cand, depth + 1, next);
        }
      }
    }
  };
  for (let cell = 0; cell < GRID_SIZE * GRID_SIZE; cell++) {
    if (letterAt(cell) === letters[0]) walk(cell, 0, []);
  }
  return found;
}
