/**
 * ══════════════════════════════════════════════════════════════════
 * LOCAL DATE HELPERS
 *
 * `Date.toISOString()` converts to UTC, which rolls the calendar day
 * backwards for the +06:00 factory timezone. Every task date in this
 * module is a *local* calendar day, so always format through here.
 * ══════════════════════════════════════════════════════════════════
 */

/** Local calendar day as `YYYY-MM-DD` */
export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Local calendar day, offset from today (negative = past) */
export function isoDateOffset(offsetDays: number): string {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return toIsoDate(date);
}
