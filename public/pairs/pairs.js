// The table for Pairs: it lays the cards out, listens for a click, a tap or a
// key, and shows what game.js says came of it.

import { clockLabel, newRound, noteFor, turn } from './game.js';
import { deadlineFor, leftLabel, limitLabel, readLimit, timeLeft } from '../shared/session.js';
import * as sound from '../shared/sound.js';

const COLUMNS = 4; // the board in pairs.css is four cards across
const HUES = 8; // .hue-1 to .hue-8 in base.css
const SPARKS = 6;
const TICK_MS = 250; // often enough that the stopwatch never skips a second
const FLIP_MS = 320; // how long a card takes to turn over
const WON_MS = 900; // how long the last pair is left to be looked at
const PAUSE_MS = 600; // how long Play again waits before it can be pressed
const HOLD_MS = 2000; // how long a grown-up holds the button to play again
const MUTED_KEY = 'pairs:muted';
const SVG_NS = 'http://www.w3.org/2000/svg';
// How far along the row of cards each arrow key goes.
const STEPS = new Map([
  ['ArrowLeft', -1],
  ['ArrowRight', 1],
  ['ArrowUp', -COLUMNS],
  ['ArrowDown', COLUMNS],
]);

const body = document.body;
const board = document.getElementById('board');
const fx = document.getElementById('fx');
const clock = document.getElementById('clock');
const tookText = document.getElementById('took');
const dealButton = document.getElementById('deal');
const soundButton = document.getElementById('sound');
const fullscreenButton = document.getElementById('fullscreen');
const startButton = document.getElementById('start-button');
const limitText = document.getElementById('limit');
const timeLeftLabel = document.getElementById('time-left');
const againButton = document.getElementById('again');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

let started = false;
let over = false; // the session's time is up
let deadline = 0;
let ticker = 0;
let holding = 0;
let winning = 0;
let round = null;
let cards = []; // the buttons on the table, in the order of round.cards
let turnedAt = 0; // when the round's first card was turned, 0 before that
let wonAt = 0; // when its last pair was found, 0 before that
let offeredAt = 0; // when Play again came up
let hue = Math.floor(Math.random() * HUES);

// ------------------------------------------------------------------- start

// Until this runs the page is an ordinary web page showing a Start button.
// Starting has to come from a real click, tap or key press, because that is
// the only time a browser lets a page go full screen.
function start() {
  if (started) return;
  started = true;
  body.classList.add('is-started');
  enterFullscreen();
  deadline = deadlineFor(readLimit(), Date.now());
  dealRound();
  ticker = window.setInterval(tick, TICK_MS);
  tick();
}

function enterFullscreen() {
  if (!document.fullscreenEnabled || document.fullscreenElement) return;
  document.documentElement
    .requestFullscreen({ navigationUI: 'hide' })
    .catch(() => {}); // the browser said no; play in the window instead
}

// ------------------------------------------------------------------- round

// Sixteen new cards, face down. The old ones are thrown away rather than
// turned back over, so nobody gets a look at the new pictures on the way.
function dealRound() {
  window.clearTimeout(winning);
  round = newRound();
  turnedAt = 0;
  wonAt = 0;
  body.classList.remove('is-won');
  cards = round.cards.map(makeCard);
  board.replaceChildren(...cards);
  fx.replaceChildren();
  cards.forEach((card, index) => draw(index));
  clock.textContent = clockLabel(0);
}

function makeCard(picture, place) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card';
  card.style.setProperty('--place', String(place));

  const back = document.createElement('span');
  back.className = 'card-back';
  back.append(star());

  const front = document.createElement('span');
  front.className = 'card-front';
  const face = document.createElement('span');
  face.className = 'picture';
  face.textContent = picture;
  front.append(face);

  card.append(back, front);
  return card;
}

function star() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', '#mark-star');
  svg.append(use);
  return svg;
}

