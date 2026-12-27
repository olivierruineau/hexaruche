import { PLACEMENTS, SIZE } from './board.js';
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
    isPristine: () => placed.size === level.given.length,
    // Une case par caractère : numéro de pièce en base 36, ou « . ».
    serialize: () => owner.map((o) => (o === null ? '.' : o.toString(36))).join(''),
    // Restaure une position ; refuse tout ce qui n'est pas compatible avec le niveau.
    restore(grid) {
      if (typeof grid !== 'string' || grid.length !== SIZE) return false;
      const pieces = new Map();
      [...grid].forEach((char, cell) => {
        if (char === '.') return;
        const piece = parseInt(char, 36);
        pieces.set(piece, [...(pieces.get(piece) ?? []), cell]);
      });
      const fits = ([piece, cells]) => PLACEMENTS.some((p) =>
        p.piece === piece && p.cells.length === cells.length && p.cells.every((c) => cells.includes(c)));
      const keepsGiven = level.given.every((g) => g.cells.every((c) => grid[c] === g.piece.toString(36)));
      if (!keepsGiven || ![...pieces].every(fits)) return false;
      for (const piece of [...placed.keys()]) remove(piece);
      for (const [piece, cells] of pieces) if (!placed.has(piece)) put(piece, cells);
      return true;
    },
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
