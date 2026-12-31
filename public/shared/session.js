// How long a session lasts and how much of it is left. Shared by every game
// and by the settings page. Nothing here touches the page, so `node --test`
// can check it.

/** The session lengths the settings page offers, in minutes. */
export const LIMITS = [1, 2, 5];
export const DEFAULT_LIMIT = 1;

// A change made on the settings page lasts for the browser session: it is
// kept in sessionStorage, so a tab that is closed and opened again is back to
// the default.
const LIMIT_KEY = 'arcade:limit';
const SECOND_MS = 1_000;
const MINUTE_MS = 60_000;
const LAST_SECONDS_MS = 10_000;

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
 * The session length in force: the default, unless the settings page changed
 * it in this browser session.
 * @param {() => Storage} [store] where to look; even reaching for
 *   sessionStorage can throw when a browser blocks storage
 * @returns {number} minutes
 */
export function readLimit(store = () => sessionStorage) {
  try {
    return limitFrom(store().getItem(LIMIT_KEY));
  } catch {
    return DEFAULT_LIMIT;
  }
}

/**
 * Keep a session length for the rest of the browser session.
 * @param {unknown} value
 * @param {() => Storage} [store]
 * @returns {boolean} false if the browser would not keep it
 */
export function saveLimit(value, store = () => sessionStorage) {
  try {
    store().setItem(LIMIT_KEY, String(limitFrom(value)));
    return true;
  } catch {
    return false;
  }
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

/** How a session length reads in prose, such as "1 minute" or "5 minutes". */
export function limitLabel(minutes) {
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
}

/**
 * What the grown-up reads in the corner. Whole minutes until the last ten
 * seconds, then seconds. Rounds up, so it never says 0 while time is left.
 */
export function leftLabel(ms) {
  if (ms <= LAST_SECONDS_MS) return `${Math.ceil(ms / SECOND_MS)} sec left`;
  return `${Math.ceil(ms / MINUTE_MS)} min left`;
}
