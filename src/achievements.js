import { dailyChallenge, dayId } from './daily.js';
import { DIFFICULTIES } from './levels.js';
import { DAILY, categoryOf } from './scores.js';

export const formatStars = (stars) => '★'.repeat(stars) + '☆'.repeat(3 - stars);

// Trois étoiles sans indice, aucune si les indices ont tout placé.
export function starsFor(hints, hidden) {
  if (hints >= hidden) return 0;
  return Math.max(1, 3 - hints);
}

const fromDayId = (id) => {
  const [year, month, day] = id.split('-').map(Number);
  return new Date(year, month - 1, day);
};
// Numéro de jour, insensible aux changements d'heure.
const dayNumber = (id) => Date.parse(`${id}T00:00:00Z`) / 86400000;

export function difficultyOf(levelKey) {
  if (levelKey.startsWith(`${DAILY}:`)) return dailyChallenge(fromDayId(levelKey.slice(DAILY.length + 1))).difficulty;
  return categoryOf(levelKey).split('/')[1];
}

// null si la difficulté du niveau n'existe plus.
export function starsForLevel(levelKey, hints) {
  const info = DIFFICULTIES.find((d) => d.id === difficultyOf(levelKey));
  return info ? starsFor(hints, info.hidden) : null;
}

// Résultats réussis ; les niveaux d'anciennes versions sans difficulté connue sont ignorés.
export function completions(best) {
  return Object.entries(best).flatMap(([key, { time, hints }]) => {
    const difficulty = difficultyOf(key);
    const stars = starsForLevel(key, hints);
    const board = key.startsWith(`${DAILY}:`) ? null : categoryOf(key).split('/')[0];
    return stars ? [{ key, time, stars, difficulty, board }] : [];
  });
}

// Défis du jour réussis à la suite : série en cours (jusqu'à aujourd'hui ou hier) et record.
export function streaks(best, today = new Date()) {
  const days = completions(best)
    .filter((c) => c.key.startsWith(`${DAILY}:`))
    .map((c) => dayNumber(c.key.slice(DAILY.length + 1)))
    .sort((a, b) => a - b);
  let longest = 0;
  let run = 0;
  days.forEach((day, i) => {
    run = i > 0 && day === days[i - 1] + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  });
  const current = days.length && dayNumber(dayId(today)) - days.at(-1) <= 1 ? run : 0;
  return { current, longest };
}

const perfect = (list) => list.filter((c) => c.stars === 3);
const achievement = (id, name, description, target, measure) => ({ id, name, description, target, measure });

export const ACHIEVEMENTS = [
  achievement('premier', 'Première ruche', 'Réussir un niveau', 1, (list) => list.length),
  achievement('apiculteur', 'Apiculteur', 'Réussir 10 niveaux', 10, (list) => list.length),
  achievement('maitre', 'Maître de la ruche', 'Réussir 50 niveaux', 50, (list) => list.length),
  achievement('sans-filet', 'Sans filet', 'Obtenir 3 étoiles sur 10 niveaux', 10, (list) => perfect(list).length),
  achievement('eclair', 'Éclair', '3 étoiles en moins d’une minute, en Moyen ou plus', 1,
    (list) => perfect(list).filter((c) => c.time < 60000 && !['debutant', 'facile'].includes(c.difficulty)).length),
  achievement('architecte', 'Architecte', 'Réussir un niveau sur les 4 plateaux', 4,
    (list) => new Set(list.map((c) => c.board).filter(Boolean)).size),
  achievement('expert', 'Esprit d’expert', '3 étoiles en Expert', 1,
    (list) => perfect(list).filter((c) => c.difficulty === 'expert-unique').length),
  achievement('serie-3', 'Rendez-vous', '3 défis du jour d’affilée', 3, (list, streak) => streak.longest),
  achievement('serie-7', 'Fidèle', '7 défis du jour d’affilée', 7, (list, streak) => streak.longest),
  achievement('serie-30', 'Assidu', '30 défis du jour d’affilée', 30, (list, streak) => streak.longest),
];

export function achievements(best) {
  const list = completions(best);
  const streak = streaks(best);
  return ACHIEVEMENTS.map(({ measure, ...a }) => {
    const value = Math.min(measure(list, streak), a.target);
    return { ...a, value, unlocked: value === a.target };
  });
}
