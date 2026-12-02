import { EMOJI, describeKey, noteFor } from './keys.js';
import { DEFAULT_LIMIT, deadlineFor, leftLabel, limitFrom, timeLeft } from './session.js';
import * as sound from './sound.js';

const HUES = 8; // .hue-1 to .hue-8 in base.css
const SPARKS = 6;
const REPEAT_MS = 110; // a held key prints about nine times a second
const LIFETIME_MS = 6000; // how long each glyph stays: time enough for a short word
const FADE_MS = 500;
const HOLD_MS = 2000; // how long a grown-up holds the button to play again
const MUTED_KEY = 'keysmash:muted';
const LIMIT_KEY = 'keysmash:limit';
const SVG_NS = 'http://www.w3.org/2000/svg';

const body = document.body;
const stage = document.getElementById('stage');
const page = document.getElementById('page');
const fx = document.getElementById('fx');
const soundButton = document.getElementById('sound');
const fullscreenButton = document.getElementById('fullscreen');
const startButton = document.getElementById('start-button');
const limitChoices = [...document.querySelectorAll('input[name="limit"]')];
const timeLeftLabel = document.getElementById('time-left');
const againButton = document.getElementById('again');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

let started = false;
let over = false; // the session's time is up
let deadline = 0;
let ticker = 0;
let holding = 0;
let hue = Math.floor(Math.random() * HUES);
let lastEmoji = '';
let lastRepeatAt = 0;
let slide = null;
let pointerAt = { x: -1, y: -1 };

// ------------------------------------------------------------------- start

// Until this runs the page is an ordinary web page showing a Start button.
// Starting has to come from a real click, tap or key press, because that is
// the only time a browser lets a page go full screen.
function start() {
  if (started) return;
  started = true;
  body.classList.add('is-started');
  enterFullscreen();
  deadline = deadlineFor(pickedLimit(), Date.now());
  ticker = window.setInterval(tick, 1000);
  tick();
}

function enterFullscreen() {
  if (!document.fullscreenEnabled || document.fullscreenElement) return;
  document.documentElement
    .requestFullscreen({ navigationUI: 'hide' })
    .catch(() => {}); // the browser said no; play in the window instead
}

// ----------------------------------------------------------------- session

// A session lasts as long as the grown-up picked on the start screen. It ends
// by the clock on the wall, because timers slow down in a background tab and
// stop altogether while a laptop sleeps.
function tick() {
  const left = timeLeft(deadline, Date.now());
  if (left > 0) timeLeftLabel.textContent = leftLabel(left);
  else finish();
}

// Time is up: put everything away and say so. From here the keyboard and
// taps do nothing, and full screen stays on so the keys still can't reach
// the browser.
function finish() {
  window.clearInterval(ticker);
  over = true;
  clear();
  timeLeftLabel.textContent = '';
  body.classList.remove('is-quiet');
  body.classList.add('is-over');
  if (document.hidden) return; // nobody is looking; end quietly
  sound.note(79, { length: 0.9, gain: 0.2 });
  sound.note(76, { delay: 0.35, length: 0.9, gain: 0.2 });
  sound.note(72, { delay: 0.7, length: 1.4, gain: 0.2 });
}

// Back to the start screen, where a grown-up can start another session.
function reset() {
  letGo();
  started = false;
  over = false;
  body.classList.remove('is-started', 'is-over', 'has-typed');
}

// Playing again is the grown-up's call, so the button takes a steady hold,
// which small hands rarely manage by accident.
function hold(event) {
  if (!event.isPrimary || event.button !== 0) return;
  letGo();
  againButton.classList.add('is-held');
  holding = window.setTimeout(reset, HOLD_MS);
}

function letGo() {
  window.clearTimeout(holding);
  againButton.classList.remove('is-held');
}

function pickedLimit() {
  return limitFrom(limitChoices.find((choice) => choice.checked)?.value);
}

function readLimit() {
  try {
    return limitFrom(localStorage.getItem(LIMIT_KEY));
  } catch {
    return DEFAULT_LIMIT; // storage can be blocked; the picker starts on the default
  }
}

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
  window.setTimeout(fade, LIFETIME_MS, cell);
  body.classList.add('has-typed');
}

// A glyph's time is up. It fades where it stands and leaves a blank cell
// behind, so the glyphs after it don't shuffle along.
function fade(cell) {
  const gone = () => {
    if (cell.parentElement !== page) return;
    cell.classList.add('is-gone');
    tidy();
  };
  if (cell.parentElement !== page) return; // erased, cleared or scrolled away
  if (calm.matches) {
    gone();
    return;
  }
  cell.animate(
    [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-10%) scale(0.85)' }],
    { duration: FADE_MS, easing: 'ease-in', fill: 'forwards' },
  ).onfinish = gone;
}

