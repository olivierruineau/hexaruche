import { BOARDS, getBoard } from './board.js';
import { DIFFICULTIES, LEVEL_COUNT } from './levels.js';
import { formatHints, formatTime } from './clock.js';
import { seeded } from './random.js';

// Difficulté croissante au fil de la semaine (dimanche = 0).
const BY_WEEKDAY = ['expert-unique', 'debutant', 'facile', 'moyen', 'moyen', 'difficile-unique', 'expert-unique'];

export const DAILY_HINT_DELAY = [180, 120];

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
  const number = 1 + Math.floor(random() * LEVEL_COUNT);
  const board = BOARDS[Math.floor(random() * BOARDS.length)].id;
  return { id, board, difficulty, number };
}

export function shareText({ id, board, difficulty }, { time, hints }, url, streak = 0) {
  const { name } = DIFFICULTIES.find((d) => d.id === difficulty);
  return `Hexaruche, défi du ${frenchDay(id)} (${getBoard(board).name}, ${name})\n⏱ ${formatTime(time)}, ${formatHints(hints)}${streak > 1 ? `\n🔥 ${streak} jours d’affilée` : ''}\n${url}`;
}
