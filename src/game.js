import { SIZE } from './board.js';
import { PIECES } from './pieces.js';
import { solve } from './solver.js';

export function createGame(level) {
  const owner = new Array(SIZE).fill(null);
  const placed = new Map();
  const locked = new Set(level.given.map((p) => p.piece));

  const put = (piece, cells) => {
    placed.set(piece, cells);
    for (const c of cells) owner[c] = piece;
  };
  for (const { piece, cells } of level.given) put(piece, cells);

  const remove = (piece) => {
    if (locked.has(piece) || !placed.has(piece)) return false;
    for (const c of placed.get(piece)) owner[c] = null;
    placed.delete(piece);
    return true;
  };

  const canPlace = (piece, cells) =>
    cells !== null && !placed.has(piece) && cells.every((c) => owner[c] === null);

  return {
    level,
    owner,
    locked,
    canPlace,
    remove,
    isPlaced: (piece) => placed.has(piece),
    isComplete: () => placed.size === PIECES.length,
    place(piece, cells) {
      if (!canPlace(piece, cells)) return false;
      put(piece, cells);
      return true;
    },
    reset() {
      for (const piece of [...placed.keys()]) remove(piece);
    },
    // Ajoute une pièce compatible avec la position actuelle.
    hint() {
      const fixed = [...placed].map(([piece, cells]) => ({ piece, cells }));
      const { status, placements } = solve(fixed, { nodeLimit: 100000 });
      if (status !== 'solved') return { status };
      const next = placements[fixed.length];
      if (next) put(next.piece, next.cells);
      return { status, piece: next?.piece };
    },
  };
}
