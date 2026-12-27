import test from 'node:test';
import assert from 'node:assert/strict';
import { orientations } from '../src/hex.js';
import { PIECES } from '../src/pieces.js';
import { SIZE, toAxial, toIndex } from '../src/board.js';
import { solve } from '../src/solver.js';
import { seeded } from '../src/random.js';

test('les pièces couvrent exactement le plateau', () => {
  assert.equal(PIECES.reduce((n, p) => n + p.cells.length, 0), SIZE);
});

test('les pièces sont toutes différentes, rotations et miroirs compris', () => {
  const keys = PIECES.map((p) => orientations(p.cells).map((s) => s.join(';')).sort()[0]);
  assert.equal(new Set(keys).size, PIECES.length);
});

test('conversion index / coordonnées axiales', () => {
  for (let i = 0; i < SIZE; i++) assert.equal(toIndex(...toAxial(i)), i);
  assert.equal(toIndex(-1, 0), -1);
});

test('le solveur trouve un pavage complet sans recouvrement', () => {
  const { status, placements } = solve([], { random: seeded(1), nodeLimit: 200000 });
  assert.equal(status, 'solved');
  assert.equal(new Set(placements.map((p) => p.piece)).size, PIECES.length);
  assert.equal(new Set(placements.flatMap((p) => p.cells)).size, SIZE);
});
