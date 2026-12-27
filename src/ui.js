import { HEIGHT, SIZE, WIDTH, cellsAt, toAxial } from './board.js';
import { createGame } from './game.js';
import { centerCell, transform } from './hex.js';
import { DIFFICULTIES, LEVEL_COUNT, getLevel, neighbors } from './levels.js';
import { PIECES } from './pieces.js';

const RADIUS = 30;
const STEP_X = Math.sqrt(3) * RADIUS;
const STORAGE_KEY = 'hexaruche';

const $ = (id) => document.getElementById(id);
const board = $('board');
const tray = $('tray');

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

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

const saved = load();
const solved = new Set(saved.solved ?? []);
let difficulty = DIFFICULTIES.some((d) => d.id === saved.difficulty) ? saved.difficulty : DIFFICULTIES[0].id;
const numbers = saved.numbers ?? {};
let game;
let selected = null; // { piece, rotation, flipped, grab }
let hovered = null;
let message = '';

const currentNumber = () => Math.min(Math.max(numbers[difficulty] | 0, 1), LEVEL_COUNT);
const levelKey = () => `${difficulty}:${currentNumber()}`;

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ difficulty, numbers, solved: [...solved] }));
}

function start() {
  game = createGame(getLevel(difficulty, currentNumber()));
  selected = null;
  hovered = null;
  message = '';
  save();
  render();
}

const shapeOf = ({ piece, rotation, flipped }) => transform(PIECES[piece].cells, rotation, flipped);

function select(piece, rotation = 0, flipped = false, grab = null) {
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
const flipSelected = () => reorient((s) => {
  s.flipped = !s.flipped;
  s.rotation = (6 - s.rotation) % 6;
});

const targetCells = (index) => cellsAt(shapeOf(selected), selected.grab, index);

function cellUnder(event) {
  const element = document.elementFromPoint(event.clientX, event.clientY);
  return element?.dataset.index === undefined ? null : Number(element.dataset.index);
}

function drawOutlines() {
  for (let i = 0; i < SIZE; i++) {
    if (game.owner[i] === null) continue;
    const [q, r] = toAxial(i);
    const [x, y] = center([q, r]);
    const around = new Set(neighbors(i).filter((n) => game.owner[n] === game.owner[i]));
    // Coins i et i+1 bordent le côté d'angle 60 * i.
    [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]].forEach(([dq, dr], side) => {
      const same = [...around].some((n) => {
        const [nq, nr] = toAxial(n);
        return nq === q + dq && nr === r + dr;
      });
      if (same) return;
      const [x1, y1] = corner(side);
      const [x2, y2] = corner(side + 1);
      svg('line', { x1: x + x1, y1: y + y1, x2: x + x2, y2: y + y2, class: 'outline' }, board);
    });
  }
}

function drawGhost() {
  board.querySelectorAll('.ghost').forEach((n) => n.remove());
  if (!selected || hovered === null) return;
  const cells = targetCells(hovered);
  const valid = game.canPlace(selected.piece, cells);
  const [q, r] = toAxial(hovered);
  const [gq, gr] = selected.grab;
  for (const [dq, dr] of shapeOf(selected)) {
    hexagon([q + dq - gq, r + dr - gr], valid ? 'ghost' : 'ghost invalid', board, PIECES[selected.piece].color);
  }
}

function renderBoard() {
  board.replaceChildren();
  board.setAttribute('viewBox', [
    -STEP_X / 2 - 4, -RADIUS - 4, STEP_X * (WIDTH + 0.5) + 8, 1.5 * RADIUS * (HEIGHT - 1) + 2 * RADIUS + 8,
  ].join(' '));
  for (let i = 0; i < SIZE; i++) {
    const piece = game.owner[i];
    const classes = ['cell'];
    if (piece !== null) classes.push('filled');
    if (game.locked.has(piece)) classes.push('locked');
    hexagon(toAxial(i), classes.join(' '), board, PIECES[piece]?.color).dataset.index = i;
  }
  drawOutlines();
  drawGhost();
}

function renderTray() {
  PIECES.forEach(({ color }, piece) => {
    const button = tray.children[piece];
    const isSelected = selected?.piece === piece;
    button.classList.toggle('placed', game.isPlaced(piece));
    button.classList.toggle('selected', isSelected);
    const shape = shapeOf(isSelected ? selected : { piece, rotation: 0, flipped: false });
    const centers = shape.map(center);
    const xs = centers.map((c) => c[0]);
    const ys = centers.map((c) => c[1]);
    // Échelle commune à toutes les pièces.
    const size = 8 * RADIUS;
    const midX = (Math.min(...xs) + Math.max(...xs)) / 2;
    const midY = (Math.min(...ys) + Math.max(...ys)) / 2;
    const preview = svg('svg', { viewBox: `${midX - size / 2} ${midY - size / 2} ${size} ${size}` });
    for (const cell of shape) hexagon(cell, 'cell filled', preview, color);
    button.replaceChildren(preview);
  });
}

