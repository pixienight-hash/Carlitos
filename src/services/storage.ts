import type { DailyEntry } from '@/types';

const STORAGE_KEY = 'carlito_entries';

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // localStorage might be unavailable
  }
  return null;
}

function migrateEntry(entry: Partial<DailyEntry>, dateKey?: string): DailyEntry {
  // Backward-compatible migration: ensure all fields exist
  return {
    date: entry.date || dateKey || '',
    mood: entry.mood ?? null,
    moodNote: entry.moodNote ?? '',
    nutrition: entry.nutrition ?? null,
    exercise: entry.exercise ?? null,
    protein: entry.protein ?? false,
    magnesium: entry.magnesium ?? false,
    creatine: entry.creatine ?? false,
    water: entry.water ?? 0,
    waterGoal: entry.waterGoal ?? 2.5,
    germanNews: entry.germanNews ?? false,
    germanApp: entry.germanApp ?? false,
    germanReading: entry.germanReading ?? false,
    skincareFace: entry.skincareFace ?? false,
    skincareBody: entry.skincareBody ?? false,
    teeth: entry.teeth ?? false,
    knee: entry.knee ?? null,
    cycleDay: entry.cycleDay ?? null,
    bowel: entry.bowel ?? null,
    headache: entry.headache ?? null,
    weight: typeof entry.weight === 'number' && Number.isFinite(entry.weight) ? entry.weight : null,
    notes: entry.notes ?? '',
    timestamp: entry.timestamp ?? Date.now(),
  };
}

export function getAllEntries(): Record<string, DailyEntry> {
  const storage = getStorage();
  if (!storage) return {};
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<DailyEntry>>;
    const migrated: Record<string, DailyEntry> = {};
    for (const [key, value] of Object.entries(parsed)) {
      migrated[key] = migrateEntry(value, key);
    }
    return migrated;
  } catch {
    return {};
  }
}

export function getEntry(date: string): DailyEntry | null {
  const entries = getAllEntries();
  return entries[date] ?? null;
}

export function saveEntry(date: string, entry: DailyEntry): void {
  const storage = getStorage();
  if (!storage) return;
  const entries = getAllEntries();
  entries[date] = { ...entry, date, timestamp: Date.now() };
  storage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export function ensureEntryForDate(date: string): DailyEntry {
  const existing = getEntry(date);
  if (existing) return existing;
  const fresh = createDefaultEntry(date);
  saveEntry(date, fresh);
  return fresh;
}

export function deleteEntry(date: string): void {
  const storage = getStorage();
  if (!storage) return;
  const entries = getAllEntries();
  delete entries[date];
  storage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export function getAllDates(): string[] {
  const entries = getAllEntries();
  return Object.keys(entries).sort();
}

export function exportJSON(): string {
  return JSON.stringify(getAllEntries(), null, 2);
}

export function exportCSV(): string {
  const entries = getAllEntries();
  const dates = Object.keys(entries).sort();
  const headers = [
    'date', 'mood', 'moodNote', 'nutrition', 'exercise', 'protein', 'magnesium',
    'creatine', 'water', 'waterGoal', 'germanNews', 'germanApp', 'germanReading',
    'skincareFace', 'skincareBody', 'teeth', 'knee', 'cycleDay', 'bowel', 'headache', 'weight', 'notes', 'timestamp',
  ];
  const rows = dates.map((date) => {
    const e = entries[date];
    return [
      date, e.mood ?? '', e.moodNote ?? '', e.nutrition ?? '', e.exercise ?? '',
      e.protein, e.magnesium, e.creatine, e.water, e.waterGoal,
      e.germanNews, e.germanApp, e.germanReading,
      e.skincareFace, e.skincareBody, e.teeth,
      e.knee ?? '', e.cycleDay ?? '', e.bowel ?? '', e.headache ?? '', e.weight ?? '',
      (e.notes ?? '').replace(/"/g, '""'), e.timestamp,
    ].map((v) => `"${v}"`).join(',');
  });
  return [headers.join(','), ...rows].join('\n');
}

export function resetAllData(): void {
  const storage = getStorage();
  if (!storage) return;
  storage.removeItem(STORAGE_KEY);
}

export function createDefaultEntry(date: string): DailyEntry {
  return {
    date,
    mood: null,
    moodNote: '',
    nutrition: null,
    exercise: null,
    protein: false,
    magnesium: false,
    creatine: false,
    water: 0,
    waterGoal: 2.5,
    germanNews: false,
    germanApp: false,
    germanReading: false,
    skincareFace: false,
    skincareBody: false,
    teeth: false,
    knee: null,
    cycleDay: null,
    bowel: null,
    headache: null,
    weight: null,
    notes: '',
    timestamp: Date.now(),
  };
}
