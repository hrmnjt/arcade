// How long a session lasts and how much of it is left. Shared by every game
// and by the settings page. Nothing here touches the page, so `node --test`
// can check it.

/** The session lengths the settings page offers, in minutes. */
export const LIMITS = [5, 10, 15];
export const DEFAULT_LIMIT = 10;

// A change made on the settings page lasts for the browser session: it is
// kept in sessionStorage, so a tab that is closed and opened again is back to
// the default.
const LIMIT_KEY = 'arcade:limit';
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

/** What the grown-up reads in the corner. Rounds up, so it never says 0. */
export function leftLabel(ms) {
  return `${Math.ceil(ms / MINUTE_MS)} min left`;
}
