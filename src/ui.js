import { achievements, completions, streaks } from './achievements.js';
import { BOARDS, getBoard } from './board.js';
import { createClock, formatHints, formatTime, hintWait } from './clock.js';
import { DAILY_HINT_DELAY, dailyChallenge, frenchDay, shareText } from './daily.js';
import { createGame } from './game.js';
import { centerCell, transform } from './hex.js';
import { createHistory } from './history.js';
import { DIFFICULTIES, LEVEL_COUNT, getLevel } from './levels.js';
import { PIECES } from './pieces.js';
import { DAILY, DEFAULT_PLAYER, addScore, ranking } from './scores.js';
import { formatStars, isBetter, starsFor, starsForLevel } from './stars.js';
import { load, store } from './storage.js';

const RADIUS = 30;
const STEP_X = Math.sqrt(3) * RADIUS;
const DRAG_THRESHOLD = 10;
const TOUCH_LIFT = 70; // la pièce glissée au doigt reste visible au-dessus

const $ = (id) => document.getElementById(id);
const boardSvg = $('board');
const tray = $('tray');
const floating = $('floating');
// Sur écran étroit, le plateau est affiché debout (tourné d'un quart de tour).
const narrow = window.matchMedia('(max-width: 600px)');
let upright = false; // quart de tour appliqué au plateau et aux pièces
const turn = ([x, y]) => (upright ? [-y, x] : [x, y]);
const turned = () => (upright ? 'rotate(90)' : '');

const center = ([q, r]) => [STEP_X * (q + r / 2), 1.5 * RADIUS * r];
const corner = (i) => {
  const angle = (Math.PI / 180) * (60 * i - 30);
  return [RADIUS * Math.cos(angle), RADIUS * Math.sin(angle)];
};

function svg(tag, attributes, parent) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  parent?.append(node);
  return node;
}

function hexagon(position, className, parent, color) {
  const [x, y] = center(position);
  const points = Array.from({ length: 6 }, (_, i) => corner(i))
    .map(([dx, dy]) => `${x + dx},${y + dy}`).join(' ');
  const node = svg('polygon', { points, class: className }, parent);
  if (color) node.style.setProperty('--color', color);
  return node;
}

const saved = load();
const solved = new Set(saved.solved ?? []);
let difficulty = DIFFICULTIES.find((d) => d.id === saved.difficulty || d.id === `${saved.difficulty}-unique`)?.id
  ?? DIFFICULTIES[0].id;
const numbers = saved.numbers ?? {};
const games = saved.games ?? {}; // parties en cours
const best = saved.best ?? {};
let player = saved.player || DEFAULT_PLAYER;
// Les records antérieurs au classement y sont repris.
let scores = saved.scores
  ?? Object.entries(best).reduce((list, [level, result]) => addScore(list, { level, name: player, ...result }), []);
let daily = null; // défi du jour en cours, sinon niveau choisi
let boardId = getBoard(saved.board) ? saved.board : BOARDS[0].id;
let board; // forme du plateau affiché
let clock;
const HINT_WAITING = 'L’indice se débloque avec le temps de jeu.';
let hints;
let lastHint; // temps de jeu au dernier indice
let result; // bilan affiché après la victoire
let history;
let game;
let selected = null; // { piece, rotation, flipped, grab }
let hovered = null;
let message = '';

// Le rectangle garde ses clés d'origine pour conserver la progression.
const prefix = () => (boardId === 'rect' ? difficulty : `${boardId}/${difficulty}`);
const currentNumber = () => Math.min(Math.max(numbers[prefix()] | 0, 1), LEVEL_COUNT);
const levelKey = () => (daily ? `jour:${daily.id}` : `${prefix()}:${currentNumber()}`);

function save() {
  store({ board: boardId, difficulty, numbers, solved: [...solved], games, best, player, scores });
}

