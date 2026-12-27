import { DIRECTIONS, orientations } from './hex.js';
import { PIECES } from './pieces.js';

// Forme d'une liste de cases axiales [q, r] ; l'index d'une case est son rang dans la liste.
function createBoard(id, name, coords) {
  const indexes = new Map(coords.map(([q, r], i) => [`${q},${r}`, i]));
  let placements;

  const board = {
    id,
    name,
    size: coords.length,
    toAxial: (index) => coords[index],
    toIndex: (q, r) => indexes.get(`${q},${r}`) ?? -1,
    neighbors(index) {
      const [q, r] = coords[index];
      return DIRECTIONS.map(([dq, dr]) => board.toIndex(q + dq, r + dr)).filter((i) => i >= 0);
    },
    // Index occupés par une forme dont la case `anchor` est posée sur `index`, ou null.
    cellsAt(shape, anchor, index) {
      const [q, r] = coords[index];
      const cells = shape.map(([dq, dr]) => board.toIndex(q + dq - anchor[0], r + dr - anchor[1]));
      return cells.includes(-1) ? null : cells;
    },
    get placements() {
      placements ??= PIECES.flatMap((p, piece) =>
        orientations(p.cells).flatMap((shape) =>
          coords.map((_, i) => board.cellsAt(shape, shape[0], i))
            .filter(Boolean)
            .map((cells) => ({ piece, cells }))));
      return placements;
    },
  };
  return board;
}

// Cases d'une zone, ligne par ligne.
function area(rows, columns, inside) {
  const cells = [];
  for (let r = rows[0]; r <= rows[1]; r++) {
    for (let q = columns[0]; q <= columns[1]; q++) if (inside(q, r)) cells.push([q, r]);
  }
  return cells;
}

const rectangle = Array.from({ length: 60 }, (_, i) => [(i % 10) - Math.floor(i / 20), Math.floor(i / 10)]);
// Triangle de côté 11 dont on retire deux cases à chaque coin.
const CUT = new Set(['0,0', '1,0', '10,0', '9,1', '0,10', '0,9']);
const triangle = area([0, 10], [0, 10], (q, r) => q + r <= 10 && !CUT.has(`${q},${r}`));
const ring = area([-4, 4], [-4, 4], (q, r) => Math.abs(q + r) <= 4 && (q !== 0 || r !== 0));

export const BOARDS = [
  createBoard('rect', 'Rectangle', rectangle),
  createBoard('losange', 'Losange', area([0, 5], [0, 9], () => true)),
  createBoard('triangle', 'Triangle', triangle),
  createBoard('anneau', 'Anneau', ring),
];

export const getBoard = (id) => BOARDS.find((b) => b.id === id);
