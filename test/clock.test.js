import test from 'node:test';
import assert from 'node:assert/strict';
import { createClock, formatTime, hintWait } from '../src/clock.js';

test('le chronomètre ne compte pas les pauses', () => {
  let time = 1000;
  const clock = createClock(500, () => time);
  clock.start();
  time += 2000;
  clock.start();
  clock.pause();
  time += 9000;
  assert.equal(clock.elapsed(), 2500);
});

test('format du temps', () => {
  assert.equal(formatTime(65_900), '1:05');
  assert.equal(formatTime(3_600_000), '1:00:00');
});

test('le délai d’indice court avant le premier puis entre deux indices', () => {
  assert.equal(hintWait([30, 20], 0, 0, 0), 30000);
  assert.equal(hintWait([30, 20], 45000, 0, 0), 0);
  assert.equal(hintWait([30, 20], 50000, 1, 40000), 10000);
  assert.equal(hintWait([30, 20], 60000, 1, 40000), 0);
});
