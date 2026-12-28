import { BOARDS } from './board.js';
import { seeded } from './random.js';
import { countSolutions } from './solver.js';
import { SOLUTIONS } from './solutions.js';

// `hidden` : pièces à placer ; `hintDelay` : secondes avant le premier indice, puis entre deux.
export const DIFFICULTIES = [
  { id: 'debutant', name: 'Débutant', hidden: 3, hintDelay: [30, 30] },
  { id: 'facile', name: 'Facile', hidden: 4, hintDelay: [45, 45] },
  { id: 'moyen', name: 'Moyen', hidden: 5, hintDelay: [60, 60] },
  // Identifiants distincts : la progression des anciens niveaux ne vaut pas pour ceux-ci.
  { id: 'difficile-unique', name: 'Difficile', hidden: 6, unique: true, hintDelay: [120, 90] },
  { id: 'expert-unique', name: 'Expert', hidden: 8, unique: true, hintDelay: [180, 120] },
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
  const { hidden: count, unique } = DIFFICULTIES[rank];
  // Environ un tirage sur deux n'admet qu'une solution : on retire d'autres pièces sinon.
  let given;
  do {
    const hidden = chooseHidden(BOARDS[shape], pieces, count, random);
    given = pieces.filter((p) => !hidden.has(p.piece));
  } while (unique && countSolutions(given, { board: BOARDS[shape] }) !== 1);
  return { board: boardId, difficulty: difficultyId, number, given };
}
