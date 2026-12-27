import { PLACEMENTS, SIZE } from './board.js';

const BY_CELL = Array.from({ length: SIZE }, () => []);
for (const p of PLACEMENTS) for (const c of p.cells) BY_CELL[c].push(p);

/**
 * Complète un plateau partiel.
 * @returns {{status: 'solved'|'unsolvable'|'limit', placements: {piece:number, cells:number[]}[]}}
 */
export function solve(fixed = [], { random = null, nodeLimit = Infinity } = {}) {
  const filled = new Array(SIZE).fill(false);
  const used = new Set();
  for (const { piece, cells } of fixed) {
    used.add(piece);
    for (const c of cells) filled[c] = true;
  }
  const placements = [...fixed];
  let nodes = 0;

  // Heuristique : traiter la case vide qui a le moins de possibilités.
  const fewestOptions = () => {
    let best = null;
    for (let cell = 0; cell < SIZE; cell++) {
      if (filled[cell]) continue;
      const options = [];
      for (const p of BY_CELL[cell]) {
        if (!used.has(p.piece) && p.cells.every((c) => !filled[c])) options.push(p);
        if (best && options.length >= best.length) break;
      }
      if (!best || options.length < best.length) best = options;
      if (best.length === 0) break;
    }
    return best;
  };

  const search = () => {
    const options = fewestOptions();
    if (options === null) return 'solved';
    if (++nodes > nodeLimit) return 'limit';
    if (random) {
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }
    }
    for (const p of options) {
      used.add(p.piece);
      for (const c of p.cells) filled[c] = true;
      placements.push(p);
      const status = search();
      if (status !== 'unsolvable') return status;
      placements.pop();
      for (const c of p.cells) filled[c] = false;
      used.delete(p.piece);
    }
    return 'unsolvable';
  };

  const status = search();
  return { status, placements: status === 'solved' ? placements : [] };
}
