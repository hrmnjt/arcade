// What each key prints and which note it plays.
// Pure functions with no DOM, so `node --test` can check them.

// Printed for keys that have no character of their own (Shift, Tab, arrows).
// Friendly things a small child can name. Each one is a single code point that
// is drawn in colour by default, so none can come out as a plain black symbol.
export const EMOJI = [
  // animals
  '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮',
  '🐷', '🐸', '🐵', '🐔', '🐧', '🐤', '🦆', '🦉', '🐴', '🦄', '🐝', '🦋',
  '🐌', '🐞', '🐢', '🐙', '🐠', '🐬', '🐳', '🐘', '🦒', '🦖',
  // food
  '🍎', '🍌', '🍓', '🍉', '🍇', '🍊', '🍒', '🥕', '🍪', '🍦', '🍩', '🎂',
  // things that go
  '🚗', '🚌', '🚒', '🚜', '🚂', '🚀', '🚁', '⛵', '🚲',
  // outdoors
  '🌈', '🌞', '🌙', '⭐', '🌸', '🌻', '🌳', '🍄',
  // play
  '🎈', '🎁', '🎉', '🎨', '⚽', '🎸', '🥁', '🎺', '🧸', '👑', '💖',
];

// KeyboardEvent.key is the typed character for printable keys and a plain
// ASCII word ("Shift", "F5", "AudioVolumeUp") for everything else.
const NAMED_KEY = /^[A-Za-z][A-Za-z0-9]+$/;

/**
 * Decide what a key press puts on the page.
 * @param {string} key KeyboardEvent.key
 * @returns {{kind: 'char', text: string} |
 *   {kind: 'space' | 'return' | 'erase' | 'emoji'}}
 */
export function describeKey(key) {
  if (key === 'Backspace' || key === 'Delete') return { kind: 'erase' };
  if (key === 'Enter') return { kind: 'return' };
  if (key === ' ') return { kind: 'space' };
  if (!key || NAMED_KEY.test(key)) return { kind: 'emoji' };
  return { kind: 'char', text: capital(key) };
}

// Print capitals so the screen matches the letter printed on the keycap.
function capital(text) {
  const upper = text.toUpperCase();
  // A few letters grow when capitalised ("ß" becomes "SS") and would spill
  // out of their cell; leave those as typed.
  return [...upper].length === [...text].length ? upper : text;
}

// C major pentatonic, C4 to E6, as MIDI note numbers. Any mash of these notes
// sounds pleasant together, which matters when ten keys land at once.
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88];

// Physical key positions (KeyboardEvent.code), bottom row first. Notes climb
// left to right and each row starts a little higher than the one below it.
const ROWS = [
  ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'],
  ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'],
  ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'],
  ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'],
];
const ROW_OFFSET = 2;

const STEPS = new Map(
  ROWS.flatMap((row, r) => row.map((code, c) => [code, c + r * ROW_OFFSET])),
);

/**
 * The note a key plays. The same key always plays the same note.
 * @param {string} code KeyboardEvent.code
 * @param {string} [key] KeyboardEvent.key, used when `code` is empty
 * @returns {number} MIDI note number
 */
export function noteFor(code, key = '') {
  const step = STEPS.get(code) ?? hash(code || key);
  return SCALE[step % SCALE.length];
}

function hash(text) {
  let sum = 0;
  for (const char of text) sum = (sum * 31 + char.codePointAt(0)) % 9973;
  return sum;
}
