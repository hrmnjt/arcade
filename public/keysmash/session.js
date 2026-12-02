// How long a session lasts and how much of it is left.
// Pure functions with no DOM, so `node --test` can check them.

/** The session lengths a grown-up can pick on the start screen, in minutes. */
export const LIMITS = [5, 10, 15, 20];
export const DEFAULT_LIMIT = 10;

const MINUTE_MS = 60_000;

/**
 * Turn a picked or remembered value into a session length.
 * @param {unknown} value a radio button's value, or whatever storage gave back
 * @returns {number} minutes: one of LIMITS, the default for anything else
 */
export function limitFrom(value) {
  const minutes = Number(value);
  return LIMITS.includes(minutes) ? minutes : DEFAULT_LIMIT;
}

/**
 * When a session that starts at `now` is over.
 * @param {number} minutes
 * @param {number} now Date.now()
 * @returns {number} a time to compare with Date.now()
 */
export function deadlineFor(minutes, now) {
  return now + minutes * MINUTE_MS;
}

/** Milliseconds of play left. Zero once the deadline has passed. */
export function timeLeft(deadline, now) {
  return Math.max(0, deadline - now);
}

/** What the grown-up reads in the corner. Rounds up, so it never says 0. */
export function leftLabel(ms) {
  return `${Math.ceil(ms / MINUTE_MS)} min left`;
}
