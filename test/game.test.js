import test from 'node:test';
import assert from 'node:assert/strict';
import { PIECES } from '../src/pieces.js';
import { orientations } from '../src/hex.js';
import { BOARDS } from '../src/board.js';
import { DIFFICULTIES, LEVEL_COUNT, getLevel } from '../src/levels.js';
import { createGame } from '../src/game.js';
import { SOLUTIONS } from '../src/solutions.js';
import { countSolutions } from '../src/solver.js';

const key = (cells) => [...cells].sort((a, b) => a - b).join(',');
test('chaque solution pré-calculée utilise des pièces conformes', () => {
  for (const board of BOARDS) {
    const valid = new Set(board.placements.map((p) => `${p.piece}:${key(p.cells)}`));
    assert.equal(new Set(SOLUTIONS[board.id]).size, LEVEL_COUNT, board.name);
    for (const solution of SOLUTIONS[board.id]) {
      const pieces = PIECES.map(() => []);
      [...solution].forEach((char, cell) => pieces[parseInt(char, 36)].push(cell));
      pieces.forEach((cells, piece) => assert.ok(valid.has(`${piece}:${key(cells)}`)));
    }
  }
  assert.ok(PIECES.every((p) => orientations(p.cells).length <= 12));
});

test('difficile et expert n’ont qu’une solution, sur chaque plateau', () => {
  for (const board of BOARDS) {
    for (const d of DIFFICULTIES.filter((x) => x.unique)) {
      for (const number of [1, 2, 3]) {
        const { given } = getLevel(d.id, number, board.id);
        assert.equal(countSolutions(given, { board }), 1, `${board.id} ${d.id} ${number}`);
        assert.equal(given.length, PIECES.length - d.hidden);
      }
    }
  }
  assert.equal(countSolutions([], { limit: 3 }), 3);
});

test('la difficulté fixe le nombre de pièces à placer, de façon reproductible', () => {
  for (const d of DIFFICULTIES) {
    const level = getLevel(d.id, 5);
    assert.equal(level.given.length, PIECES.length - d.hidden);
    assert.deepEqual(getLevel(d.id, 5), level);
  }
  assert.throws(() => getLevel('moyen', 0), RangeError);
});

test('les indices mènent à la victoire et les pièces données sont verrouillées', () => {
  const game = createGame(getLevel('moyen', 1));
  assert.equal(game.remove(game.level.given[0].piece), false);
  while (!game.isComplete()) assert.equal(game.hint().status, 'solved');
  assert.ok(game.owner.every((o) => o !== null));
  game.reset();
  assert.equal(game.owner.filter((o) => o === null).length > 0, true);
});
