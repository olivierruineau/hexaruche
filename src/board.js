import { orientations } from './hex.js';
import { PIECES } from './pieces.js';

export const WIDTH = 10;
export const HEIGHT = 6;
export const SIZE = WIDTH * HEIGHT;

// Rectangle en lignes décalées : index = ligne * WIDTH + colonne.
export function toAxial(index) {
  const row = Math.floor(index / WIDTH);
  return [(index % WIDTH) - Math.floor(row / 2), row];
}

export function toIndex(q, r) {
  const col = q + Math.floor(r / 2);
  return r >= 0 && r < HEIGHT && col >= 0 && col < WIDTH ? r * WIDTH + col : -1;
}

// Index occupés par une forme dont la cellule `anchor` est posée sur `index`, ou null.
export function cellsAt(shape, anchor, index) {
  const [q, r] = toAxial(index);
  const cells = shape.map(([dq, dr]) => toIndex(q + dq - anchor[0], r + dr - anchor[1]));
  return cells.includes(-1) ? null : cells;
}

export const PLACEMENTS = PIECES.flatMap((p, piece) =>
  orientations(p.cells).flatMap((shape) =>
    Array.from({ length: SIZE }, (_, i) => cellsAt(shape, shape[0], i))
      .filter(Boolean)
      .map((cells) => ({ piece, cells }))));
