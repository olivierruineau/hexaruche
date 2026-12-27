// Pré-calcule des pavages complets : les niveaux s'affichent ainsi sans attente.
import { writeFileSync } from 'node:fs';
import { SIZE } from '../src/board.js';
import { seeded } from '../src/random.js';
import { solve } from '../src/solver.js';

const COUNT = 200;
const random = seeded(2026);
const found = new Set();

while (found.size < COUNT) {
  const { status, placements } = solve([], { random, nodeLimit: 20000 });
  if (status !== 'solved') continue;
  const grid = new Array(SIZE);
  for (const { piece, cells } of placements) for (const c of cells) grid[c] = piece.toString(36);
  found.add(grid.join(''));
}

writeFileSync(
  new URL('../src/solutions.js', import.meta.url),
  `// Fichier généré par tools/generate.js\nexport const SOLUTIONS = [\n${[...found].map((s) => `  '${s}',`).join('\n')}\n];\n`,
);
console.log(`${found.size} solutions écrites`);
