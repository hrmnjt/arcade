// The rules of Pairs: what is on the cards, how they are dealt, and what
// turning one over does. Pure functions with no DOM, so `node --test` can
// check them.

// What the cards show. Things a small child can name, picked to look nothing
// like each other, so two cards are either plainly the same or plainly not.
// Each one is a single code point that is drawn in colour by default.
export const PICTURES = [
  '🐶', '🐸', '🐧', '🦋', '🐙', '🐠', '🐘', '🦒', '🐷', '🐝',
  '🍌', '🍉', '🥕', '🍦',
  '🚗', '🚀', '⛵',
  '🌈', '⭐', '🌳', '🍄',
  '🎈', '⚽', '🎁',
];

/** How many pairs are in a round: sixteen cards, four rows of four. */
export const PAIRS = 8;

/**
 * A shuffled copy of a list (Fisher-Yates, so every order is as likely as any
 * other).
 * @template T
 * @param {readonly T[]} items left as they are
 * @param {() => number} [random] Math.random, or a stand-in for a test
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
 * Deal a round: PAIRS pictures, two cards of each, in a random order.
 * @param {() => number} [random]
 * @returns {string[]} the picture on each card, by its place on the table
 */
export function deal(random = Math.random) {
  const pictures = shuffle(PICTURES, random).slice(0, PAIRS);
  return shuffle([...pictures, ...pictures], random);
}

/**
 * A round about to be played: every card face down.
 * @param {string[]} [cards] the picture on each card
 * @returns {{cards: string[], showing: number | null, found: Set<number>}}
 *   `showing` is the one card that is face up and still looking for its pair;
 *   `found` holds the places of the cards whose pairs have been found
 */
export function newRound(cards = deal()) {
  return { cards, showing: null, found: new Set() };
}

/**
 * Turn the card at `index` over and say what came of it. Only one card shows
 * at a time: the next card turned either is its pair, or takes its place.
 * @param {ReturnType<typeof newRound>} round changed in place
 * @param {number} index a place on the table
 * @returns {{kind: 'found'} | {kind: 'same'} |
 *   {kind: 'show', hide: number | null} |
 *   {kind: 'match', other: number, won: boolean}}
 *   'found': the card is already put away, nothing happens.
 *   'same': the card is the one already showing, nothing changes.
 *   'show': the card now shows, and the card at `hide` turns back over.
 *   'match': the card and the one at `other` are a pair and are put away;
 *   `won` says whether that was the last pair.
 */
export function turn(round, index) {
  const { cards, found, showing } = round;
  if (found.has(index)) return { kind: 'found' };
  if (showing === index) return { kind: 'same' };
  if (showing !== null && cards[showing] === cards[index]) {
    found.add(showing).add(index);
    round.showing = null;
    return { kind: 'match', other: showing, won: found.size === cards.length };
  }
  round.showing = index;
  return { kind: 'show', hide: showing };
}

// C major pentatonic from middle C, as MIDI note numbers: one note for each
// pair, and any two of them sound pleasant together.
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76];

/**
 * The note a card plays when it turns over. Both cards of a pair play the
 * same note and no other pair shares it, so a pair can be heard as well as
 * seen.
 * @param {string[]} cards the round's cards
 * @param {number} index a place on the table
 * @returns {number} MIDI note number
 */
export function noteFor(cards, index) {
  const pictures = [...new Set(cards)];
  return SCALE[pictures.indexOf(cards[index]) % SCALE.length];
}

/**
 * What the stopwatch reads: minutes and seconds, such as "0:07" or "12:34".
 * @param {number} ms time since the first card was turned
 * @returns {string}
 */
export function clockLabel(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
