// The alphabet, its pictures and words, and the rules for stepping through
// them in order or at random. Pure functions with no DOM, so `node --test`
// can check them.

/** @typedef {'seq' | 'random'} Mode */

export const MODES = /** @type {const} */ (['seq', 'random']);
export const HUES = 8; // .hue-1 to .hue-8 in shared/base.css

// Each letter has three concrete things a small child can name. Every picture
// is either a single code point emoji drawn in colour by default, or an inline
// SVG symbol (`icon`) in index.html, and none is used twice.
export const ALPHABET = [
  {
    letter: 'A',
    items: [
      { picture: '🍎', word: 'Apple' },
      { picture: '🐜', word: 'Ant' },
      { picture: '🥑', word: 'Avocado' },
    ],
  },
  {
    letter: 'B',
    items: [
      { picture: '🍌', word: 'Banana' },
      { picture: '🐻', word: 'Bear' },
      { picture: '🎈', word: 'Balloon' },
    ],
  },
  {
    letter: 'C',
    items: [
      { picture: '🐱', word: 'Cat' },
      { picture: '🚗', word: 'Car' },
      { picture: '🎂', word: 'Cake' },
    ],
  },
  {
    letter: 'D',
    items: [
      { picture: '🐶', word: 'Dog' },
      { picture: '🦆', word: 'Duck' },
      { picture: '🥁', word: 'Drum' },
    ],
  },
  {
    letter: 'E',
    items: [
      { picture: '🐘', word: 'Elephant' },
      { picture: '🥚', word: 'Egg' },
      { picture: '🦅', word: 'Eagle' },
    ],
  },
  {
    letter: 'F',
    items: [
      { picture: '🐸', word: 'Frog' },
      { picture: '🐠', word: 'Fish' },
      { picture: '🌸', word: 'Flower' },
    ],
  },
  {
    letter: 'G',
    items: [
      { picture: '🦒', word: 'Giraffe' },
      { picture: '🍇', word: 'Grapes' },
      { picture: '🎸', word: 'Guitar' },
    ],
  },
  {
    letter: 'H',
    items: [
      { picture: '🐴', word: 'Horse' },
      { picture: '🏠', word: 'House' },
      { picture: '🎩', word: 'Hat' },
    ],
  },
  {
    letter: 'I',
    items: [
      { picture: '🍦', word: 'Ice cream' },
      { picture: '🧊', word: 'Ice' },
      { picture: '🦎', word: 'Iguana' },
    ],
  },
  {
    letter: 'J',
    items: [
      { picture: '🧃', word: 'Juice' },
      { picture: '🫙', word: 'Jar' },
      { picture: '🧥', word: 'Jacket' },
    ],
  },
  {
    letter: 'K',
    items: [
      { picture: '🪁', word: 'Kite' },
      { picture: '🐨', word: 'Koala' },
      { picture: '🔑', word: 'Key' },
    ],
  },
  {
    letter: 'L',
    items: [
      { picture: '🦁', word: 'Lion' },
      { picture: '🍋', word: 'Lemon' },
      { picture: '🐞', word: 'Ladybug' },
    ],
  },
  {
    letter: 'M',
    items: [
      { picture: '🐵', word: 'Monkey' },
      { picture: '🌙', word: 'Moon' },
      { picture: '🍄', word: 'Mushroom' },
    ],
  },
  {
    letter: 'N',
    items: [
      { picture: '🍜', word: 'Noodles' },
      { picture: '🥜', word: 'Nut' },
      { picture: '🐽', word: 'Nose' },
    ],
  },
  {
    letter: 'O',
    items: [
      { picture: '🐙', word: 'Octopus' },
      { picture: '🦉', word: 'Owl' },
      { picture: '🍊', word: 'Orange' },
    ],
  },
  {
    letter: 'P',
    items: [
      { picture: '🐧', word: 'Penguin' },
      { picture: '🍕', word: 'Pizza' },
      { picture: '🐷', word: 'Pig' },
    ],
  },
  {
    letter: 'Q',
    items: [
      { picture: '👸', word: 'Queen' },
      { picture: '🤫', word: 'Quiet' },
      { icon: 'quilt', word: 'Quilt' },
    ],
  },
  {
    letter: 'R',
    items: [
      { picture: '🌈', word: 'Rainbow' },
      { picture: '🚀', word: 'Rocket' },
      { picture: '🐰', word: 'Rabbit' },
    ],
  },
  {
    letter: 'S',
    items: [
      { picture: '⭐', word: 'Star' },
      { picture: '🌞', word: 'Sun' },
      { picture: '🍓', word: 'Strawberry' },
    ],
  },
  {
    letter: 'T',
    items: [
      { picture: '🐯', word: 'Tiger' },
      { picture: '🐢', word: 'Turtle' },
      { picture: '🚂', word: 'Train' },
    ],
  },
  {
    letter: 'U',
    items: [
      { picture: '☔', word: 'Umbrella' },
      { picture: '🦄', word: 'Unicorn' },
      { picture: '🛸', word: 'UFO' },
    ],
  },
  {
    letter: 'V',
    items: [
      { picture: '🎻', word: 'Violin' },
      { picture: '🌋', word: 'Volcano' },
      { picture: '🚐', word: 'Van' },
    ],
  },
  {
    letter: 'W',
    items: [
      { picture: '🐳', word: 'Whale' },
      { picture: '🍉', word: 'Watermelon' },
      { picture: '⌚', word: 'Watch' },
    ],
  },
  {
    letter: 'X',
    items: [
      { icon: 'xylophone', word: 'Xylophone' },
      { picture: '🎄', word: 'Xmas tree' },
      { picture: '🦊', word: 'Fox' },
    ],
  },
  {
    letter: 'Y',
    items: [
      { picture: '🪀', word: 'Yo-yo' },
      { picture: '🧶', word: 'Yarn' },
      { picture: '⛵', word: 'Yacht' },
    ],
  },
  {
    letter: 'Z',
    items: [
      { picture: '🦓', word: 'Zebra' },
      { icon: 'zipper', word: 'Zipper' },
      { picture: '💤', word: 'Zzz' },
    ],
  },
];

