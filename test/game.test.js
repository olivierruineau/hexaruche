import test from 'node:test';
import assert from 'node:assert/strict';
import { PIECES } from '../src/pieces.js';
import { orientations } from '../src/hex.js';
import { PLACEMENTS } from '../src/board.js';
import { DIFFICULTIES, LEVEL_COUNT, getLevel } from '../src/levels.js';
import { createGame } from '../src/game.js';
import { SOLUTIONS } from '../src/solutions.js';

const key = (cells) => [...cells].sort((a, b) => a - b).join(',');
const valid = new Set(PLACEMENTS.map((p) => `${p.piece}:${key(p.cells)}`));

test('chaque solution pré-calculée utilise des pièces conformes', () => {
  assert.equal(new Set(SOLUTIONS).size, LEVEL_COUNT);
  for (let n = 1; n <= LEVEL_COUNT; n++) {
    for (const p of getLevel('debutant', n).given) assert.ok(valid.has(`${p.piece}:${key(p.cells)}`));
    for (let i = 0; i < PIECES.length; i++) {
      const count = [...SOLUTIONS[n - 1]].filter((c) => parseInt(c, 36) === i).length;
      assert.equal(count, PIECES[i].cells.length);
    }
  }
  assert.ok(PIECES.every((p) => orientations(p.cells).length <= 12));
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