// Clear away what has faded. Glyphs fade oldest first, so the blanks collect
// at the front of the page: drop rows that are blank all the way across, keep
// blanks that share a row with something still showing, and go back to an
// empty page once nothing is left, so the next word starts from the beginning.
function tidy() {
  const showing = page.querySelector('.cell:not(.is-gone)');
  if (!showing) {
    clear();
    return;
  }
  reflow(showing, () => {
    for (;;) {
      const row = firstRow();
      if (row.some((cell) => !cell.classList.contains('is-gone'))) return;
      for (const cell of row) cell.remove();
    }
  });
}

function erase() {
  const cell = page.lastElementChild;
  if (!cell) return false;
  const box = cell.getBoundingClientRect();
  reflow(cell.previousElementSibling, () => cell.remove());
  tidy();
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
}

function makeCell(item) {
  hue = (hue % HUES) + 1;
  const cell = document.createElement('span');
  cell.className = `cell hue-${hue} is-${item.kind}`;

  const glyph = document.createElement('span');
  glyph.className = 'glyph';
  glyph.style.setProperty('--tilt', `${(Math.random() * 12 - 6).toFixed(1)}deg`);

  if (item.kind === 'char') glyph.textContent = item.text;
  else if (item.kind === 'emoji') glyph.textContent = nextEmoji();
  else glyph.append(icon(item.kind === 'space' ? 'dot' : 'return'));

  cell.append(glyph);
  return cell;
}

function icon(name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', `#mark-${name}`);
  svg.append(use);
  return svg;
}

// Random, but never the same emoji twice in a row.
function nextEmoji() {
  const choices = EMOJI.filter((emoji) => emoji !== lastEmoji);
  lastEmoji = choices[Math.floor(Math.random() * choices.length)];
  return lastEmoji;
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
    for (const cell of firstRow()) cell.remove();
  }
}

function firstRow() {
  const first = page.firstElementChild;
  const row = [];
  for (let cell = first; cell && cell.offsetTop === first.offsetTop; cell = cell.nextElementSibling) {
    row.push(cell);
  }
  return row;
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
  if (!started) {
    // The start screen leaves the browser's own shortcuts alone. Typing a
    // letter, a number, Space or Enter starts the game, like the button does.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const { kind } = describeKey(event.key);
    if (kind !== 'char' && kind !== 'space' && kind !== 'return') return;
    event.preventDefault();
    start();
    return;
  }
  // Every key is a toy here. Swallow whatever the browser would have done with
  // it (scrolling, find, print, reload) so a smash can't wander off the game.
  event.preventDefault();
  if (over) return;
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
  } else if (item.kind === 'emoji') {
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
  if (!started || over) return;
  body.classList.remove('is-quiet');
  if (event.target.closest('.controls')) return;
  print({ kind: 'emoji' });
  chime(noteFor('', lastEmoji));
}

// Bring the controls and the pointer back. Browsers also send a "move" when
// the page shifts under a still pointer, so only count real movement.
function onPointerMove(event) {
  if (event.clientX === pointerAt.x && event.clientY === pointerAt.y) return;
  pointerAt = { x: event.clientX, y: event.clientY };
  body.classList.remove('is-quiet');
}

// Once the game has started, nothing the browser would do by itself is wanted.
function swallow(event) {
  if (started) event.preventDefault();
}

startButton.addEventListener('click', start);
window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', swallow); // a focused button fires on the way up from Space
window.addEventListener('pointerdown', onPointerDown);
window.addEventListener('pointermove', onPointerMove);
window.addEventListener('contextmenu', swallow);
// The trackpad sits right under the keyboard: no pinch-zoom, no swiping back.
window.addEventListener('wheel', swallow, { passive: false });
window.addEventListener('gesturestart', swallow); // Safari's pinch
// Coming back to the tab, or waking the laptop: don't wait for the next tick.
document.addEventListener('visibilitychange', () => {
  if (started && !over && !document.hidden) tick();
});

againButton.style.setProperty('--hold', `${HOLD_MS}ms`);
againButton.addEventListener('pointerdown', hold);
for (const type of ['pointerup', 'pointerleave', 'pointercancel']) {
  againButton.addEventListener(type, letGo);
}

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
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else enterFullscreen();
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
  // An iPhone, for one. Start still starts the game, just in the page.
  fullscreenButton.hidden = true;
  document.getElementById('start-note').hidden = true;
}

// Keep focus off the controls so the next key press can't trigger one.
for (const control of document.querySelectorAll('.control')) {
  control.addEventListener('click', () => control.blur());
}

const limit = readLimit();
for (const choice of limitChoices) {
  choice.checked = Number(choice.value) === limit;
  choice.addEventListener('change', () => {
    try {
      localStorage.setItem(LIMIT_KEY, choice.value);
    } catch {
      // not remembered, still picked for this session
    }
  });
}

setMuted(readMuted());
