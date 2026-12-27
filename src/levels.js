import { SIZE, toAxial, toIndex } from './board.js';
import { DIRECTIONS } from './hex.js';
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

export const LEVEL_COUNT = SOLUTIONS.length;

export function neighbors(index) {
  const [q, r] = toAxial(index);
  return DIRECTIONS.map(([dq, dr]) => toIndex(q + dq, r + dr)).filter((i) => i >= 0);
}

function decode(solution) {
  const pieces = [];
  [...solution].forEach((char, cell) => {
    const piece = parseInt(char, 36);
    (pieces[piece] ??= { piece, cells: [] }).cells.push(cell);
  });
  return pieces;
}

// Les pièces retirées se touchent, pour laisser un seul grand trou à combler.
function chooseHidden(pieces, count, random) {
  const owner = new Array(SIZE);
  for (const p of pieces) for (const c of p.cells) owner[c] = p.piece;
  const hidden = new Set([Math.floor(random() * pieces.length)]);
  while (hidden.size < count) {
    const frontier = new Set();
    for (const id of hidden) {
      for (const cell of pieces[id].cells) {
        for (const n of neighbors(cell)) if (!hidden.has(owner[n])) frontier.add(owner[n]);
      }
    }
    const list = [...frontier];
    hidden.add(list[Math.floor(random() * list.length)]);
  }
  return hidden;
}

export function getLevel(difficultyId, number) {
  const rank = DIFFICULTIES.findIndex((d) => d.id === difficultyId);
  if (rank < 0 || number < 1 || number > LEVEL_COUNT) throw new RangeError('Niveau inconnu');
  const random = seeded(rank * 100000 + number);
  const pieces = decode(SOLUTIONS[(number - 1 + rank * 37) % LEVEL_COUNT]);
  const hidden = chooseHidden(pieces, DIFFICULTIES[rank].hidden, random);
  return { difficulty: difficultyId, number, given: pieces.filter((p) => !hidden.has(p.piece)) };
}
