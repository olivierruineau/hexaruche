import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyChallenge, shareText } from '../src/daily.js';
import { getLevel } from '../src/levels.js';

test('le défi dépend uniquement de la date', () => {
  const morning = dailyChallenge(new Date(2026, 11, 28, 1));
  assert.deepEqual(dailyChallenge(new Date(2026, 11, 28, 23)), morning);
  assert.notDeepEqual(dailyChallenge(new Date(2026, 11, 29)), morning);
  assert.ok(getLevel(morning.difficulty, morning.number, morning.board));
  assert.match(shareText(morning, { time: 61000, hints: 0 }, 'URL'), /28\/12\/2026.*\n.*1:01, sans indice\nURL/);
});
