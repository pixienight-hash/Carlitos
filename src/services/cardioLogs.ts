import type { CardioDay, CardioSessionType } from '@/types';
import { shiftDate } from '@/services/dates';

const STORAGE_KEY = 'carlito_cardio_logs';
export const CARDIO_LOGS_EVENT = 'carlito:cardio-logs';

export const CARDIO_SESSION_OPTIONS: { type: CardioSessionType; label: string; defaultMinutes: number }[] = [
  { type: 'static-bike', label: 'Στατικό ποδήλατο', defaultMinutes: 30 },
  { type: 'elliptical', label: 'Ελλειπτικό', defaultMinutes: 25 },
  { type: 'walk', label: 'Περπάτημα', defaultMinutes: 30 },
  { type: 'intervals', label: 'Έντονα intervals (6–8 × 30″ έντονα / 90″ εύκολα)', defaultMinutes: 20 },
];

type CardioLogs = Record<string, CardioDay>;

function readAll(): CardioLogs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CardioLogs) : {};
  } catch {
    return {};
  }
}

function writeAll(logs: CardioLogs): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  } catch {
    // storage unavailable or full
  }
}

export function getAllCardioDays(): CardioLogs {
  return readAll();
}

export function getCardioDay(date: string): CardioDay {
  return readAll()[date] ?? { commute: false, sessions: [] };
}

export function saveCardioDay(date: string, day: CardioDay): void {
  const logs = readAll();
  logs[date] = day;
  writeAll(logs);
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent(CARDIO_LOGS_EVENT));
  }
}

export function getCardioWeekSummary(endDate: string, days = 7): { commuteDays: number; sessionCount: number } {
  const logs = readAll();
  let commuteDays = 0;
  let sessionCount = 0;
  for (let i = 0; i < days; i++) {
    const day = logs[shiftDate(endDate, -i)];
    if (!day) continue;
    if (day.commute) commuteDays++;
    sessionCount += day.sessions.length;
  }
  return { commuteDays, sessionCount };
}
