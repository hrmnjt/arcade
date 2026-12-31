// The shell shared by every game: Start screen, full screen, session timer,
// "All done!" screen with hold-to-play-again, and grown-up corner controls.

import { deadlineFor, leftLabel, limitLabel, readLimit, timeLeft } from './session.js';
import * as sound from './sound.js';

const TICK_MS = 250; // often enough that a countdown or stopwatch never skips a second
const HOLD_MS = 2000; // how long a grown-up holds the button to play again
const MUTED_KEY = 'arcade:muted';

/**
 * Wire up the shared game shell on the current page.
 * @param {{
 *   keyboardLock?: boolean,
 *   onStart?: () => void,
 *   onTick?: (now: number) => void,
 *   onFinish?: () => void,
 *   onReset?: () => void,
 * }} [options]
 */
export function setupShell({
  keyboardLock = false,
  onStart = () => {},
  onTick = () => {},
  onFinish = () => {},
  onReset = () => {},
} = {}) {
  const body = document.body;
  const startButton = document.getElementById('start-button');
  const limitText = document.getElementById('limit');
  const startNote = document.getElementById('start-note');
  const timeLeftLabel = document.getElementById('time-left');
  const againButton = document.getElementById('again');
  const soundButton = document.getElementById('sound');
  const fullscreenButton = document.getElementById('fullscreen');

  let started = false;
  let over = false; // the session's time is up
  let deadline = 0;
  let ticker = 0;
  let holding = 0;

  // Until this runs the page is an ordinary web page showing a Start button.
  // Starting has to come from a real click, tap or key press, because that is
  // the only time a browser lets a page go full screen.
  function start() {
    if (started) return;
    started = true;
    body.classList.add('is-started');
    enterFullscreen();
    deadline = deadlineFor(readLimit(), Date.now());
    onStart();
    ticker = window.setInterval(tick, TICK_MS);
    tick();
  }

  function enterFullscreen() {
    if (!document.fullscreenEnabled || document.fullscreenElement) return;
    document.documentElement
      .requestFullscreen({ navigationUI: 'hide' })
      .catch(() => {}); // the browser said no; play in the window instead
  }

  // A session lasts 1 minute, unless the settings page says otherwise. It ends
  // by the clock on the wall, because timers slow down in a background tab and
  // stop altogether while a laptop sleeps.
  function tick() {
    const now = Date.now();
    const left = timeLeft(deadline, now);
    if (left <= 0) {
      finish();
      return;
    }
    const text = leftLabel(left);
    if (timeLeftLabel.textContent !== text) timeLeftLabel.textContent = text;
    onTick(now);
  }

  // Time is up: put everything away and say so. From here taps and keys do
  // nothing, and full screen stays on.
  function finish() {
    window.clearInterval(ticker);
    over = true;
    onFinish();
    timeLeftLabel.textContent = '';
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
    onReset();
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

  // Once the game has started, nothing the browser would do by itself is wanted.
  function swallow(event) {
    if (started) event.preventDefault();
  }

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

  startButton.addEventListener('click', start);
  window.addEventListener('contextmenu', swallow);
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
      const on = Boolean(document.fullscreenElement);
      fullscreenButton.setAttribute('aria-pressed', String(on));
      // Chromium only: while full screen, hand Escape and friends to the game
      // too. Leaving then takes a long press of Escape, which suits small hands.
      if (!keyboardLock) return;
      if (on) navigator.keyboard?.lock?.().catch(() => {});
      else navigator.keyboard?.unlock?.();
    });
  } else {
    // An iPhone, for one. Start still starts the game, just in the page.
    fullscreenButton.hidden = true;
    startNote.hidden = true;
  }

  // Keep focus off the controls so the next key press can't trigger one.
  for (const control of document.querySelectorAll('.control')) {
    control.addEventListener('click', () => control.blur());
  }

  showLimit();
  setMuted(readMuted());

  return {
    start,
    get started() { return started; },
    get over() { return over; },
    get active() { return started && !over; },
  };
}
