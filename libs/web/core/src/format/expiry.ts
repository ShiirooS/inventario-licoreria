const DAY_MS = 24 * 60 * 60 * 1000;
export const EXPIRY_WINDOW_DAYS = 30;

/** True for dates inside the window and for dates already past. */
export const expiresSoon = (iso: string | null, now: number = Date.now()): boolean =>
  iso !== null && new Date(iso).getTime() <= now + EXPIRY_WINDOW_DAYS * DAY_MS;
