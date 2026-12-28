import { DAILY, categoryOf } from './keys.js';
import { byMerit, isBetter } from './stars.js';

export { DAILY, categoryOf };

export const RANKING_SIZE = 10;
export const DEFAULT_PLAYER = 'Moi';

// Les défis du jour diffèrent d'un jour à l'autre : on les liste par date.
const byDate = (a, b) => b.level.localeCompare(a.level) || byMerit(a, b);

export const ranking = (scores, category) =>
  scores.filter((s) => categoryOf(s.level) === category).sort(category === DAILY ? byDate : byMerit);

// Une seule ligne par joueur et par niveau, dix lignes par catégorie.
export function addScore(scores, entry) {
  const previous = scores.find((s) => s.level === entry.level && s.name === entry.name);
  if (previous && !isBetter(entry, previous, entry.level)) return scores;
  const all = [...scores.filter((s) => s !== previous), entry];
  const category = categoryOf(entry.level);
  const dropped = new Set(ranking(all, category).slice(RANKING_SIZE));
  return all.filter((s) => !dropped.has(s));
}
