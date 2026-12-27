// Coordonnées axiales [q, r], hexagones « pointe en haut ».
export const DIRECTIONS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

export const rotate = ([q, r]) => [-r, q + r];
export const mirror = ([q, r]) => [q + r, -r];

export function normalize(cells) {
  const sorted = [...cells].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const [q0, r0] = sorted[0];
  return sorted.map(([q, r]) => [q - q0, r - r0]);
}

export function transform(cells, rotation, flipped) {
  let out = flipped ? cells.map(mirror) : cells;
  for (let i = 0; i < rotation; i++) out = out.map(rotate);
  return normalize(out);
}

export function orientations(cells) {
  const seen = new Map();
  for (const flipped of [false, true]) {
    for (let rotation = 0; rotation < 6; rotation++) {
      const shape = transform(cells, rotation, flipped);
      const key = shape.join(';');
      if (!seen.has(key)) seen.set(key, shape);
    }
  }
  return [...seen.values()];
}

// Cellule de la forme la plus proche de son centre : sert de point de prise.
export function centerCell(cells) {
  const xy = ([q, r]) => [q + r / 2, r * Math.sqrt(3) / 2];
  const points = cells.map(xy);
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
  const cy = points.reduce((s, p) => s + p[1], 0) / points.length;
  const distance = ([x, y]) => (x - cx) ** 2 + (y - cy) ** 2;
  let best = 0;
  points.forEach((p, i) => { if (distance(p) < distance(points[best])) best = i; });
  return cells[best];
}