function keepGame() {
  const key = levelKey();
  const elapsed = clock.elapsed();
  // Une position intacte, sans temps ni indice, n'est pas une partie en cours.
  if (game.isComplete() || (game.isPristine() && !elapsed && !hints)) delete games[key];
  else games[key] = { grid: game.serialize(), elapsed, hints, lastHint };
  save();
}

// Appelée après chaque geste : historique et partie en cours.
function commit() {
  history.record(game.serialize());
  keepGame();
}

function travel(direction) {
  if (game.isComplete()) return;
  endDrag();
  selected = null;
  message = '';
  game.restore(history[direction]());
  keepGame();
  render();
}

function hintRemaining() {
  const delays = daily ? DAILY_HINT_DELAY : DIFFICULTIES.find((d) => d.id === game.level.difficulty).hintDelay;
  return hintWait(delays, clock.elapsed(), hints, lastHint);
}

// Le bouton reste cliquable pendant l'attente : un clic lance le décompte.
function renderHint() {
  const wait = game.isComplete() ? 0 : hintRemaining();
  $('hint').textContent = wait ? `Indice ${formatTime(Math.ceil(wait / 1000) * 1000)}` : 'Indice';
  $('hint').setAttribute('aria-disabled', wait > 0);
  if (!wait && message === HINT_WAITING) {
    message = '';
    $('status').textContent = '';
  }
}

function renderTimer() {
  renderHint();
  const time = result?.time ?? clock.elapsed();
  const info = DIFFICULTIES.find((d) => d.id === game.level.difficulty);
  // Étoiles encore accessibles, et l'échéance pour les obtenir.
  const stars = result ? 0 : starsFor({ hints, time }, info);
  const limit = stars > 1 && info.starTimes[3 - stars];
  const goal = stars > 0 && `${formatStars(stars)}${limit ? ` avant ${formatTime(limit * 1000)}` : ''}`;
  $('timer').textContent = [`⏱ ${formatTime(time)}`, hints && formatHints(hints), goal, info.unique && 'solution unique']
    .filter(Boolean).join(' · ');
}

function leave() {
  clock.pause();
  if (!game.isComplete()) keepGame();
}

function start() {
  // Les défis inachevés des jours passés ne sont plus accessibles.
  for (const key of Object.keys(games)) {
    if (key.startsWith('jour:') && key !== `jour:${dailyChallenge(new Date()).id}` && key !== levelKey()) delete games[key];
  }
  const level = daily
    ? getLevel(daily.difficulty, daily.number, daily.board)
    : getLevel(difficulty, currentNumber(), boardId);
  board = getBoard(level.board);
  game = createGame(level);
  game.restore(games[levelKey()]?.grid);
  history = createHistory(game.serialize());
  clock = createClock(games[levelKey()]?.elapsed);
  hints = games[levelKey()]?.hints ?? 0;
  lastHint = games[levelKey()]?.lastHint ?? 0;
  result = null;
  selected = null;
  hovered = null;
  message = '';
  save();
  render();
}

const shapeOf = ({ piece, rotation, flipped }) => transform(PIECES[piece].cells, rotation, flipped);

function select(piece, rotation = 0, flipped = false, grab = null) {
  clock.start();
  selected = { piece, rotation, flipped };
  selected.grab = grab ?? centerCell(shapeOf(selected));
  message = '';
}

function reorient(change) {
  if (!selected) return;
  change(selected);
  selected.grab = centerCell(shapeOf(selected));
  render();
}

const rotateSelected = (step = 1) => reorient((s) => {
  s.rotation = (s.rotation + step + 6) % 6;
});
// Miroir gauche-droite de ce qui est affiché : un demi-tour compense quand le plateau n'est pas tourné.
const flipSelected = () => reorient((s) => {
  s.flipped = !s.flipped;
  s.rotation = ((upright ? 6 : 9) - s.rotation) % 6;
});

