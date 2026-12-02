import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import {
  DEFAULT_LIMIT, LIMITS, deadlineFor, leftLabel, limitFrom, timeLeft,
} from '../public/keysmash/session.js';

const MINUTE = 60_000;

test('the session lengths are whole minutes, shortest first', () => {
  assert.ok(LIMITS.length > 1);
  for (const [i, minutes] of LIMITS.entries()) {
    assert.ok(Number.isInteger(minutes) && minutes > 0, `${minutes}`);
    if (i > 0) assert.ok(minutes > LIMITS[i - 1], `${minutes} after ${LIMITS[i - 1]}`);
  }
  assert.ok(LIMITS.includes(DEFAULT_LIMIT));
});

test('a remembered session length comes back as minutes', () => {
  for (const minutes of LIMITS) {
    assert.equal(limitFrom(String(minutes)), minutes);
    assert.equal(limitFrom(minutes), minutes);
  }
});

test('anything else falls back to the default, so there is always a limit', () => {
  const values = [null, undefined, '', 'forever', '0', '-5', '7', '10.5',
    '999', 'Infinity', 'NaN', {}, []];
  for (const value of values) {
    assert.equal(limitFrom(value), DEFAULT_LIMIT, JSON.stringify(value));
  }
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

test('the label rounds up, so it never says 0 while there is time left', () => {
  assert.equal(leftLabel(10 * MINUTE), '10 min left');
  assert.equal(leftLabel(10 * MINUTE - 1), '10 min left');
  assert.equal(leftLabel(MINUTE + 1), '2 min left');
  assert.equal(leftLabel(MINUTE), '1 min left');
  assert.equal(leftLabel(1), '1 min left');
});

test('the start screen offers exactly these lengths, with the default picked', async () => {
  const html = await readFile(new URL('../public/keysmash/index.html', import.meta.url), 'utf8');
  const choices = [...html.matchAll(/<input type="radio" name="limit" value="(\d+)"( checked)?>/g)];
  assert.deepEqual(choices.map((choice) => Number(choice[1])), LIMITS);
  const picked = choices.filter((choice) => choice[2]).map((choice) => Number(choice[1]));
  assert.deepEqual(picked, [DEFAULT_LIMIT]);
});
