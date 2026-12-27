import test from 'node:test';
import assert from 'node:assert/strict';
import { RANKING_SIZE, addScore, categoryOf, ranking } from '../src/scores.js';

const score = (level, time, hints = 0, name = 'Moi') => ({ level, time, hints, name });

test('catégorie déduite de la clé du niveau', () => {
  assert.equal(categoryOf('moyen:4'), 'rect/moyen');
  assert.equal(categoryOf('anneau/expert:4'), 'anneau/expert');
  assert.equal(categoryOf('jour:2026-12-28'), 'jour');
});

test('une ligne par joueur et niveau, classée par indices puis temps, limitée à dix', () => {
  let scores = addScore([], score('moyen:1', 50));
  scores = addScore(scores, score('moyen:1', 80));
  scores = addScore(scores, score('moyen:1', 40));
  scores = addScore(scores, score('moyen:1', 60, 0, 'Zoé'));
  assert.deepEqual(ranking(scores, 'rect/moyen').map((s) => s.time), [40, 60]);
  for (let n = 2; n < 20; n++) scores = addScore(scores, score(`moyen:${n}`, 100 + n));
  scores = addScore(scores, score('moyen:99', 1, 2));
  const table = ranking(scores, 'rect/moyen');
  assert.equal(table.length, RANKING_SIZE);
  assert.ok(table.every((s) => s.hints === 0));
});
