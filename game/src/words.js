// words.js — LETTERLOOM's word book and its scoring. Every word here was
// proven against the board in grid.js by a depth-first search (see
// tools/check-words.mjs): a real neighbour-by-neighbour path exists for each
// one. No outside word list was copied: this is a small hand-picked book of
// plain English words that fit the loom.

export const MIN_WORD_LEN = 3;

// Scoring, printed on the how-to screen so the player can plan around it:
//   length points  10 per letter
//   long-word bonus  +20 at 5 letters, +40 at 6 or more
//   rare-letter bonus  V or B +15 each, P +10 each (J/Q/X/Z would be +25)
//   full warp  +50 when a word finishes a whole row or column
//   finished cloth  +100 when the 25th square is woven
export const RARE_BONUS = { J: 25, Q: 25, X: 25, Z: 25, V: 15, B: 15, P: 10 };
export const LONG_WORD_BONUS_5 = 20;
export const LONG_WORD_BONUS_6 = 40;
export const WARP_BONUS = 50;
export const CLOTH_BONUS = 100;

export function scoreWord(word) {
  const letters = word.toUpperCase().split('');
  let points = letters.length * 10;
  if (letters.length >= 6) points += LONG_WORD_BONUS_6;
  else if (letters.length >= 5) points += LONG_WORD_BONUS_5;
  for (const ch of letters) points += RARE_BONUS[ch] ?? 0;
  return points;
}

// The book, grouped by length so the long words (the cloth-finishers) read
// first. Every entry is a plain English word with a path on the board.
export const WORDS = new Set([
  // 7 letters — the fullest weaves on this board.
  'PLANETS', 'HEAVENS', 'LEAVENS',
  // 6 letters.
  'PLANET', 'HEAVEN', 'LEAVEN', 'STARES', 'LEAVES', 'WEAVES', 'HEAVES',
  'TOWELS',
  // 5 letters.
  'STARE', 'STARS', 'LOOMS', 'WEAVE', 'LEAVE', 'HEAVE', 'PLANT', 'PLANS',
  'PLANE', 'LANES', 'ELANS', 'ANTES', 'VENTS', 'ROVE', 'MOVES', 'SLOW',
  'STOLE', 'STOW', 'TOWEL', 'HERBS',
  // 4 letters.
  'STAR', 'LOOM', 'WEAN', 'LEAN', 'BARN', 'EARN', 'PEAR', 'PEAL', 'REAL',
  'BALE', 'MALE', 'ROOT', 'LANE', 'ELAN', 'ANTE', 'NETS', 'TENS', 'OWLS',
  'SOLE', 'TOLE', 'LOTS', 'SLOT', 'LOST', 'MORE', 'OATS', 'MOVE', 'HERB',
  'HEAR', 'HEAL', 'VENT', 'SENT',
  // 3 letters.
  'ANT', 'NET', 'TEN', 'TAR', 'RAT', 'MAT', 'OAR', 'ORE', 'ERA', 'ARE',
  'TOE', 'TOW', 'SOW', 'LOW', 'LOT', 'OAT', 'BAR', 'EAR', 'PEA', 'LEA',
  'HER', 'ALP', 'OWL',
]);

// True when the word is in the book and long enough to count.
export function isKnownWord(word) {
  return typeof word === 'string' && word.length >= MIN_WORD_LEN && WORDS.has(word.toUpperCase());
}
