import { SHAPES, describeKey, noteFor } from './keys.js';
import * as sound from './sound.js';

const HUES = 8; // .hue-1 to .hue-8 in base.css
const SPARKS = 6;
const REPEAT_MS = 110; // a held key prints about nine times a second
const MUTED_KEY = 'keysmash:muted';
const SVG_NS = 'http://www.w3.org/2000/svg';

const body = document.body;
const stage = document.getElementById('stage');
const page = document.getElementById('page');
const fx = document.getElementById('fx');
const soundButton = document.getElementById('sound');
const fullscreenButton = document.getElementById('fullscreen');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

let hue = Math.floor(Math.random() * HUES);
let lastShape = '';
let lastRepeatAt = 0;
let slide = null;
let pointerAt = { x: -1, y: -1 };

// ---------------------------------------------------------------- printing

function print(item) {
  const cell = makeCell(item);
  const last = page.lastElementChild;
  if (last?.classList.contains('is-return')) cell.classList.add('line-start');
  reflow(last, () => {
    page.append(cell);
    prune();
  });
  sparkle(cell);
  body.classList.remove('is-empty');
}

function erase() {
  const cell = page.lastElementChild;
  if (!cell) return false;
  const box = cell.getBoundingClientRect();
  reflow(cell.previousElementSibling, () => cell.remove());
  body.classList.toggle('is-empty', !page.firstElementChild);
  if (calm.matches) return true;

  // Let it pop where it stood, in the overlay, so the page closes up at once.
  cell.style.left = `${box.left}px`;
  cell.style.top = `${box.top}px`;
  cell.style.width = `${box.width}px`;
  cell.style.height = `${box.height}px`;
  fx.append(cell);
  cell.animate(
    [
      { transform: 'scale(1)', opacity: 1 },
      { transform: 'scale(0.2) rotate(-30deg)', opacity: 0 },
    ],
    { duration: 180, easing: 'ease-in', fill: 'forwards' },
  ).onfinish = () => cell.remove();
  return true;
}

function clear() {
  slide?.cancel();
  page.replaceChildren();
  body.classList.add('is-empty');
}

function makeCell(item) {
  hue = (hue % HUES) + 1;
  const cell = document.createElement('span');
  cell.className = `cell hue-${hue} is-${item.kind}`;

  const glyph = document.createElement('span');
  glyph.className = 'glyph';
  glyph.style.setProperty('--tilt', `${(Math.random() * 12 - 6).toFixed(1)}deg`);

  if (item.kind === 'char') glyph.textContent = item.text;
  else if (item.kind === 'space') glyph.append(icon('dot'));
  else if (item.kind === 'return') glyph.append(icon('return'));
  else if (item.kind === 'arrow') glyph.append(icon('arrow', `point-${item.dir}`));
  else glyph.append(icon(nextShape()));

  cell.append(glyph);
  return cell;
}

function icon(name, className = '') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  if (className) svg.classList.add(className);
  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', `#shape-${name}`);
  svg.append(use);
  return svg;
}

// Random, but never the same shape twice in a row.
function nextShape() {
  const choices = SHAPES.filter((shape) => shape !== lastShape);
  lastShape = choices[Math.floor(Math.random() * choices.length)];
  return lastShape;
}

// Rows come and go as the grid wraps, which would make everything jump.
// Measure where the existing glyphs were, change the page, then glide from the
// old spot to the new one. `anchor` is any cell that survives the change.
function reflow(anchor, change) {
  const before = anchor && glyphsTop(anchor);
  change();
  slide?.cancel();
  if (!anchor?.isConnected || calm.matches) return;
  const shift = before - glyphsTop(anchor);
  if (Math.abs(shift) < 1) return;
  slide = page.animate(
    [{ transform: `translateY(${shift}px)` }, { transform: 'none' }],
    { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
  );
}

// Where a cell is drawn right now: the page's box includes a glide in
// progress, and offsetTop ignores the cell's own stamp animation.
function glyphsTop(cell) {
  return page.getBoundingClientRect().top + cell.offsetTop;
}

// Drop rows that have left the top of the screen. The page hangs from the
// bottom edge by then, so removing its first row moves nothing visible. One
// hidden row stays as a buffer, because a row sliding out is still on screen
// for a moment after the layout says it has gone.
function prune() {
  for (;;) {
    const first = page.firstElementChild;
    if (!first) return;
    const rowHeight = first.offsetHeight;
    const below = page.offsetHeight - first.offsetTop - rowHeight;
    if (below < stage.clientHeight + rowHeight) return;
    const row = [];
    for (let el = first; el && el.offsetTop === first.offsetTop; el = el.nextElementSibling) {
      row.push(el);
    }
    for (const el of row) el.remove();
  }
}

function sparkle(cell) {
  if (calm.matches) return;
  const reach = cell.offsetWidth * 0.62;
  const turn = Math.random() * Math.PI * 2;
  for (let i = 0; i < SPARKS; i += 1) {
    const angle = turn + (i / SPARKS) * Math.PI * 2;
    const distance = reach * (0.75 + Math.random() * 0.5);
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    const spark = document.createElement('i');
    spark.className = 'spark';
    cell.append(spark);
    spark.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { opacity: 1, offset: 0.6 },
        {
          transform: `translate(calc(${x}px - 50%), calc(${y}px - 50%)) scale(0.3)`,
          opacity: 0,
        },
      ],
      { duration: 460, delay: 70, easing: 'cubic-bezier(0.15, 0.7, 0.3, 1)' },
    ).onfinish = () => spark.remove();
  }
}

