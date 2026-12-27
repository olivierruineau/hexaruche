import { BOARDS } from './board.js';
import { seeded } from './random.js';
import { SOLUTIONS } from './solutions.js';

// `hidden` : nombre de pièces à placer par le joueur.
export const DIFFICULTIES = [
  { id: 'debutant', name: 'Débutant', hidden: 3 },
  { id: 'facile', name: 'Facile', hidden: 4 },
  { id: 'moyen', name: 'Moyen', hidden: 5 },
  { id: 'difficile', name: 'Difficile', hidden: 6 },
  { id: 'expert', name: 'Expert', hidden: 8 },
];

export const LEVEL_COUNT = SOLUTIONS.rect.length;

function decode(solution) {
  const pieces = [];
  [...solution].forEach((char, cell) => {
    const piece = parseInt(char, 36);
    (pieces[piece] ??= { piece, cells: [] }).cells.push(cell);
  });
  return pieces;
}

// Les pièces retirées se touchent, pour laisser un seul grand trou à combler.
function chooseHidden(board, pieces, count, random) {
  const owner = new Array(board.size);
  for (const p of pieces) for (const c of p.cells) owner[c] = p.piece;
  const hidden = new Set([Math.floor(random() * pieces.length)]);
  while (hidden.size < count) {
    const frontier = new Set();
    for (const id of hidden) {
      for (const cell of pieces[id].cells) {
        for (const n of board.neighbors(cell)) if (!hidden.has(owner[n])) frontier.add(owner[n]);
      }
    }
    const list = [...frontier];
    hidden.add(list[Math.floor(random() * list.length)]);
  }
  return hidden;
}

export function getLevel(difficultyId, number, boardId = 'rect') {
  const rank = DIFFICULTIES.findIndex((d) => d.id === difficultyId);
  const shape = BOARDS.findIndex((b) => b.id === boardId);
  if (rank < 0 || shape < 0 || number < 1 || number > LEVEL_COUNT) throw new RangeError('Niveau inconnu');
  const random = seeded(shape * 10000000 + rank * 100000 + number);
  const pieces = decode(SOLUTIONS[boardId][(number - 1 + rank * 37) % LEVEL_COUNT]);
  const hidden = chooseHidden(BOARDS[shape], pieces, DIFFICULTIES[rank].hidden, random);
  return { board: boardId, difficulty: difficultyId, number, given: pieces.filter((p) => !hidden.has(p.piece)) };
}
