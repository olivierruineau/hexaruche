import test from 'node:test';
import assert from 'node:assert/strict';
import { createHistory } from '../src/history.js';
import { createGame } from '../src/game.js';
import { getLevel } from '../src/levels.js';

test('annuler puis rétablir ; un nouveau coup efface la suite', () => {
  const history = createHistory('a');
  history.record('b');
  history.record('b');
  assert.equal(history.undo(), 'a');
  assert.equal(history.canUndo(), false);
  assert.equal(history.redo(), 'b');
  history.undo();
  history.record('c');
  assert.equal(history.canRedo(), false);
});

test('une position se sauvegarde et se restaure, les positions invalides sont refusées', () => {
  const level = getLevel('moyen', 3);
  const game = createGame(level);
  const start = game.serialize();
  game.hint();
  const next = game.serialize();
  assert.ok(game.restore(start));
  assert.equal(game.serialize(), start);
  assert.ok(game.restore(next));
  assert.equal(game.serialize(), next);
  assert.equal(game.restore('.'.repeat(60)), false);
  assert.equal(game.restore('n importe quoi'), false);
  assert.equal(game.serialize(), next);
});
