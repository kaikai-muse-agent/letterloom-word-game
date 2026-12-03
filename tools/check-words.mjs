// check-words.mjs — dev-time proof for words.js: every word in the book must
// have at least one legal neighbour-by-neighbour path on the board in grid.js.
// Run: node tools/check-words.mjs   (exit 1 and names the word if any fails)
import { findPaths } from '../game/src/grid.js';
import { WORDS } from '../game/src/words.js';

let bad = 0;
for (const word of [...WORDS].sort()) {
  const paths = findPaths(word);
  if (paths.length === 0) {
    console.error(`NO PATH: ${word}`);
    bad++;
  }
}
console.log(`checked ${WORDS.size} words, ${bad} without a path`);
if (bad > 0) process.exit(1);
