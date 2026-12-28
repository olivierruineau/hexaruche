import { dailyChallenge } from './daily.js';
import { DAILY, categoryOf } from './keys.js';
import { DIFFICULTIES } from './levels.js';

export const formatStars = (stars) => '★'.repeat(stars) + '☆'.repeat(3 - stars);

const fromDayId = (id) => {
  const [year, month, day] = id.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export function difficultyOf(levelKey) {
  if (levelKey.startsWith(`${DAILY}:`)) return dailyChallenge(fromDayId(levelKey.slice(DAILY.length + 1))).difficulty;
  return categoryOf(levelKey).split('/')[1];
}

// La plus basse des deux notes : indices et temps. Aucune étoile si les indices ont tout placé.
export function starsFor({ hints, time }, { hidden, starTimes: [three, two] }) {
  if (hints >= hidden) return 0;
  const byHints = Math.max(1, 3 - hints);
  let byTime = 1;
  if (time < three * 1000) byTime = 3;
  else if (time < two * 1000) byTime = 2;
  return Math.min(byHints, byTime);
}

// null si la difficulté du niveau n'existe plus.
export function starsForLevel(levelKey, result) {
  const info = DIFFICULTIES.find((d) => d.id === difficultyOf(levelKey));
  return info ? starsFor(result, info) : null;
}

// Plus d'étoiles, puis moins d'indices, puis le temps le plus court.
export const byMerit = (a, b) =>
  (starsForLevel(b.level, b) ?? 0) - (starsForLevel(a.level, a) ?? 0) || a.hints - b.hints || a.time - b.time;

export const isBetter = (result, best, level) =>
  !best || byMerit({ ...result, level }, { ...best, level }) < 0;