// Make one card look, and read aloud, the way the round says it is.
function draw(index) {
  const card = cards[index];
  const found = round.found.has(index);
  const up = found || round.showing === index;
  card.classList.toggle('is-up', up);
  card.classList.toggle('is-found', found);
  // Not `disabled`: a found card can still be passed over with the arrow keys.
  card.setAttribute('aria-disabled', String(found));
  const side = up ? round.cards[index] : 'face down';
  card.setAttribute('aria-label', `Card ${index + 1}, ${side}${found ? ', found' : ''}`);
}

function play(card) {
  const index = cards.indexOf(card);
  if (!started || over || index < 0) return;
  const result = turn(round, index);
  if (result.kind === 'found') return; // put away already

  const pitch = noteFor(round.cards, index);
  if (result.kind === 'same') {
    // It is showing already. A little shake says the tap was felt.
    wobble(card);
    sound.note(pitch, { gain: 0.12 });
    return;
  }

  if (!turnedAt) turnedAt = Date.now(); // the stopwatch starts with the first card
  draw(index);
  sound.note(pitch);
  if (result.kind === 'show') {
    if (result.hide !== null) draw(result.hide);
    return;
  }

  // A pair. Both stay up; once the second has turned they hop and throw sparks.
  draw(result.other);
  sound.note(pitch + 12, { delay: 0.14, gain: 0.2 });
  for (const half of [card, cards[result.other]]) {
    hop(half);
    sparkle(half);
  }
  if (result.won) win();
}

// Every pair is found: stop the stopwatch, give the last pair a moment, then
// say so and offer another round.
function win() {
  wonAt = Date.now();
  const took = clockLabel(wonAt - turnedAt);
  clock.textContent = took;
  winning = window.setTimeout(() => {
    body.classList.add('is-won');
    offeredAt = Date.now();
    tookText.textContent = took;
    // A keyboard player is still on the last card: bring them to the way on.
    if (cards.includes(document.activeElement)) dealButton.focus();
    [72, 76, 79, 84].forEach((note, i) => {
      sound.note(note, { delay: i * 0.11, length: 0.7, gain: 0.2 });
    });
  }, WON_MS);
}

function wobble(card) {
  if (calm.matches) return;
  card.animate(
    [
      { transform: 'none' },
      { transform: 'rotate(-4deg)' },
      { transform: 'rotate(3deg)' },
      { transform: 'none' },
    ],
    { duration: 260, easing: 'ease-in-out' },
  );
}

function hop(card) {
  if (calm.matches) return;
  card.animate(
    [
      { transform: 'none' },
      { transform: 'scale(1.1) rotate(-3deg)', offset: 0.4 },
      { transform: 'none' },
    ],
    { duration: 380, delay: FLIP_MS, easing: 'ease-out' },
  );
}

// Sparks fly from the middle of the card, in a layer above the table so that
// the cards beside it don't hide them.
function sparkle(card) {
  if (calm.matches) return;
  const x = card.offsetLeft + card.offsetWidth / 2;
  const y = card.offsetTop + card.offsetHeight / 2;
  const reach = card.offsetWidth * 0.8;
  const turnBy = Math.random() * Math.PI * 2;
  for (let i = 0; i < SPARKS; i += 1) {
    const angle = turnBy + (i / SPARKS) * Math.PI * 2;
    const distance = reach * (0.8 + Math.random() * 0.4);
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    hue = (hue % HUES) + 1;
    const spark = document.createElement('i');
    spark.className = `spark hue-${hue}`;
    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    fx.append(spark);
    spark.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { opacity: 1, offset: 0.6 },
        {
          transform: `translate(calc(${dx}px - 50%), calc(${dy}px - 50%)) scale(0.3)`,
          opacity: 0,
        },
      ],
      { duration: 520, delay: FLIP_MS, easing: 'cubic-bezier(0.15, 0.7, 0.3, 1)' },
    ).onfinish = () => spark.remove();
  }
}

// ----------------------------------------------------------------- session

// A session lasts 1 minute, unless the settings page says otherwise, however
// many rounds fit in it. Both clocks go by the clock on the wall, because
// timers slow down in a background tab and stop while a laptop sleeps.
function tick() {
  const now = Date.now();
  const left = timeLeft(deadline, now);
  if (left <= 0) {
    finish();
    return;
  }
  write(timeLeftLabel, leftLabel(left));
  if (turnedAt && !wonAt) write(clock, clockLabel(now - turnedAt));
}

