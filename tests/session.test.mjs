import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import {
  DEFAULT_LIMIT, LIMITS, deadlineFor, leftLabel, limitFrom, limitLabel, readLimit, saveLimit, timeLeft,
} from '../public/shared/session.js';

const SECOND = 1_000;
const MINUTE = 60_000;

// Enough of sessionStorage for the session module.
function fakeStorage(items = {}) {
  const kept = new Map(Object.entries(items));
  return {
    kept,
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => kept.set(key, String(value)),
  };
}

const blocked = () => {
  throw new DOMException('The operation is insecure.', 'SecurityError');
};

const page = (path) => readFile(new URL(`../public/${path}`, import.meta.url), 'utf8');

test('the session lengths are whole minutes, shortest first', () => {
  assert.ok(LIMITS.length > 1);
  for (const [i, minutes] of LIMITS.entries()) {
    assert.ok(Number.isInteger(minutes) && minutes > 0, `${minutes}`);
    if (i > 0) assert.ok(minutes > LIMITS[i - 1], `${minutes} after ${LIMITS[i - 1]}`);
  }
  assert.ok(LIMITS.includes(DEFAULT_LIMIT));
});

test('a picked session length comes back as minutes', () => {
  for (const minutes of LIMITS) {
    assert.equal(limitFrom(String(minutes)), minutes);
    assert.equal(limitFrom(minutes), minutes);
  }
});

test('anything else falls back to the default, so there is always a limit', () => {
  const values = [null, undefined, '', 'forever', '0', '-5', '1.5', '7',
    '10', '15', '999', 'Infinity', 'NaN', {}, []];
  for (const value of values) {
    assert.equal(limitFrom(value), DEFAULT_LIMIT, JSON.stringify(value));
  }
});

test('a game plays for the default until the settings page says otherwise', () => {
  const storage = fakeStorage();
  const store = () => storage;
  assert.equal(readLimit(store), DEFAULT_LIMIT);
  for (const minutes of LIMITS) {
    assert.equal(saveLimit(String(minutes), store), true);
    assert.equal(readLimit(store), minutes);
  }
});

test('only a real session length is ever kept', () => {
  const storage = fakeStorage();
  assert.equal(saveLimit('forever', () => storage), true);
  assert.deepEqual([...storage.kept.values()], [String(DEFAULT_LIMIT)]);
  assert.equal(readLimit(() => fakeStorage({ 'arcade:limit': '600' })), DEFAULT_LIMIT);
});

test('when the browser blocks storage the default holds, and saving says it failed', () => {
  assert.equal(readLimit(blocked), DEFAULT_LIMIT);
  assert.equal(saveLimit('5', blocked), false);
  const full = { getItem: () => null, setItem: blocked };
  assert.equal(saveLimit('5', () => full), false);
});

test('a session ends its number of minutes after it starts', () => {
  const now = Date.UTC(2026, 11, 3, 17, 0, 0);
  assert.equal(deadlineFor(10, now) - now, 10 * MINUTE);
  assert.equal(deadlineFor(5, 0), 5 * MINUTE);
});

test('time left counts down to zero and stops there', () => {
  const deadline = deadlineFor(5, 1000);
  assert.equal(timeLeft(deadline, 1000), 5 * MINUTE);
  assert.equal(timeLeft(deadline, 1000 + 4 * MINUTE), MINUTE);
  assert.equal(timeLeft(deadline, deadline - 1), 1);
  assert.equal(timeLeft(deadline, deadline), 0);
  assert.equal(timeLeft(deadline, deadline + 3 * 60 * MINUTE), 0); // the laptop slept
});

test('a session length reads in singular or plural minutes', () => {
  assert.equal(limitLabel(1), '1 minute');
  assert.equal(limitLabel(2), '2 minutes');
  assert.equal(limitLabel(5), '5 minutes');
});

test('the label shows whole minutes until the last ten seconds, then seconds', () => {
  assert.equal(leftLabel(5 * MINUTE), '5 min left');
  assert.equal(leftLabel(5 * MINUTE - 1), '5 min left');
  assert.equal(leftLabel(MINUTE + 1), '2 min left');
  assert.equal(leftLabel(MINUTE), '1 min left');
  assert.equal(leftLabel(10 * SECOND + 1), '1 min left');
  assert.equal(leftLabel(10 * SECOND), '10 sec left');
  assert.equal(leftLabel(9 * SECOND + 1), '10 sec left');
  assert.equal(leftLabel(9 * SECOND), '9 sec left');
  assert.equal(leftLabel(SECOND), '1 sec left');
  assert.equal(leftLabel(1), '1 sec left');
});

test('the settings page offers exactly these lengths, with the default picked', async () => {
  const html = await page('settings/index.html');
  const choices = [...html.matchAll(/<input type="radio" name="limit" value="(\d+)"( checked)?>/g)];
  assert.deepEqual(choices.map((choice) => Number(choice[1])), LIMITS);
  const picked = choices.filter((choice) => choice[2]).map((choice) => Number(choice[1]));
  assert.deepEqual(picked, [DEFAULT_LIMIT]);
  assert.ok(html.includes(`it is ${limitLabel(DEFAULT_LIMIT)} again`));
  assert.ok(html.includes(`games stay at ${limitLabel(DEFAULT_LIMIT)}`));
});

test('each game states the default on its start screen and offers no choice', async () => {
  for (const game of ['keysmash', 'pairs', 'abc']) {
    const html = await page(`${game}/index.html`);
    assert.ok(html.includes(`Plays for <span id="limit">${limitLabel(DEFAULT_LIMIT)}</span>.`), game);
    assert.ok(!html.includes('type="radio"'), game);
  }
});

test('each game loads the shared shell stylesheet and elements', async () => {
  const shell = await page('shared/shell.js');
  const ids = [...shell.matchAll(/getElementById\('([^']+)'\)/g)].map((match) => match[1]);
  assert.ok(ids.length >= 7);
  for (const game of ['keysmash', 'pairs', 'abc']) {
    const html = await page(`${game}/index.html`);
    assert.ok(html.includes('href="/shared/game.css"'), `${game} should link /shared/game.css`);
    for (const id of ids) assert.ok(html.includes(`id="${id}"`), `${game} missing id="${id}"`);
  }
});

test('the front page links to the settings page', async () => {
  const html = await page('index.html');
  assert.ok(html.includes('href="/settings/"'));
});