// C major pentatonic, C4 to C6: every letter gets a gentle, pleasant note.
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];

// Keys that should not advance the card on their own: Escape leaves full screen,
// and bare modifiers are often held on the way to typing a capital letter.
const IGNORED_KEYS = new Set([
  'Escape', 'Shift', 'Control', 'Alt', 'Meta', 'AltGraph',
  'CapsLock', 'NumLock', 'ScrollLock', 'Fn', 'FnLock',
  'Super', 'Hyper', 'Dead', 'Process', 'Unidentified',
]);

const ASCII_LETTER = /^[A-Za-z]$/;

/**
 * A shuffled copy of a list (Fisher-Yates).
 * @template T
 * @param {readonly T[]} items left as they are
 * @param {() => number} [random]
 * @returns {T[]}
 */
export function shuffle(items, random = Math.random) {
  const mixed = [...items];
  for (let i = mixed.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  return mixed;
}

/**
 * Decide what a key press does during play.
 * Letters A–Z jump straight to that letter; other keys move on to the next one.
 * @param {string} key KeyboardEvent.key
 * @returns {{kind: 'letter', letter: string} | {kind: 'next'} | {kind: 'ignore'}}
 */
export function describeKey(key) {
  if (!key || IGNORED_KEYS.has(key)) return { kind: 'ignore' };
  if (ASCII_LETTER.test(key)) return { kind: 'letter', letter: key.toUpperCase() };
  return { kind: 'next' };
}

/**
 * Colour index (1..8) for a letter's position in the alphabet.
 * @param {number} letterIndex 0..25
 * @returns {number}
 */
export function hueFor(letterIndex) {
  return (letterIndex % HUES) + 1;
}

/**
 * MIDI note number for a letter's position in the alphabet.
 * @param {number} letterIndex 0..25
 * @returns {number}
 */
export function noteFor(letterIndex) {
  return SCALE[letterIndex % SCALE.length];
}

/**
 * Start a new session, showing either A (in sequential mode) or a random letter.
 * @param {Mode} [mode]
 * @param {() => number} [random]
 */
export function newSession(mode = 'seq', random = Math.random) {
  const state = {
    mode: mode === 'random' ? 'random' : 'seq',
    letterIndex: -1,
    itemIndex: 0,
    bag: /** @type {number[]} */ ([]),
    seen: ALPHABET.map(() => -1),
  };
  const first = state.mode === 'random' ? drawRandom(state, random) : 0;
  select(state, first);
  return state;
}

/**
 * Switch between sequential ('seq') and random ('random') mode without
 * disturbing the letter currently on screen.
 * @param {ReturnType<typeof newSession>} state changed in place
 * @param {Mode} mode
 * @returns {Mode}
 */
export function setMode(state, mode) {
  state.mode = mode === 'random' ? 'random' : 'seq';
  return state.mode;
}

/**
 * What the card is showing right now.
 * @param {ReturnType<typeof newSession>} state
 */
export function current(state) {
  const entry = ALPHABET[state.letterIndex];
  const item = entry.items[state.itemIndex];
  return {
    letter: entry.letter,
    letterIndex: state.letterIndex,
    picture: item.picture ?? null,
    icon: item.icon ?? null,
    word: item.word,
    highlightIndex: item.word.toUpperCase().indexOf(entry.letter),
    itemIndex: state.itemIndex,
    itemCount: entry.items.length,
    hue: hueFor(state.letterIndex),
    note: noteFor(state.letterIndex),
  };
}

/**
 * Move to the next letter: alphabetical order in 'seq' mode, or the next
 * unseen letter from a shuffled bag in 'random' mode (never the same letter
 * twice in a row).
 * @param {ReturnType<typeof newSession>} state changed in place
 * @param {() => number} [random]
 */
export function advance(state, random = Math.random) {
  const nextIndex = state.mode === 'random'
    ? drawRandom(state, random)
    : (state.letterIndex + 1) % ALPHABET.length;
  select(state, nextIndex);
  return { card: current(state), sameLetter: false };
}

/**
 * Jump to a specific letter (A–Z) and show a fresh picture and word for it.
 * @param {ReturnType<typeof newSession>} state changed in place
 * @param {string} letter
 */
export function pickLetter(state, letter) {
  const upper = typeof letter === 'string' ? letter.toUpperCase() : '';
  const index = ASCII_LETTER.test(upper) ? upper.charCodeAt(0) - 65 : -1;
  if (index < 0 || index >= ALPHABET.length) return null;
  const sameLetter = index === state.letterIndex;
  const inBag = state.bag.indexOf(index);
  if (inBag >= 0) state.bag.splice(inBag, 1);
  select(state, index);
  return { card: current(state), sameLetter };
}

function select(state, index) {
  const items = ALPHABET[index].items;
  const itemIndex = (state.seen[index] + 1) % items.length;
  state.seen[index] = itemIndex;
  state.letterIndex = index;
  state.itemIndex = itemIndex;
}

// Draw from a shuffled bag of all 26 letters so every letter turns up before
// any repeats, and never repeat the letter already on screen.
function drawRandom(state, random) {
  if (state.bag.length === 0 || (state.bag.length === 1 && state.bag[0] === state.letterIndex)) {
    state.bag = shuffle(ALPHABET.map((_, i) => i), random);
  }
  const last = state.bag.length - 1;
  if (state.bag[last] === state.letterIndex) {
    [state.bag[0], state.bag[last]] = [state.bag[last], state.bag[0]];
  }
  return /** @type {number} */ (state.bag.pop());
}