// ------------------------------------------------------------------- input

function onKeyDown(event) {
  // Every key is a toy here. Swallow whatever the browser would have done with
  // it (scrolling, find, print, reload) so a smash can't wander off the game.
  event.preventDefault();
  if (event.repeat) {
    const now = performance.now();
    if (now - lastRepeatAt < REPEAT_MS) return;
    lastRepeatAt = now;
  }
  body.classList.add('is-quiet');

  const item = describeKey(event.key);
  const pitch = noteFor(event.code, event.key);
  if (item.kind === 'erase') {
    if (erase()) sound.swoop();
    return;
  }
  print(item);
  if (item.kind === 'space') {
    sound.note(48, { length: 0.3, gain: 0.4 });
  } else if (item.kind === 'return') {
    sound.note(72);
    sound.note(79, { delay: 0.09 });
  } else if (item.kind === 'shape') {
    chime(pitch);
  } else {
    sound.note(pitch);
  }
}

function chime(pitch) {
  sound.note(pitch);
  sound.note(pitch + 12, { delay: 0.07, gain: 0.15 });
}

function onPointerDown(event) {
  body.classList.remove('is-quiet');
  if (event.target.closest('.controls')) return;
  print({ kind: 'shape' });
  chime(noteFor('', lastShape));
}

// Bring the controls and the pointer back. Browsers also send a "move" when
// the page shifts under a still pointer, so only count real movement.
function onPointerMove(event) {
  if (event.clientX === pointerAt.x && event.clientY === pointerAt.y) return;
  pointerAt = { x: event.clientX, y: event.clientY };
  body.classList.remove('is-quiet');
}

window.addEventListener('keydown', onKeyDown);
// A focused button fires on the way up from Space; don't let it.
window.addEventListener('keyup', (event) => event.preventDefault());
window.addEventListener('pointerdown', onPointerDown);
window.addEventListener('pointermove', onPointerMove);
window.addEventListener('contextmenu', (event) => event.preventDefault());
// The trackpad sits right under the keyboard: no pinch-zoom, no swiping back.
window.addEventListener('wheel', (event) => event.preventDefault(), { passive: false });
window.addEventListener('gesturestart', (event) => event.preventDefault()); // Safari's pinch

// ---------------------------------------------------------------- controls

function setMuted(muted) {
  sound.setMuted(muted);
  soundButton.setAttribute('aria-pressed', String(!muted));
}

function readMuted() {
  try {
    return localStorage.getItem(MUTED_KEY) === '1';
  } catch {
    return false; // storage can be blocked; sound just starts on
  }
}

soundButton.addEventListener('click', () => {
  const muted = soundButton.getAttribute('aria-pressed') === 'true';
  setMuted(muted);
  try {
    localStorage.setItem(MUTED_KEY, muted ? '1' : '0');
  } catch {
    // not remembered, still muted for now
  }
});

document.getElementById('clear').addEventListener('click', clear);

if (document.fullscreenEnabled) {
  fullscreenButton.addEventListener('click', () => {
    const change = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    change.catch(() => {}); // the browser said no; stay as we are
  });
  document.addEventListener('fullscreenchange', () => {
    const on = Boolean(document.fullscreenElement);
    fullscreenButton.setAttribute('aria-pressed', String(on));
    // Chromium only: while full screen, hand Escape and friends to the game
    // too. Leaving then takes a long press of Escape, which suits small hands.
    if (on) navigator.keyboard?.lock?.().catch(() => {});
    else navigator.keyboard?.unlock?.();
  });
} else {
  fullscreenButton.hidden = true;
}

// Keep focus off the controls so the next key press can't trigger one.
for (const control of document.querySelectorAll('.control')) {
  control.addEventListener('click', () => control.blur());
}

setMuted(readMuted());