const targetCells = (index) => board.cellsAt(shapeOf(selected), selected.grab, index);

function cellUnder(x, y) {
  const element = document.elementFromPoint(x, y);
  return element?.dataset.index === undefined ? null : Number(element.dataset.index);
}

function drawOutlines(layer) {
  const movable = []; // tracées en dernier pour passer au-dessus des voisines
  for (let i = 0; i < board.size; i++) {
    if (game.owner[i] === null) continue;
    const [q, r] = board.toAxial(i);
    const [x, y] = center([q, r]);
    const around = new Set(board.neighbors(i).filter((n) => game.owner[n] === game.owner[i]));
    // Coins i et i+1 bordent le côté d'angle 60 * i.
    [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]].forEach(([dq, dr], side) => {
      const same = [...around].some((n) => {
        const [nq, nr] = board.toAxial(n);
        return nq === q + dq && nr === r + dr;
      });
      if (same) return;
      const [x1, y1] = corner(side);
      const [x2, y2] = corner(side + 1);
      const locked = game.locked.has(game.owner[i]);
      const line = svg('line', { x1: x + x1, y1: y + y1, x2: x + x2, y2: y + y2, class: locked ? 'outline' : 'outline movable' }, layer);
      if (!locked) movable.push(line);
    });
  }
  layer.append(...movable);
  for (let i = 0; i < board.size; i++) {
    if (!game.locked.has(game.owner[i])) continue;
    const [cx, cy] = center(board.toAxial(i));
    svg('circle', { cx, cy, r: RADIUS * 0.2, class: 'rivet' }, layer);
  }
}

function drawGhost() {
  boardSvg.querySelectorAll('.ghost').forEach((n) => n.remove());
  if (!selected || hovered === null) return;
  const cells = targetCells(hovered);
  const valid = game.canPlace(selected.piece, cells);
  const [q, r] = board.toAxial(hovered);
  const [gq, gr] = selected.grab;
  for (const [dq, dr] of shapeOf(selected)) {
    hexagon([q + dq - gq, r + dr - gr], valid ? 'ghost' : 'ghost invalid', boardSvg.firstChild, PIECES[selected.piece].color);
  }
}

function renderBoard() {
  boardSvg.replaceChildren();
  const centers = Array.from({ length: board.size }, (_, i) => center(board.toAxial(i)));
  const xs = centers.map((c) => c[0]);
  const ys = centers.map((c) => c[1]);
  const x = Math.min(...xs) - STEP_X / 2 - 4;
  const y = Math.min(...ys) - RADIUS - 4;
  const width = Math.max(...xs) - Math.min(...xs) + STEP_X + 8;
  const height = Math.max(...ys) - Math.min(...ys) + 2 * RADIUS + 8;
  // Sur écran étroit, seuls les plateaux plus larges que hauts sont tournés.
  upright = narrow.matches && width > height * 1.3;
  const box = upright ? [-(y + height), x, height, width] : [x, y, width, height];
  boardSvg.setAttribute('viewBox', box.join(' '));
  const layer = svg('g', { transform: turned() }, boardSvg);
  for (let i = 0; i < board.size; i++) {
    const piece = game.owner[i];
    const classes = ['cell'];
    if (piece !== null) classes.push('filled');
    if (game.locked.has(piece)) classes.push('locked');
    const cell = hexagon(board.toAxial(i), classes.join(' '), layer, PIECES[piece]?.color);
    cell.dataset.index = i;
    cell.style.setProperty('--delay', `${Math.round((center(board.toAxial(i))[0] - x) * 1.2)}ms`);
  }
  drawOutlines(layer);
  drawGhost();
}

function bounds(shape) {
  const centers = shape.map((cell) => turn(center(cell)));
  const xs = centers.map((c) => c[0]);
  const ys = centers.map((c) => c[1]);
  const left = Math.min(...xs) - RADIUS;
  const top = Math.min(...ys) - RADIUS;
  return { left, top, width: Math.max(...xs) + RADIUS - left, height: Math.max(...ys) + RADIUS - top };
}