// Most ticks change nothing; leave the page alone on those.
function write(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

// Time is up: put the cards away and say so. From here taps and keys do
// nothing, and full screen stays on.
function finish() {
  window.clearInterval(ticker);
  window.clearTimeout(winning);
  over = true;
  cards = [];
  board.replaceChildren();
  fx.replaceChildren();
  timeLeftLabel.textContent = '';
  body.classList.remove('is-won');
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
  body.classList.remove('is-started', 'is-over');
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

// Tell the grown-up on the start screen how long the game will play.
function showLimit() {
  limitText.textContent = limitLabel(readLimit());
}

// ------------------------------------------------------------------- input

// A card turns the moment it is pressed, without waiting for the finger to
// lift: small hands press, hold and smear, and a browser doesn't count that as
// a click.
function onPointerDown(event) {
  if (event.button !== 0) return;
  const card = event.target.closest('.card');
  if (card) play(card);
}

// Enter or Space on a card arrives as a click with no pointer behind it. A
// pointer's own click is ignored: its press has already turned the card.
function onClick(event) {
  if (event.detail !== 0) return;
  const card = event.target.closest('.card');
  if (card) play(card);
}

function onKeyDown(event) {
  if (over || event.ctrlKey || event.metaKey || event.altKey) return;
  const press = event.key === 'Enter' || event.key === ' ';
  if (!started) {
    // On the start screen Enter or Space starts the game, like the button.
    if (!press) return;
    event.preventDefault();
    start();
    return;
  }
  if (press) {
    // A key held down is one press: it must not run on into the next card, or
    // into Play again.
    if (event.repeat) event.preventDefault();
    return;
  }
  const step = STEPS.get(event.key);
  if (step === undefined) return;
  event.preventDefault();
  if (body.classList.contains('is-won')) dealButton.focus();
  else walk(step);
}

// The arrow keys walk from card to card and stop at the edge of the table.
function walk(step) {
  const from = cards.indexOf(document.activeElement);
  if (from < 0) {
    cards[0].focus(); // nowhere yet: begin at the first card
    return;
  }
  const to = from + step;
  if (to < 0 || to >= cards.length) return;
  const sameRow = Math.floor(to / COLUMNS) === Math.floor(from / COLUMNS);
  if (Math.abs(step) === 1 && !sameRow) return;
  cards[to].focus();
}

// Once the game has started, nothing the browser would do by itself is wanted.
function swallow(event) {
  if (started) event.preventDefault();
}

startButton.addEventListener('click', start);
dealButton.addEventListener('click', () => {
  // Play again comes up where cards were being tapped a moment ago. A tap
  // that was on its way to a card must not deal a new round and wipe the time
  // before anyone has read it.
  if (Date.now() - offeredAt >= PAUSE_MS) dealRound();
});
board.addEventListener('pointerdown', onPointerDown);
board.addEventListener('click', onClick);
window.addEventListener('keydown', onKeyDown);
window.addEventListener('contextmenu', swallow); // a long press on a card
// A trackpad is easy to brush: no pinch-zoom, no swiping back.
window.addEventListener('wheel', swallow, { passive: false });
window.addEventListener('gesturestart', swallow); // Safari's pinch
// Coming back to the tab, or waking the laptop: don't wait for the next tick.
document.addEventListener('visibilitychange', () => {
  if (started && !over && !document.hidden) tick();
});
// The Back button can bring this page back as it was, from before a visit to
// the settings page.
window.addEventListener('pageshow', showLimit);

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

if (document.fullscreenEnabled) {
  fullscreenButton.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else enterFullscreen();
  });
  document.addEventListener('fullscreenchange', () => {
    fullscreenButton.setAttribute('aria-pressed', String(Boolean(document.fullscreenElement)));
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

document.documentElement.style.setProperty('--flip', `${FLIP_MS}ms`);
showLimit();
setMuted(readMuted());
