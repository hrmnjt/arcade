import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import {
  ALPHABET, HUES, advance, current, describeKey, hueFor, newSession, noteFor,
  pickLetter, setMode, shuffle,
} from '../public/abc/alphabet.js';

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

test('the alphabet has all 26 letters in order, each with three unique pictures and words', async () => {
  assert.equal(ALPHABET.length, 26);
  const letters = ALPHABET.map((entry) => entry.letter).join('');
  assert.equal(letters, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');

  const html = await page('abc/index.html');
  const seenPictures = new Set();
  const seenIcons = new Set();
  for (const entry of ALPHABET) {
    assert.equal(entry.items.length, 3, `${entry.letter} has ${entry.items.length} items`);
    for (const { picture, icon, word } of entry.items) {
      assert.ok(Boolean(picture) !== Boolean(icon), `${entry.letter} (${word}): set picture or icon`);
      if (picture) {
        assert.match(picture, /^\p{Emoji_Presentation}$/u, `${entry.letter}: ${picture}`);
        assert.ok(!seenPictures.has(picture), `duplicate picture ${picture}`);
        seenPictures.add(picture);
      } else {
        assert.ok(!seenIcons.has(icon), `duplicate icon ${icon}`);
        assert.ok(html.includes(`id="pic-${icon}"`), `missing SVG symbol pic-${icon}`);
        seenIcons.add(icon);
      }
      assert.ok(
        word.toUpperCase().includes(entry.letter),
        `${word} does not contain ${entry.letter}`,
      );
      if (entry.letter !== 'X') {
        assert.equal(word[0].toUpperCase(), entry.letter, `${word} does not start with ${entry.letter}`);
      }
    }
  }
});

test('a shuffle keeps every item and leaves the input list alone', () => {
  const items = [0, 1, 2, 3, 4, 5, 6, 7];
  const before = [...items];
  const mixed = shuffle(items, seeded(3));
  assert.deepEqual(items, before);
  assert.deepEqual([...mixed].sort((a, b) => a - b), before);
  assert.notDeepEqual(mixed, before);
});

test('letter keys jump to that letter, modifiers and Escape are ignored, and other keys advance', () => {
  for (const ch of 'abcdefghijklmnopqrstuvwxyz') {
    assert.deepEqual(describeKey(ch), { kind: 'letter', letter: ch.toUpperCase() });
    assert.deepEqual(describeKey(ch.toUpperCase()), { kind: 'letter', letter: ch.toUpperCase() });
  }
  for (const key of ['Escape', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Dead', '']) {
    assert.deepEqual(describeKey(key), { kind: 'ignore' }, key);
  }
  for (const key of [' ', 'Enter', 'ArrowRight', 'ArrowLeft', 'Tab', 'Backspace', '0', '9', '!', '?']) {
    assert.deepEqual(describeKey(key), { kind: 'next' }, key);
  }
});

test('sequential mode starts at A, walks A to Z, wraps around, and cycles pictures', () => {
  const state = newSession('seq');
  const firstA = current(state);
  assert.equal(firstA.letter, 'A');
  assert.equal(firstA.itemIndex, 0);

  const visited = [firstA.letter];
  for (let i = 1; i < 26; i += 1) {
    const { card, sameLetter } = advance(state);
    assert.equal(sameLetter, false);
    visited.push(card.letter);
  }
  assert.equal(visited.join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');

  // Wrapping back to A shows the second picture for A.
  const { card: secondA } = advance(state);
  assert.equal(secondA.letter, 'A');
  assert.equal(secondA.itemIndex, 1);
  assert.notEqual(secondA.word, firstA.word);
});

test('random mode shows every letter before repeating and never repeats twice in a row', () => {
  for (let seed = 1; seed <= 15; seed += 1) {
    const rand = seeded(seed);
    const state = newSession('random', rand);
    const firstRound = [current(state).letter];
    for (let i = 1; i < 26; i += 1) {
      const prev = current(state).letter;
      const { card, sameLetter } = advance(state, rand);
      assert.equal(sameLetter, false);
      assert.notEqual(card.letter, prev);
      firstRound.push(card.letter);
    }
    assert.equal(new Set(firstRound).size, 26);

    // Crossing into a fresh bag still never repeats the last letter.
    for (let i = 0; i < 30; i += 1) {
      const prev = current(state).letter;
      const { card } = advance(state, rand);
      assert.notEqual(card.letter, prev);
    }
  }

  // Even a constant RNG never stalls or repeats twice in a row.
  const stuck = () => 0;
  const state = newSession('random', stuck);
  for (let i = 0; i < 60; i += 1) {
    const prev = current(state).letter;
    const { card } = advance(state, stuck);
    assert.notEqual(card.letter, prev);
  }
});

test('mode can be switched mid-game without disturbing the current card', () => {
  const rand = seeded(42);
  const state = newSession('seq', rand);
  advance(state, rand); // B
  const before = current(state);
  assert.equal(before.letter, 'B');

  // Switching to random keeps B on screen, then the next advance is random and not B.
  assert.equal(setMode(state, 'random'), 'random');
  assert.deepEqual(current(state), before);
  const { card: jumped } = advance(state, rand);
  assert.notEqual(jumped.letter, 'B');

  // Switching back to seq keeps the current letter, then continues alphabetically from it.
  assert.equal(setMode(state, 'seq'), 'seq');
  assert.equal(current(state).letter, jumped.letter);
  const expectedIndex = (jumped.letterIndex + 1) % 26;
  const { card: nextSeq } = advance(state, rand);
  assert.equal(nextSeq.letterIndex, expectedIndex);
});

test('pressing a letter jumps to it and pressing the same letter cycles to another picture and word', () => {
  const state = newSession('seq');
  assert.equal(current(state).letter, 'A');
  const firstWord = current(state).word;

  // Pressing A again stays on A and moves to a different word/picture.
  const second = pickLetter(state, 'a');
  assert.equal(second.sameLetter, true);
  assert.equal(second.card.letter, 'A');
  assert.notEqual(second.card.word, firstWord);

  // Pressing M jumps straight to M.
  const m1 = pickLetter(state, 'M');
  assert.equal(m1.sameLetter, false);
  assert.equal(m1.card.letter, 'M');

  // Cycling through every picture for M visits all of them before wrapping.
  const seen = [m1.card.word];
  const count = ALPHABET[m1.card.letterIndex].items.length;
  for (let i = 1; i < count; i += 1) {
    const next = pickLetter(state, 'm');
    assert.equal(next.sameLetter, true);
    seen.push(next.card.word);
  }
  assert.equal(new Set(seen).size, count);
  assert.equal(pickLetter(state, 'M').card.word, seen[0]);

  // Invalid inputs return null and do not alter state.
  assert.equal(pickLetter(state, '1'), null);
  assert.equal(pickLetter(state, ''), null);
  assert.equal(current(state).letter, 'M');
});

test('notes come from the C major pentatonic scale and hues stay within 1..8', () => {
  const pentatonic = new Set([0, 2, 4, 7, 9]);
  for (let i = 0; i < ALPHABET.length; i += 1) {
    const note = noteFor(i);
    assert.ok(pentatonic.has(note % 12) && note >= 60 && note <= 84, `${note}`);
    const hue = hueFor(i);
    assert.ok(hue >= 1 && hue <= HUES, `${hue}`);
  }
});

test('the page has what abc.js looks for', async () => {
  const html = await page('abc/index.html');
  const script = await page('abc/abc.js');
  const ids = [...script.matchAll(/getElementById\('([^']+)'\)/g)].map((match) => match[1]);
  assert.ok(ids.length >= 10);
  for (const id of ids) assert.ok(html.includes(`id="${id}"`), `no element with id "${id}"`);
});

test('the front page has a card for ABC', async () => {
  const html = await page('index.html');
  assert.ok(html.includes('href="/abc/"'));
});