function pieceSvg(shape, color, box) {
  const node = svg('svg', { viewBox: box.join(' ') });
  const layer = svg('g', { transform: turned() }, node);
  for (const cell of shape) hexagon(cell, 'cell filled', layer, color);
  return node;
}

function renderTray() {
  PIECES.forEach(({ color }, piece) => {
    const button = tray.children[piece];
    const isSelected = selected?.piece === piece;
    button.classList.toggle('placed', game.isPlaced(piece));
    button.classList.toggle('selected', isSelected);
    const shape = shapeOf(isSelected ? selected : { piece, rotation: 0, flipped: false });
    const { left, top, width, height } = bounds(shape);
    // Échelle commune à toutes les pièces.
    const size = 8.5 * RADIUS;
    button.replaceChildren(pieceSvg(shape, color,
      [left + width / 2 - size / 2, top + height / 2 - size / 2, size, size]));
  });
}

// Pièce qui suit le pointeur tant qu'elle n'est pas au-dessus du plateau.
function drawFloating(x, y) {
  floating.replaceChildren();
  if (!selected || !drag?.moved || hovered !== null) return;
  const shape = shapeOf(selected);
  const { left, top, width, height } = bounds(shape);
  const scale = boardSvg.getScreenCTM().a;
  const [gx, gy] = turn(center(selected.grab));
  const node = pieceSvg(shape, PIECES[selected.piece].color, [left, top, width, height]);
  node.setAttribute('width', width * scale);
  node.setAttribute('height', height * scale);
  node.style.left = `${x - (gx - left) * scale}px`;
  node.style.top = `${y - (gy - top) * scale}px`;
  floating.append(node);
}

function render() {
  renderBoard();
  renderTray();
  const number = currentNumber();
  const won = game.isComplete();
  const tick = solved.has(levelKey()) ? '✓ ' : '';
  $('difficulty').value = daily?.difficulty ?? difficulty;
  $('shape').value = board.id;
  $('level-label').textContent = tick + (daily ? `Défi du ${frenchDay(daily.id)}` : `Niveau ${number}`);
  $('level-label').disabled = Boolean(daily);
  $('previous').hidden = $('next').hidden = Boolean(daily);
  $('previous').disabled = number === 1;
  $('next').disabled = number === LEVEL_COUNT;
  $('daily').textContent = daily ? 'Niveaux' : 'Défi du jour';
  $('rotate').disabled = $('rotate-back').disabled = $('flip').disabled = !selected;
  $('hint').disabled = won;
  $('undo').disabled = won || !history.canUndo();
  $('redo').disabled = won || !history.canRedo();
  // Un défi déjà réussi reste partageable.
  const shareable = Boolean(daily && (won || best[levelKey()]));
  $('share').hidden = !shareable;
  $('next-level').hidden = !won || Boolean(daily) || number === LEVEL_COUNT;
  $('victory').hidden = $('share').hidden && $('next-level').hidden;
  boardSvg.classList.toggle('won', won);
  $('status').className = won ? 'won' : '';
  const record = best[levelKey()];
  let text = message;
  if (won) {
    text = `Bravo, la ruche est complète ! ${formatStars(result.stars)} ${formatTime(result.time)}, ${formatHints(result.hints)}${result.record ? ' : record !' : ''}`;
    const { current } = streaks(best);
    if (daily && current > 1) text += ` Série : ${current} jours.`;
    if (result.unlocked.length) text += ` Succès débloqué : ${result.unlocked.join(', ')}.`;
  } else if (!text && record) {
    text = `Meilleur : ${formatTime(record.time)}, ${formatHints(record.hints)}`;
  }
  $('status').textContent = text;
  renderTimer();
}

