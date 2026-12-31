import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import {
  PAIRS, PICTURES, clockLabel, deal, newRound, noteFor, shuffle, turn,
} from '../public/pairs/game.js';

const page = (path) => readFile(new URL(`../public/${path}`, import.meta.url), 'utf8');

// Random numbers that are the same on every run (mulberry32).
function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Where each picture's two cards lie.
function places(cards) {
  const where = new Map();
  cards.forEach((picture, index) => {
    where.set(picture, [...(where.get(picture) ?? []), index]);
  });
  return [...where.values()];
}

// A small table that is easy to read: A at 0 and 2, B at 1 and 3.
const small = () => newRound(['A', 'B', 'A', 'B']);

test('every picture is one code point that is drawn in colour by default', () => {
  for (const picture of PICTURES) {
    assert.match(picture, /^\p{Emoji_Presentation}$/u, `${picture} (${[...picture].length} code points)`);
  }
});

test('there are more pictures than a round needs and none is listed twice', () => {
  assert.ok(PICTURES.length > PAIRS, `only ${PICTURES.length}`);
  assert.equal(new Set(PICTURES).size, PICTURES.length);
});

test('a shuffle keeps every item and leaves the list it was given alone', () => {
  const items = [1, 2, 3, 4, 5, 6, 7, 8];
  const before = [...items];
  const mixed = shuffle(items, seeded(1));
  assert.deepEqual(items, before);
  assert.deepEqual([...mixed].sort((a, b) => a - b), before);
  assert.notDeepEqual(mixed, before);
});

test('a shuffle is fair: every order of three comes up once in six', () => {
  // Three items take two random picks, one of three and one of two. Feed in
  // each of the six combinations and all six orders must appear.
  const orders = new Set();
  for (const first of [0.1, 0.4, 0.7]) {
    for (const second of [0.25, 0.75]) {
      const picks = [first, second];
      orders.add(shuffle(['a', 'b', 'c'], () => picks.shift()).join(''));
    }
  }
  assert.equal(orders.size, 6, [...orders].join(' '));
});

test('a deal is sixteen cards: eight pictures, two of each', () => {
  for (let seed = 1; seed <= 50; seed += 1) {
    const cards = deal(seeded(seed));
    assert.equal(cards.length, 2 * PAIRS);
    assert.equal(cards.length, 16);
    const pairs = places(cards);
    assert.equal(pairs.length, PAIRS);
    for (const pair of pairs) assert.equal(pair.length, 2);
    for (const picture of cards) assert.ok(PICTURES.includes(picture), picture);
  }
});

test('deals differ, in their pictures and in where the pairs lie', () => {
  const deals = Array.from({ length: 20 }, (_, i) => deal(seeded(i + 1)));
  assert.equal(new Set(deals.map((cards) => cards.join(''))).size, deals.length);
  assert.ok(new Set(deals.flat()).size > PAIRS);
  // Not left as two matching halves, the way the pairs are put together.
  const halves = deals.filter((cards) => (
    cards.every((picture, i) => picture === cards[(i + PAIRS) % cards.length])
  ));
  assert.equal(halves.length, 0);
});

test('a round starts with every card face down', () => {
  const round = newRound();
  assert.equal(round.cards.length, 16);
  assert.equal(round.showing, null);
  assert.equal(round.found.size, 0);
});

test('the first card turned shows, and nothing has to hide for it', () => {
  const round = small();
  assert.deepEqual(turn(round, 0), { kind: 'show', hide: null });
  assert.equal(round.showing, 0);
});

test('only one card shows at a time: a card that is not the pair takes its place', () => {
  const round = small();
  turn(round, 0);
  assert.deepEqual(turn(round, 1), { kind: 'show', hide: 0 });
  assert.equal(round.showing, 1);
  assert.equal(round.found.size, 0);
  assert.deepEqual(turn(round, 0), { kind: 'show', hide: 1 });
  assert.equal(round.showing, 0);
});

test('turning the pair of the card that shows puts both away', () => {
  const round = small();
  turn(round, 0);
  assert.deepEqual(turn(round, 2), { kind: 'match', other: 0, won: false });
  assert.deepEqual([...round.found].sort(), [0, 2]);
  assert.equal(round.showing, null);
});

