import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SHAPES, describeKey, noteFor } from '../public/keysmash/keys.js';

test('letters print as capitals, whatever Shift and Caps Lock are doing', () => {
  assert.deepEqual(describeKey('a'), { kind: 'char', text: 'A' });
  assert.deepEqual(describeKey('A'), { kind: 'char', text: 'A' });
  assert.deepEqual(describeKey('é'), { kind: 'char', text: 'É' });
});

test('digits, punctuation and other scripts print as typed', () => {
  for (const key of ['7', '!', '/', '<', 'ਕ', 'ب', '中']) {
    assert.deepEqual(describeKey(key), { kind: 'char', text: key });
  }
});

test('a letter that grows when capitalised stays as typed', () => {
  assert.deepEqual(describeKey('ß'), { kind: 'char', text: 'ß' });
});

test('editing keys do what they do on a typewriter', () => {
  assert.deepEqual(describeKey(' '), { kind: 'space' });
  assert.deepEqual(describeKey('Enter'), { kind: 'return' });
  assert.deepEqual(describeKey('Backspace'), { kind: 'erase' });
  assert.deepEqual(describeKey('Delete'), { kind: 'erase' });
});

test('arrow keys print an arrow pointing their way', () => {
  assert.deepEqual(describeKey('ArrowUp'), { kind: 'arrow', dir: 'up' });
  assert.deepEqual(describeKey('ArrowRight'), { kind: 'arrow', dir: 'right' });
  assert.deepEqual(describeKey('ArrowDown'), { kind: 'arrow', dir: 'down' });
  assert.deepEqual(describeKey('ArrowLeft'), { kind: 'arrow', dir: 'left' });
});

test('every other key prints a shape, so no key is a dud', () => {
  const keys = ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab', 'Escape',
    'F5', 'F12', 'Home', 'PageDown', 'AudioVolumeUp', 'Dead', 'Unidentified', ''];
  for (const key of keys) {
    assert.deepEqual(describeKey(key), { kind: 'shape' }, key);
  }
});

test('a key always plays the same note, from the pentatonic scale', () => {
  const scale = new Set([0, 2, 4, 7, 9]); // C D E G A
  const codes = ['KeyZ', 'KeyA', 'KeyQ', 'Digit1', 'Slash', 'BracketRight',
    'Equal', 'Space', 'ShiftLeft', 'F5', 'Numpad7', ''];
  for (const code of codes) {
    const note = noteFor(code, 'x');
    assert.equal(note, noteFor(code, 'x'), code);
    assert.ok(scale.has(note % 12), `${code} plays ${note}`);
    assert.ok(note >= 60 && note <= 88, `${code} plays ${note}`);
  }
});

test('notes climb along a row and from one row up to the next', () => {
  assert.ok(noteFor('KeyX') > noteFor('KeyZ'));
  assert.ok(noteFor('KeyA') > noteFor('KeyZ'));
  assert.ok(noteFor('KeyQ') > noteFor('KeyA'));
});

test('without a key position, the character picks the note', () => {
  assert.equal(noteFor('', 'k'), noteFor('', 'k'));
  assert.notEqual(noteFor('', 'k'), noteFor('', 'l'));
});

test('shape names match the symbols in the page', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../public/keysmash/index.html', import.meta.url), 'utf8');
  for (const shape of [...SHAPES, 'arrow', 'return', 'dot']) {
    assert.ok(html.includes(`id="shape-${shape}"`), `missing symbol for ${shape}`);
  }
});
