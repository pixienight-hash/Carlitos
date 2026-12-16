export const APP_TIMEZONE = 'Europe/Vienna';

const viennaDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: APP_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function toLocalDateString(d: Date = new Date()): string {
  const parts = viennaDateFormatter.formatToParts(d);
  const year = parts.find((p) => p.type === 'year')?.value ?? String(d.getFullYear());
  const month = parts.find((p) => p.type === 'month')?.value ?? String(d.getMonth() + 1).padStart(2, '0');
  const day = parts.find((p) => p.type === 'day')?.value ?? String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString(now: Date = new Date()): string {
  return toLocalDateString(now);
}

export function getDateParts(dateStr: string): { year: number; month: number; day: number } {
  const [year, month, day] = dateStr.split('-').map(Number);
  return { year, month, day };
}

/**
 * Returns 0 for Sunday, 1 for Monday, ..., 6 for Saturday for a YYYY-MM-DD calendar date.
 */
export function getDayOfWeekIndex(dateStr: string): number {
  const { year, month, day } = getDateParts(dateStr);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function shiftDate(dateStr: string, days: number): string {
  const { year, month, day } = getDateParts(dateStr);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortDate(dateStr: string): string {
  const [, m, d] = dateStr.split('-');
  return `${d}/${m}`;
}

/**
 * Computes exact milliseconds remaining until the next 00:00:00 in Europe/Vienna (+ 500ms buffer),
 * including 23-hour spring-forward and 25-hour fall-back DST transition days.
 */
export function getMsUntilNextMidnightVienna(now: Date = new Date()): number {
  const todayStr = toLocalDateString(now);
  const nextStr = shiftDate(todayStr, 1);
  const { year, month, day } = getDateParts(nextStr);
  const nextMidnightUtc = Date.UTC(year, month - 1, day, 0, 0, 0);

  // Europe/Vienna is either CEST (UTC+2) or CET (UTC+1) at midnight.
  const cestCandidate = nextMidnightUtc - 2 * 3_600_000;
  const exactMidnightMs =
    toLocalDateString(new Date(cestCandidate)) === nextStr
      ? cestCandidate
      : nextMidnightUtc - 3_600_000;

  return Math.max(1000, exactMidnightMs - now.getTime() + 500);
}
