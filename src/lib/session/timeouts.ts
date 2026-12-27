/**
 * How long the Next.js server waits for the backend. Render's free plan stops
 * the backend after 15 minutes without requests and takes about a minute to
 * start it again, so a shorter wait would turn the first request after a quiet
 * spell into an error. Well within Vercel's 300-second function limit.
 */
export const BACKEND_TIMEOUT_MS = 90_000;

/**
 * How long a shared refresh lock outlives an instance that died holding it,
 * and how long other instances wait for its result: longer than the backend
 * call it covers.
 */
export const REFRESH_LOCK_MS = BACKEND_TIMEOUT_MS + 10_000;