function checkWin() {
  if (!game.isComplete()) return;
  clock.pause();
  const key = levelKey();
  const outcome = { time: clock.elapsed(), hints };
  const before = new Set(achievements(best).filter((a) => a.unlocked).map((a) => a.id));
  const info = DIFFICULTIES.find((d) => d.id === game.level.difficulty);
  result = { ...outcome, stars: starsFor(outcome, info), record: isBetter(outcome, best[key], key) };
  if (result.record) best[key] = outcome;
  solved.add(key);
  result.unlocked = achievements(best).filter((a) => a.unlocked && !before.has(a.id)).map((a) => a.name);
  scores = addScore(scores, { level: key, name: player, ...outcome, date: new Date().toISOString() });
  save();
  // Évite que le navigateur efface la progression quand l'espace manque.
  navigator.storage?.persist?.().catch(() => {});
}

function tryPlace(index) {
  if (!selected || index === null || !game.place(selected.piece, targetCells(index))) return;
  selected = null;
  hovered = null;
  message = '';
  checkWin();
}

// Geste en cours : un appui sans mouvement et un glisser n'ont pas le même effet.
let drag = null;

const startDrag = (event, onTap) => {
  drag = { x: event.clientX, y: event.clientY, moved: false, onTap };
};

function pointedAt(event) {
  const lift = drag?.moved && event.pointerType === 'touch' ? TOUCH_LIFT : 0;
  return [event.clientX, event.clientY - lift];
}

function endDrag() {
  drag = null;
  floating.replaceChildren();
}

function pickUp(piece, index) {
  const cells = game.owner.flatMap((owner, i) => (owner === piece ? [i] : []));
  if (!game.remove(piece)) return false;
  // Retrouve l'orientation de la pièce posée pour la reprendre telle quelle.
  for (const flipped of [false, true]) {
    for (let rotation = 0; rotation < 6; rotation++) {
      const shape = transform(PIECES[piece].cells, rotation, flipped);
      const fit = board.cellsAt(shape, shape[0], cells[0]);
      if (!fit || !fit.every((c) => cells.includes(c))) continue;
      const [q0, r0] = board.toAxial(cells[0]);
      const [q, r] = board.toAxial(index);
      select(piece, rotation, flipped, [q - q0 + shape[0][0], r - r0 + shape[0][1]]);
      return true;
    }
  }
  return false;
}

boardSvg.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  const index = cellUnder(event.clientX, event.clientY);
  if (index === null) return;
  const piece = game.owner[index];
  hovered = index;
  // Une case occupée ne peut rien recevoir : y cliquer reprend la pièce, même avec une autre en main.
  if (piece !== null && pickUp(piece, index)) {
    startDrag(event, () => {});
    commit();
    render();
  } else {
    startDrag(event, () => tryPlace(index));
    drawGhost();
  }
});

window.addEventListener('pointermove', (event) => {
  if (!selected) return;
  if (drag && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > DRAG_THRESHOLD) drag.moved = true;
  const [x, y] = pointedAt(event);
  const index = cellUnder(x, y);
  if (index !== hovered) {
    hovered = index;
    drawGhost();
  }
  drawFloating(x, y);
});

window.addEventListener('pointerup', (event) => {
  if (event.button !== 0 || !drag) return;
  if (drag.moved) tryPlace(cellUnder(...pointedAt(event)));
  else drag.onTap();
  endDrag();
  commit();
  render();
});

window.addEventListener('pointercancel', endDrag);

// Sans cela, le tactile reste capturé par l'élément de départ.
window.addEventListener('gotpointercapture', (event) => event.target.releasePointerCapture(event.pointerId));

window.addEventListener('contextmenu', (event) => {
  if (!selected) return;
  event.preventDefault();
  if (event.pointerType !== 'touch') rotateSelected(-1);
});

boardSvg.addEventListener('wheel', (event) => {
  if (!selected) return;
  event.preventDefault();
  rotateSelected(Math.sign(event.deltaY));
}, { passive: false });

