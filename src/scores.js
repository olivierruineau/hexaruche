import { isBetter } from './clock.js';

export const RANKING_SIZE = 10;
export const DAILY = 'jour';
export const DEFAULT_PLAYER = 'Moi';

export const categoryOf = (levelKey) => {
  if (levelKey.startsWith(`${DAILY}:`)) return DAILY;
  const prefix = levelKey.split(':')[0];
  return prefix.includes('/') ? prefix : `rect/${prefix}`;
};

const byMerit = (a, b) => a.hints - b.hints || a.time - b.time;
// Les défis du jour diffèrent d'un jour à l'autre : on les liste par date.
const byDate = (a, b) => b.level.localeCompare(a.level) || byMerit(a, b);

export const ranking = (scores, category) =>
  scores.filter((s) => categoryOf(s.level) === category).sort(category === DAILY ? byDate : byMerit);

// Une seule ligne par joueur et par niveau, dix lignes par catégorie.
export function addScore(scores, entry) {
  const previous = scores.find((s) => s.level === entry.level && s.name === entry.name);
  if (previous && !isBetter(entry, previous)) return scores;
  const all = [...scores.filter((s) => s !== previous), entry];
  const category = categoryOf(entry.level);
  const dropped = new Set(ranking(all, category).slice(RANKING_SIZE));
  return all.filter((s) => !dropped.has(s));
}