test('a card that shows is not its own pair', () => {
  const round = small();
  turn(round, 0);
  assert.deepEqual(turn(round, 0), { kind: 'same' });
  assert.deepEqual(turn(round, 0), { kind: 'same' });
  assert.equal(round.showing, 0);
  assert.equal(round.found.size, 0);
});

test('a card that has been put away cannot be turned again', () => {
  const round = small();
  turn(round, 0);
  turn(round, 2);
  assert.deepEqual(turn(round, 0), { kind: 'found' });
  assert.deepEqual(turn(round, 2), { kind: 'found' });
  assert.equal(round.showing, null);
  // Nor does it get in the way of the card that shows.
  turn(round, 1);
  assert.deepEqual(turn(round, 0), { kind: 'found' });
  assert.equal(round.showing, 1);
  assert.deepEqual(turn(round, 3), { kind: 'match', other: 1, won: true });
});

test('a pair has to be remembered: its first card may have turned back over', () => {
  const round = small();
  turn(round, 0); // A
  turn(round, 1); // B, and A hides
  assert.deepEqual(turn(round, 3), { kind: 'match', other: 1, won: false });
  turn(round, 2); // the other A
  assert.deepEqual(turn(round, 0), { kind: 'match', other: 2, won: true });
});

test('the round is won with the last pair, and not before', () => {
  for (let seed = 1; seed <= 20; seed += 1) {
    const round = newRound(deal(seeded(seed)));
    const pairs = places(round.cards);
    pairs.forEach(([first, second], i) => {
      assert.deepEqual(turn(round, first), { kind: 'show', hide: null });
      const result = turn(round, second);
      assert.deepEqual(result, { kind: 'match', other: first, won: i === pairs.length - 1 });
    });
    assert.equal(round.found.size, 16);
    for (let index = 0; index < 16; index += 1) {
      assert.deepEqual(turn(round, index), { kind: 'found' });
    }
  }
});

test('turning cards without a plan still ends the round', () => {
  const random = seeded(7);
  const round = newRound(deal(random));
  let turns = 0;
  for (let won = false; !won; turns += 1) {
    assert.ok(turns < 100_000, 'the round never ended');
    const result = turn(round, Math.floor(random() * round.cards.length));
    won = result.kind === 'match' && result.won;
    const up = round.found.size + (round.showing === null ? 0 : 1);
    assert.ok(round.found.size % 2 === 0 && up <= round.cards.length);
  }
  assert.equal(round.found.size, round.cards.length);
});

test('both cards of a pair play the same note, and each pair has its own', () => {
  const pentatonic = new Set([0, 2, 4, 7, 9]); // C D E G A
  for (let seed = 1; seed <= 20; seed += 1) {
    const cards = deal(seeded(seed));
    const notes = places(cards).map(([first, second]) => {
      assert.equal(noteFor(cards, first), noteFor(cards, second));
      return noteFor(cards, first);
    });
    assert.equal(new Set(notes).size, PAIRS);
    for (const note of notes) {
      assert.ok(pentatonic.has(note % 12) && note >= 60 && note <= 76, `${note}`);
    }
  }
});

test('the stopwatch reads minutes and seconds', () => {
  assert.equal(clockLabel(0), '0:00');
  assert.equal(clockLabel(999), '0:00');
  assert.equal(clockLabel(1000), '0:01');
  assert.equal(clockLabel(7_400), '0:07');
  assert.equal(clockLabel(59_999), '0:59');
  assert.equal(clockLabel(60_000), '1:00');
  assert.equal(clockLabel(83_000), '1:23');
  assert.equal(clockLabel(12 * 60_000 + 34_000), '12:34');
  assert.equal(clockLabel(-500), '0:00'); // the computer's clock was set back
});

test('the page has what pairs.js looks for', async () => {
  const html = await page('pairs/index.html');
  const script = await page('pairs/pairs.js');
  const ids = [...script.matchAll(/getElementById\('([^']+)'\)/g)].map((match) => match[1]);
  assert.ok(ids.length >= 5);
  for (const id of ids) assert.ok(html.includes(`id="${id}"`), `no element with id "${id}"`);
  assert.ok(html.includes('id="mark-star"'), 'missing the star for the back of the cards');
});

test('the front page has a card for Pairs', async () => {
  const html = await page('index.html');
  assert.ok(html.includes('href="/pairs/"'));
});