window.addEventListener('keydown', (event) => {
  if (document.querySelector('dialog[open]')) return;
  const key = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y')) {
    event.preventDefault();
    travel(key === 'y' || event.shiftKey ? 'redo' : 'undo');
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (key === 'r') rotateSelected(event.shiftKey ? -1 : 1);
  if (key === 'f') flipSelected();
  if (key === 'p') toggleFullscreen();
  if (key === 'escape') {
    if (!selected) setImmersive(false);
    selected = null;
    render();
  }
});

PIECES.forEach(({ name }, piece) => {
  const button = document.createElement('button');
  button.title = name;
  button.setAttribute('aria-label', name);
  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    if (selected?.piece === piece) {
      startDrag(event, () => rotateSelected());
    } else {
      select(piece);
      hovered = null;
      startDrag(event, () => {});
      render();
    }
  });
  button.addEventListener('click', (event) => {
    // Activation au clavier.
    if (event.detail === 0) { select(piece); render(); }
  });
  tray.append(button);
});

for (const { id, name } of DIFFICULTIES) $('difficulty').add(new Option(name, id));
for (const { id, name } of BOARDS) $('shape').add(new Option(name, id));

const go = (step) => {
  leave();
  numbers[prefix()] = currentNumber() + step;
  start();
};

function showLevels() {
  const { name } = DIFFICULTIES.find((d) => d.id === difficulty);
  const stars = new Map(completions(best).map((c) => [c.key, c.stars]));
  const buttons = Array.from({ length: LEVEL_COUNT }, (_, i) => {
    const number = i + 1;
    const key = `${prefix()}:${number}`;
    const button = document.createElement('button');
    button.textContent = number;
    if (best[key]) button.title = `${formatTime(best[key].time)}, ${formatHints(best[key].hints)}`;
    button.className = solved.has(key) ? 'done' : games[key] ? 'started' : '';
    if (number === currentNumber()) button.setAttribute('aria-current', 'true');
    if (stars.has(key)) {
      const mark = document.createElement('small');
      mark.textContent = formatStars(stars.get(key));
      button.append(mark);
    }
    button.addEventListener('click', () => {
      leave();
      numbers[prefix()] = number;
      $('levels').close();
      start();
    });
    return button;
  });
  const done = buttons.filter((b) => b.classList.contains('done')).length;
  $('levels-title').textContent = `${board.name}, ${name} : ${done} / ${LEVEL_COUNT}`;
  $('level-grid').replaceChildren(...buttons);
  $('levels').showModal();
  $('level-grid').querySelector('[aria-current]').scrollIntoView({ block: 'center' });
}

function describeLevel(level) {
  const [prefix, id] = level.split(':');
  return prefix === DAILY ? frenchDay(id) : id;
}

function renderRanking() {
  const category = $('category').value;
  const rows = ranking(scores, category).map((score) => {
    const row = document.createElement('tr');
    const stars = starsForLevel(score.level, score);
    const cells = [score.name, describeLevel(score.level), formatTime(score.time), score.hints,
      stars === null ? '—' : formatStars(stars)];
    for (const text of cells) row.insertCell().textContent = text;
    row.cells[0].className = 'name';
    row.cells[4].className = 'stars';
    return row;
  });
  $('ranking-rows').replaceChildren(...rows);
  $('ranking-empty').hidden = rows.length > 0;
}

function showRanking() {
  $('player').value = player;
  $('category').value = daily ? DAILY : `${boardId}/${difficulty}`;
  renderRanking();
  $('ranking').showModal();
}

