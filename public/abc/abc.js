// The stage for ABC: shows one big letter with a picture and word, steps
// through in order or at random, and jumps straight to any letter key.

import {
  HUES, advance, current, describeKey, newSession, pickLetter, setMode,
} from './alphabet.js';
import { setupShell } from '../shared/shell.js';
import * as sound from '../shared/sound.js';

const SPARKS = 7;
const MAX_SPARKS = 21; // keep rapid key presses gentle on the eyes
const SVG_NS = 'http://www.w3.org/2000/svg';

const stage = document.getElementById('stage');
const cardButton = document.getElementById('card');
const letterEl = document.getElementById('letter');
const showcaseEl = document.getElementById('showcase');
const pictureEl = document.getElementById('picture');
const wordBeforeEl = document.getElementById('word-before');
const wordLeadEl = document.getElementById('word-lead');
const wordAfterEl = document.getElementById('word-after');
const dotsEl = document.getElementById('dots');
const fx = document.getElementById('fx');
const announceEl = document.getElementById('announce');
const modeButton = document.getElementById('mode');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

/** @type {'seq' | 'random'} */
let mode = 'seq';
let session = null;
let sparkHue = Math.floor(Math.random() * HUES);

const shell = setupShell({
  onStart() {
    session = newSession(mode);
    const card = current(session);
    render(card, { fresh: true });
    sound.note(card.note);
  },
  onFinish() {
    session = null;
    fx.replaceChildren();
    announceEl.textContent = '';
  },
});

// ----------------------------------------------------------------- display

function render(card, { fresh = false, sameLetter = false } = {}) {
  const hueClass = `hue-${card.hue}`;
  const tilt = card.letterIndex % 2 === 0 ? '-4deg' : '4deg';

  letterEl.textContent = card.letter;
  letterEl.className = `letter ${hueClass}`;
  letterEl.style.setProperty('--tilt', tilt);

  renderPicture(card);
  const at = card.highlightIndex;
  wordBeforeEl.textContent = at >= 0 ? card.word.slice(0, at) : '';
  wordLeadEl.textContent = at >= 0 ? card.word.slice(at, at + 1) : '';
  wordLeadEl.className = `word-lead ${hueClass}`;
  wordAfterEl.textContent = at >= 0 ? card.word.slice(at + 1) : card.word;

  renderDots(card.itemIndex, card.itemCount, hueClass);

  const label = `${card.letter}, ${card.word}`;
  cardButton.setAttribute('aria-label', label);
  announceEl.textContent = label;

  if (calm.matches) return;
  if (sameLetter) {
    bounceLetter();
    popShowcase();
    sparkle(pictureEl);
  } else if (fresh) {
    popCard();
  } else {
    popCard();
    sparkle(pictureEl);
  }
}

function renderPicture(card) {
  if (card.icon) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', `#pic-${card.icon}`);
    svg.append(use);
    pictureEl.replaceChildren(svg);
  } else {
    pictureEl.textContent = card.picture;
  }
}

function renderDots(active, count, hueClass) {
  const dots = [];
  for (let i = 0; i < count; i += 1) {
    const dot = document.createElement('span');
    dot.className = i === active ? `dot is-current ${hueClass}` : 'dot';
    dots.push(dot);
  }
  dotsEl.replaceChildren(...dots);
}

function popCard() {
  cardButton.animate(
    [
      { transform: 'scale(0.93)', opacity: 0.7 },
      { transform: 'scale(1.02)', offset: 0.6 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
  );
}

function bounceLetter() {
  const tilt = letterEl.style.getPropertyValue('--tilt') || '0deg';
  letterEl.animate(
    [
      { transform: `rotate(${tilt}) scale(1)` },
      { transform: `rotate(${tilt}) scale(1.12)`, offset: 0.4 },
      { transform: `rotate(${tilt}) scale(1)` },
    ],
    { duration: 260, easing: 'ease-out' },
  );
}

function popShowcase() {
  showcaseEl.animate(
    [
      { transform: 'scale(0.84)', opacity: 0 },
      { transform: 'scale(1.05)', opacity: 1, offset: 0.65 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 260, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
  );
}

function sparkle(target) {
  if (fx.childElementCount >= MAX_SPARKS) return;
  const fxBox = fx.getBoundingClientRect();
  const box = target.getBoundingClientRect();
  if (!box.width || !fxBox.width) return;
  const x = box.left - fxBox.left + box.width / 2;
  const y = box.top - fxBox.top + box.height / 2;
  const reach = Math.max(box.width, box.height) * 0.68;
  const turn = Math.random() * Math.PI * 2;
  for (let i = 0; i < SPARKS; i += 1) {
    const angle = turn + (i / SPARKS) * Math.PI * 2;
    const distance = reach * (0.8 + Math.random() * 0.4);
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    sparkHue = (sparkHue % HUES) + 1;
    const spark = document.createElement('i');
    spark.className = `spark hue-${sparkHue}`;
    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    fx.append(spark);
    spark.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { opacity: 1, offset: 0.6 },
        {
          transform: `translate(calc(${dx}px - 50%), calc(${dy}px - 50%)) scale(0.3)`,
          opacity: 0,
        },
      ],
      { duration: 480, easing: 'cubic-bezier(0.15, 0.7, 0.3, 1)' },
    ).onfinish = () => spark.remove();
  }
}

// ------------------------------------------------------------------ play

function step() {
  if (!shell.active || !session) return;
  const { card } = advance(session);
  render(card);
  sound.note(card.note);
}

function jump(letter) {
  if (!shell.active || !session) return;
  const result = pickLetter(session, letter);
  if (!result) return;
  render(result.card, { sameLetter: result.sameLetter });
  sound.note(result.card.note);
  if (result.sameLetter) {
    sound.note(result.card.note + 12, { delay: 0.08, gain: 0.16 });
  }
}

function drawMode() {
  const random = mode === 'random';
  modeButton.setAttribute('aria-pressed', String(random));
  modeButton.title = random
    ? 'Order: random. Click for A–Z.'
    : 'Order: A–Z. Click for random.';
}

// ----------------------------------------------------------------- input

modeButton.addEventListener('click', () => {
  mode = mode === 'random' ? 'seq' : 'random';
  if (session) setMode(session, mode);
  drawMode();
});

// Advance the moment the screen is touched or clicked, without waiting for
// the finger to lift (small hands often press and smear).
stage.addEventListener('pointerdown', (event) => {
  if (!shell.active || event.button !== 0) return;
  step();
});

window.addEventListener('keydown', (event) => {
  if (shell.over || event.ctrlKey || event.metaKey || event.altKey) return;
  if (!shell.started) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    shell.start();
    return;
  }
  const action = describeKey(event.key);
  if (action.kind === 'ignore') return;
  event.preventDefault();
  if (event.repeat) return;
  if (action.kind === 'letter') jump(action.letter);
  else step();
});

window.addEventListener('keyup', (event) => {
  // Keep a focused card button from firing a click on the way up from Space.
  if (shell.started && (event.key === ' ' || event.key === 'Enter')) {
    event.preventDefault();
  }
});

drawMode();
