import test from 'node:test';
import assert from 'node:assert/strict';
import { achievements, difficultyOf, starsFor, starsForLevel, streaks } from '../src/achievements.js';
import { dailyChallenge } from '../src/daily.js';

const win = (time = 30000, hints = 0) => ({ time, hints });
const unlocked = (best) => achievements(best).filter((a) => a.unlocked).map((a) => a.id);

test('les étoiles dépendent des indices', () => {
  assert.deepEqual([0, 1, 2, 3].map((hints) => starsFor(hints, 3)), [3, 2, 1, 0]);
});

test('difficulté retrouvée depuis la clé, y compris pour un défi du jour', () => {
  assert.equal(difficultyOf('moyen:2'), 'moyen');
  assert.equal(difficultyOf('anneau/expert-unique:2'), 'expert-unique');
  assert.equal(difficultyOf('jour:2026-12-28'), dailyChallenge(new Date(2026, 11, 28)).difficulty);
});

test('série de défis à travers un changement de mois, interrompue par un jour manqué', () => {
  const best = { 'jour:2026-11-30': win(), 'jour:2026-12-01': win(), 'jour:2026-12-02': win(), 'jour:2026-12-05': win() };
  assert.deepEqual(streaks(best, new Date(2026, 11, 6)), { current: 1, longest: 3 });
  assert.deepEqual(streaks(best, new Date(2026, 11, 7)), { current: 0, longest: 3 });
});

test('succès débloqués selon les résultats, sans compter les parties entièrement soufflées', () => {
  assert.deepEqual(unlocked({ 'debutant:1': win(5000, 3) }), []);
  assert.deepEqual(unlocked({ 'debutant:1': win() }), ['premier']);
  assert.deepEqual(unlocked({ 'expert-unique:1': win() }), ['premier', 'eclair', 'expert']);
  assert.deepEqual(unlocked({ 'difficile:1': win() }), []);
});

test('étoiles d’une ligne du classement, inconnues pour les anciens niveaux', () => {
  assert.equal(starsForLevel('moyen:1', 1), 2);
  assert.equal(starsForLevel('anneau/debutant:1', 3), 0);
  assert.equal(starsForLevel('expert:1', 0), null);
});