function showAchievements() {
  const { current, longest } = streaks(best);
  const total = completions(best).reduce((n, c) => n + c.stars, 0);
  $('summary').textContent = `★ ${total} · Série en cours : ${current} j · Record : ${longest} j`;
  $('achievement-list').replaceChildren(...achievements(best).map((a) => {
    const item = document.createElement('li');
    item.className = a.unlocked ? 'unlocked' : '';
    const title = document.createElement('strong');
    title.textContent = a.name;
    const detail = document.createElement('span');
    detail.textContent = `${a.description} (${a.value} / ${a.target})`;
    item.append(title, detail);
    return item;
  }));
  $('achievements').showModal();
}

$('show-achievements').addEventListener('click', showAchievements);
$('close-achievements').addEventListener('click', () => $('achievements').close());
$('category').add(new Option('Défi du jour', DAILY));
for (const shape of BOARDS) {
  for (const { id, name } of DIFFICULTIES) $('category').add(new Option(`${shape.name}, ${name}`, `${shape.id}/${id}`));
}
$('show-ranking').addEventListener('click', showRanking);
$('close-ranking').addEventListener('click', () => $('ranking').close());
$('category').addEventListener('change', renderRanking);
$('player').addEventListener('change', (event) => {
  player = event.target.value.trim() || DEFAULT_PLAYER;
  event.target.value = player;
  save();
});

// Le mode immersif reste disponible là où le plein écran n'existe pas (iPhone).
function setImmersive(active) {
  document.body.classList.toggle('immersive', active);
  $('fullscreen').setAttribute('aria-pressed', active);
}

function toggleFullscreen() {
  const active = !document.body.classList.contains('immersive');
  setImmersive(active);
  if (active) document.documentElement.requestFullscreen?.().catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}

$('fullscreen').addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) setImmersive(false);
});

$('level-label').addEventListener('click', showLevels);
$('close-levels').addEventListener('click', () => $('levels').close());
$('next-level').addEventListener('click', () => go(1));
$('difficulty').addEventListener('change', (event) => { leave(); daily = null; difficulty = event.target.value; start(); });
$('shape').addEventListener('change', (event) => { leave(); daily = null; boardId = event.target.value; start(); });
$('daily').addEventListener('click', () => {
  leave();
  daily = daily ? null : dailyChallenge(new Date());
  start();
});
$('share').addEventListener('click', async () => {
  const text = shareText(daily, result ?? best[levelKey()], location.origin + location.pathname, streaks(best).current);
  try {
    if (navigator.share) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      $('status').textContent = 'Résultat copié dans le presse-papiers.';
    }
  } catch (error) {
    if (error.name !== 'AbortError') $('status').textContent = text;
  }
});
$('previous').addEventListener('click', () => go(-1));
$('next').addEventListener('click', () => go(1));
$('rotate').addEventListener('click', () => rotateSelected());
$('rotate-back').addEventListener('click', () => rotateSelected(-1));
$('flip').addEventListener('click', flipSelected);
narrow.addEventListener('change', render);
$('reset').addEventListener('click', () => {
  // Après la victoire, on repart de zéro ; sinon le chronomètre continue.
  if (game.isComplete()) { start(); return; }
  game.reset();
  selected = null;
  message = '';
  commit();
  render();
});
$('undo').addEventListener('click', () => travel('undo'));
$('redo').addEventListener('click', () => travel('redo'));
$('hint').addEventListener('click', () => {
  selected = null;
  clock.start();
  if (hintRemaining()) {
    message = HINT_WAITING;
    render();
    return;
  }
  const { status } = game.hint();
  if (status === 'solved') {
    hints++;
    lastHint = clock.elapsed();
  }
  message = {
    solved: 'Une pièce a été ajoutée.',
    unsolvable: 'Impossible de terminer ainsi : retire une ou plusieurs pièces.',
    limit: 'Pas d’indice trouvé : retire quelques pièces et réessaie.',
  }[status];
  checkWin();
  commit();
  render();
});

start();

setInterval(renderTimer, 500);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) leave();
  else if (clock.elapsed() && !game.isComplete()) clock.start();
});
window.addEventListener('pagehide', leave);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
