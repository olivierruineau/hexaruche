import { DIFFICULTIES, LEVEL_COUNT } from './levels.js';
import { formatHints, formatTime } from './clock.js';
import { seeded } from './random.js';

// Difficulté croissante au fil de la semaine (dimanche = 0).
const BY_WEEKDAY = ['expert', 'debutant', 'facile', 'moyen', 'moyen', 'difficile', 'expert'];

export function dayId(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const frenchDay = (id) => id.split('-').reverse().join('/');

// Ne dépend que de la date locale : même défi pour tout le monde ce jour-là.
export function dailyChallenge(date) {
  const id = dayId(date);
  const random = seeded(Number(id.replaceAll('-', '')));
  const difficulty = BY_WEEKDAY[date.getDay()];
  return { id, difficulty, number: 1 + Math.floor(random() * LEVEL_COUNT) };
}

export function shareText({ id, difficulty }, { time, hints }, url) {
  const { name } = DIFFICULTIES.find((d) => d.id === difficulty);
  return `Hexaruche, défi du ${frenchDay(id)} (${name})\n⏱ ${formatTime(time)}, ${formatHints(hints)}\n${url}`;
}
