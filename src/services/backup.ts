/**
 * Full local-state backup / restore for Carlito.
 *
 * Carlito stores everything in localStorage under `carlito_*` keys.
 * A full backup is therefore a snapshot of those keys. The historical
 * export format (`{ app: 'CARLITO', raw: { carlito_entries, ... } }`)
 * is supported on import so backups made before this module existed
 * can be restored without losing history.
 */

export type CarlitoLocalState = Record<string, string>;

export interface BackupImportReport {
  importedKeys: string[];
  mergedDates: number;
  skippedKeys: string[];
}

const LOCAL_PREFIX = 'carlito_';
const SYNC_META_PREFIX = 'carlito_sync_';

/** Keys whose value is an object keyed by ISO date; merged per-date on import. */
const DATE_KEYED_KEYS = new Set([
  'carlito_entries',
  'carlito_workout_logs',
  'carlito_cardio_logs',
  'carlito_meal_log',
  'carlito_measurements',
  'carlito_body_scans',
  'carlito_day_choices',
]);

function isCarlitoKey(key: string): boolean {
  return key.startsWith(LOCAL_PREFIX) && !key.startsWith(SYNC_META_PREFIX);
}

export function collectLocalState(): CarlitoLocalState {
  const state: CarlitoLocalState = {};
  if (typeof window === 'undefined') return state;
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const key = window.localStorage.key(i);
    if (!key || !isCarlitoKey(key)) continue;
    const value = window.localStorage.getItem(key);
    if (value !== null) state[key] = value;
  }
  return state;
}

export function applyLocalState(state: CarlitoLocalState): void {
  if (typeof window === 'undefined') return;
  for (const [key, value] of Object.entries(state)) {
    if (!isCarlitoKey(key) || typeof value !== 'string') continue;
    window.localStorage.setItem(key, value);
  }
}

const IGNORED_DAY_FIELDS = new Set(['date', 'timestamp', 'waterGoal']);

/** True when a stored day holds anything beyond blank defaults. */
function dayHasContent(day: unknown): boolean {
  if (!day || typeof day !== 'object') return false;
  return Object.entries(day as Record<string, unknown>).some(([field, value]) => {
    if (IGNORED_DAY_FIELDS.has(field)) return false;
    if (value === null || value === undefined || value === false || value === 0 || value === '') {
      return false;
    }
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'object') return Object.keys(value).length > 0;
    return true;
  });
}

function parseObject(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Import a Carlito backup JSON text.
 *
 * Supported shapes:
 * 1. Historical full backup: `{ app: 'CARLITO', raw: { carlito_entries: {...}, ... } }`
 * 2. New full backup: `{ app: 'CARLITO', rawLocalStorage: { carlito_entries: '<json>', ... } }`
 * 3. A plain map of `carlito_*` keys to parsed values or JSON strings.
 *
 * Date-keyed collections are merged per date (imported day wins), so
 * importing an older backup never wipes newer local days. Plan-like
 * keys are replaced only when present in the backup.
 */
export function importBackupJSON(text: string): BackupImportReport {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Το αρχείο δεν είναι έγκυρο JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Το αρχείο δεν μοιάζει με backup του Carlito.');
  }

  const root = parsed as Record<string, unknown>;
  const candidates: Record<string, unknown> = {};

  const rawLocal = root.rawLocalStorage;
  if (rawLocal && typeof rawLocal === 'object' && !Array.isArray(rawLocal)) {
    Object.assign(candidates, rawLocal as Record<string, unknown>);
  }
  const raw = root.raw;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
      if (!(key in candidates)) candidates[key] = value;
    }
  }
  for (const [key, value] of Object.entries(root)) {
    if (isCarlitoKey(key) && !(key in candidates)) candidates[key] = value;
  }

  const keys = Object.keys(candidates).filter(isCarlitoKey);
  if (keys.length === 0) {
    throw new Error('Δεν βρέθηκαν δεδομένα Carlito στο αρχείο.');
  }

  const report: BackupImportReport = { importedKeys: [], mergedDates: 0, skippedKeys: [] };

  for (const key of keys) {
    const incoming = candidates[key];
    const incomingRaw = typeof incoming === 'string' ? incoming : JSON.stringify(incoming);
    if (incomingRaw === undefined) {
      report.skippedKeys.push(key);
      continue;
    }

    if (DATE_KEYED_KEYS.has(key)) {
      const incomingObj = parseObject(incomingRaw);
      if (!incomingObj) {
        report.skippedKeys.push(key);
        continue;
      }
      const currentObj = parseObject(window.localStorage.getItem(key)) ?? {};
      const merged = { ...currentObj };
      for (const [date, day] of Object.entries(incomingObj)) {
        // The app creates blank default entries for visited days; a
        // blank imported day must never wipe a local day with content.
        if (!dayHasContent(day) && dayHasContent(currentObj[date])) continue;
        merged[date] = day;
      }
      window.localStorage.setItem(key, JSON.stringify(merged));
      report.mergedDates += Object.keys(incomingObj).length;
      report.importedKeys.push(key);
      continue;
    }

    window.localStorage.setItem(key, incomingRaw);
    report.importedKeys.push(key);
  }

  if (report.importedKeys.length === 0) {
    throw new Error('Δεν εισήχθη κανένα δεδομένο από το αρχείο.');
  }
  return report;
}