function render() {
  renderBoard();
  renderTray();
  const number = currentNumber();
  const won = game.isComplete();
  $('difficulty').value = difficulty;
  $('level-label').textContent = `${solved.has(levelKey()) ? '✓ ' : ''}Niveau ${number}`;
  $('previous').disabled = number === 1;
  $('next').disabled = number === LEVEL_COUNT;
  $('rotate').disabled = $('flip').disabled = !selected;
  $('hint').disabled = won;
  $('status').className = won ? 'won' : '';
  $('status').textContent = won ? 'Bravo, la ruche est complète !' : message;
}

function checkWin() {
  if (game.isComplete()) {
    solved.add(levelKey());
    save();
  }
}

function tryPlace(index) {
  if (!selected || index === null || !game.place(selected.piece, targetCells(index))) return;
  selected = null;
  hovered = null;
  message = '';
  checkWin();
}

// Une pièce tout juste reprise n'est pas reposée au relâchement, sauf si on l'a déplacée.
let pickedAt = null;

board.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  const index = cellUnder(event);
  if (index === null) return;
  const piece = game.owner[index];
  if (selected || piece === null) {
    hovered = index;
    drawGhost();
    return;
  }
  const cells = game.owner.flatMap((owner, i) => (owner === piece ? [i] : []));
  if (!game.remove(piece)) return;
  // Retrouve l'orientation de la pièce posée pour la reprendre telle quelle.
  for (const flipped of [false, true]) {
    for (let rotation = 0; rotation < 6 && selected === null; rotation++) {
      const shape = transform(PIECES[piece].cells, rotation, flipped);
      const fit = cellsAt(shape, shape[0], cells[0]);
      if (!fit || !fit.every((c) => cells.includes(c))) continue;
      const [q0, r0] = toAxial(cells[0]);
      const [q, r] = toAxial(index);
      select(piece, rotation, flipped, [q - q0 + shape[0][0], r - r0 + shape[0][1]]);
    }
  }
  pickedAt = index;
  hovered = index;
  render();
});

window.addEventListener('pointermove', (event) => {
  if (!selected) return;
  const index = cellUnder(event);
  if (index === hovered) return;
  hovered = index;
  pickedAt = null;
  drawGhost();
});

window.addEventListener('pointerup', (event) => {
  if (event.button !== 0 || !selected) return;
  const index = cellUnder(event);
  if (index !== null && index !== pickedAt) {
    tryPlace(index);
    render();
  }
  pickedAt = null;
});

// Sans cela, le tactile reste capturé par l'élément de départ.
window.addEventListener('gotpointercapture', (event) => event.target.releasePointerCapture(event.pointerId));

window.addEventListener('contextmenu', (event) => {
  if (!selected) return;
  event.preventDefault();
  if (event.pointerType !== 'touch') rotateSelected();
});

board.addEventListener('wheel', (event) => {
  if (!selected) return;
  event.preventDefault();
  rotateSelected(Math.sign(event.deltaY));
}, { passive: false });

window.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === 'r') rotateSelected(event.shiftKey ? -1 : 1);
  if (key === 'f') flipSelected();
  if (key === 'escape') { selected = null; render(); }
});

PIECES.forEach(({ name }, piece) => {
  const button = document.createElement('button');
  button.title = name;
  button.setAttribute('aria-label', name);
  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || selected?.piece === piece) return;
    select(piece);
    render();
  });
  button.addEventListener('click', (event) => {
    // Activation au clavier.
    if (event.detail === 0) { select(piece); render(); }
  });
  tray.append(button);
});

for (const { id, name } of DIFFICULTIES) $('difficulty').add(new Option(name, id));

const go = (step) => {
  numbers[difficulty] = currentNumber() + step;
  start();
};

$('difficulty').addEventListener('change', (event) => { difficulty = event.target.value; start(); });
$('previous').addEventListener('click', () => go(-1));
$('next').addEventListener('click', () => go(1));
$('rotate').addEventListener('click', () => rotateSelected());
$('flip').addEventListener('click', flipSelected);
$('reset').addEventListener('click', start);
$('hint').addEventListener('click', () => {
  selected = null;
  const { status } = game.hint();
  message = {
    solved: 'Une pièce a été ajoutée.',
    unsolvable: 'Impossible de terminer ainsi : retire une ou plusieurs pièces.',
    limit: 'Pas d’indice trouvé : retire quelques pièces et réessaie.',
  }[status];
  checkWin();
  render();
});

start();
