// Pré-calcule des pavages complets : les niveaux s'affichent ainsi sans attente.
import { writeFileSync } from 'node:fs';
import { BOARDS } from '../src/board.js';
import { seeded } from '../src/random.js';
import { solve } from '../src/solver.js';

const COUNT = 200;

const sections = BOARDS.map((board) => {
  const random = seeded(2026);
  const found = new Set();
  while (found.size < COUNT) {
    const { status, placements } = solve([], { board, random, nodeLimit: 20000 });
    if (status !== 'solved') continue;
    const grid = new Array(board.size);
    for (const { piece, cells } of placements) for (const c of cells) grid[c] = piece.toString(36);
    found.add(grid.join(''));
  }
  console.log(`${board.name} : ${found.size} solutions`);
  return `  ${board.id}: [\n${[...found].map((s) => `    '${s}',`).join('\n')}\n  ],`;
});

writeFileSync(
  new URL('../src/solutions.js', import.meta.url),
  `// Fichier généré par tools/generate.js\nexport const SOLUTIONS = {\n${sections.join('\n')}\n};\n`,
);
