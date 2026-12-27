import test from 'node:test';
import assert from 'node:assert/strict';
import { orientations } from '../src/hex.js';
import { PIECES } from '../src/pieces.js';
import { BOARDS } from '../src/board.js';
import { solve } from '../src/solver.js';
import { seeded } from '../src/random.js';

test('les pièces couvrent exactement le plateau', () => {
  const total = PIECES.reduce((n, p) => n + p.cells.length, 0);
  for (const board of BOARDS) assert.equal(board.size, total, board.name);
});

test('les pièces sont toutes différentes, rotations et miroirs compris', () => {
  const keys = PIECES.map((p) => orientations(p.cells).map((s) => s.join(';')).sort()[0]);
  assert.equal(new Set(keys).size, PIECES.length);
});

test('conversion index / coordonnées axiales, sans case en double', () => {
  for (const board of BOARDS) {
    for (let i = 0; i < board.size; i++) assert.equal(board.toIndex(...board.toAxial(i)), i);
    assert.equal(board.toIndex(-99, 0), -1);
  }
});

test('le solveur pave chaque plateau sans recouvrement', () => {
  for (const board of BOARDS) {
    const { status, placements } = solve([], { board, random: seeded(1), nodeLimit: 500000 });
    assert.equal(status, 'solved', board.name);
    assert.equal(new Set(placements.map((p) => p.piece)).size, PIECES.length);
    assert.equal(new Set(placements.flatMap((p) => p.cells)).size, board.size);
  }
});
