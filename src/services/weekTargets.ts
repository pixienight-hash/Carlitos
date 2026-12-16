import { workouts } from '@/data/workouts';

export const WEEK_TARGETS_KEY = 'carlito_week_targets';
export const WEEK_TARGETS_RAW_KEY = 'carlito_week_targets_raw';
export const AUTO_PROGRESSION_KEY = 'carlito_auto_progression';
export const WEEK_TARGETS_EVENT = 'carlito:week-targets';
export const SETTINGS_EVENT = 'carlito:settings';

export interface WeekTargetSet {
  kg: string;
  reps: string;
}

export interface WeekTarget {
  text: string;
  sets: WeekTargetSet[];
  note: string;
}

export type WeekTargetsMap = Record<string, WeekTarget>;

export interface WeekTargetImportError {
  lineNumber: number;
  raw: string;
  reason: string;
}

export interface WeekTargetImportReport {
  importedCount: number;
  commentCount: number;
  errors: WeekTargetImportError[];
  importedIds: string[];
}

export interface KnownExerciseInfo {
  id: string;
  nameEl: string;
  dayEl: string;
  sets: string;
  reps: string;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable or full
  }
}

function notifyEvent(name: string): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent(name));
  }
}

export function getAutoProgressionEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(AUTO_PROGRESSION_KEY);
    return raw === 'true';
  } catch {
    return false;
  }
}

export function setAutoProgressionEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(AUTO_PROGRESSION_KEY, enabled ? 'true' : 'false');
    notifyEvent(SETTINGS_EVENT);
  } catch {
    // storage unavailable or full
  }
}

export function getKnownExercises(): KnownExerciseInfo[] {
  const result: KnownExerciseInfo[] = [];
  const seen = new Set<string>();
  for (const w of workouts) {
    for (const ex of w.exercises ?? []) {
      if (seen.has(ex.id)) continue;
      seen.add(ex.id);
      result.push({
        id: ex.id,
        nameEl: ex.nameEl,
        dayEl: w.dayEl,
        sets: ex.sets,
        reps: ex.reps,
      });
    }
  }
  return result;
}

function sanitizeWeekTarget(raw: unknown): WeekTarget | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const text = typeof obj.text === 'string' ? obj.text : '';
  const note = typeof obj.note === 'string' ? obj.note : '';
  const rawSets = Array.isArray(obj.sets) ? obj.sets : [];
  const sets: WeekTargetSet[] = rawSets
    .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
    .map((s) => ({
      kg: typeof s.kg === 'string' && s.kg !== 'NaN' && s.kg !== 'undefined' ? s.kg : '',
      reps: typeof s.reps === 'string' && s.reps !== 'NaN' && s.reps !== 'undefined' ? s.reps : '',
    }));

  if (!text || sets.length === 0) return null;
  return { text, sets, note };
}

export function getAllWeekTargets(): WeekTargetsMap {
  const stored = readJson<Record<string, unknown>>(WEEK_TARGETS_KEY, {});
  const out: WeekTargetsMap = {};
  for (const [id, val] of Object.entries(stored)) {
    const clean = sanitizeWeekTarget(val);
    if (clean) out[id] = clean;
  }
  return out;
}

export function getWeekTarget(exerciseId: string): WeekTarget | null {
  return getAllWeekTargets()[exerciseId] ?? null;
}

export function clearAllWeekTargets(): void {
  try {
    window.localStorage.removeItem(WEEK_TARGETS_KEY);
    notifyEvent(WEEK_TARGETS_EVENT);
  } catch {
    // ignore
  }
}

export function getSavedWeekTargetsRawText(): string {
  try {
    return window.localStorage.getItem(WEEK_TARGETS_RAW_KEY) ?? '';
  } catch {
    return '';
  }
}

function normalizeDecimal(numStr: string): string | null {
  const parsed = parseFloat(numStr.replace(',', '.'));
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  const rounded = Math.round(parsed * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

interface ParsedSpec {
  target: WeekTarget;
}

function parseTargetSpec(specRaw: string): { ok: true; data: ParsedSpec } | { ok: false; reason: string } {
  let rest = specRaw
    .replace(/[”″"]/g, '″')
    .replace(/\s+/g, ' ')
    .trim();

  if (!rest) {
    return { ok: false, reason: 'Λείπουν τα στοιχεία στόχου μετά το ":"' };
  }

  let isAssist = false;
  let isBw = false;
  let kgValue = '';

  const assistMatch = /^(?:assist(?:ed)?|βοήθεια)\b\s*/i.exec(rest);
  if (assistMatch) {
    isAssist = true;
    rest = rest.slice(assistMatch[0].length).trim();
  }

  if (!isAssist) {
    const bwMatch = /^(?:bw|bodyweight|σωματικό\s*βάρος)\b(?:\s*[x×·]\s*|\s+)?/i.exec(rest);
    if (bwMatch) {
      isBw = true;
      kgValue = 'bw';
      rest = rest.slice(bwMatch[0].length).trim();
    }
  }

  // Parse explicit kg token (e.g., "55kg", "55,5 kg", "55kg ×") or bare number before "x/×" and rep list
  if (!isBw) {
    const kgExplicit = /^(\d+(?:[.,]\d+)?)\s*(?:kg|κιλ[αά])\b(?:\s*[x×·]\s*|\s+)?/i.exec(rest);
    if (kgExplicit) {
      const normalized = normalizeDecimal(kgExplicit[1]);
      if (normalized === null) {
        return { ok: false, reason: `Μη έγκυρα κιλά "${kgExplicit[1]}"` };
      }
      kgValue = normalized;
      rest = rest.slice(kgExplicit[0].length).trim();
    } else {
      // Bare number (without "kg") followed by x/× or space AND a multi-set slash/comma/time list or "assist"
      const bareWeight = isAssist
        ? /^(\d+(?:[.,]\d+)?)(?:\s*[x×·]\s*|\s+)(?=\d)/.exec(rest)
        : /^(\d+(?:[.,]\d+)?)(?:\s*[x×]\s*|\s+)(?=\d+(?:\s*[/,]\s*\d+)+|\d+\s*[x×]\s*\d+|\d+\s*″)/.exec(rest);
      if (bareWeight) {
        const normalized = normalizeDecimal(bareWeight[1]);
        if (normalized === null) {
          return { ok: false, reason: `Μη έγκυρα κιλά "${bareWeight[1]}"` };
        }
        kgValue = normalized;
        rest = rest.slice(bareWeight[0].length).trim();
      }
    }
  }

  // Consume optional standalone "x" or "×" separator
  rest = rest.replace(/^[x×·]\s*/i, '').trim();

  if (isAssist && !kgValue) {
    return { ok: false, reason: 'Λείπουν τα κιλά βοήθειας μετά το "assist"' };
  }

  // Now parse sets/reps or timed holds from the front of `rest`
  const repEntries: string[] = [];
  let isTimeExercise = false;

  // 1) Time holds: e.g. "25″ 25″ 25″" or "25s 25s 25s" or "25″/25″/25″"
  const timeSeriesRe = /^(\d+(?:[.,]\d+)?)\s*(?:″|sec\b|s\b)(?:\s*[/,\s]\s*\d+(?:[.,]\d+)?\s*(?:″|sec\b|s\b))*/i;
  const timeMatch = timeSeriesRe.exec(rest);
  if (timeMatch) {
    isTimeExercise = true;
    const tokenRe = /(\d+(?:[.,]\d+)?)\s*(?:″|sec\b|s\b)/gi;
    let m: RegExpExecArray | null;
    while ((m = tokenRe.exec(timeMatch[0])) !== null) {
      const n = normalizeDecimal(m[1]);
      if (n !== null) {
        repEntries.push(`${n}″`);
      }
    }
    rest = rest.slice(timeMatch[0].length).trim();
  } else {
    // 2) Sets × Reps shorthand: e.g. "4×10" or "3x12"
    const setsXRepsMatch = /^(\d+)\s*[x×]\s*(\d+(?:[-–]\d+)?)(?=\s|$)/i.exec(rest);
    if (setsXRepsMatch) {
      const setCount = Math.min(12, Math.max(1, parseInt(setsXRepsMatch[1], 10)));
      const repStr = setsXRepsMatch[2];
      for (let i = 0; i < setCount; i++) {
        repEntries.push(repStr);
      }
      rest = rest.slice(setsXRepsMatch[0].length).trim();
    } else {
      // 3) Slash or comma separated per-set reps: e.g. "9/9/8/7" or "9,9,8,7" or "9, 9, 8, 7"
      const listMatch = /^(\d+(?:\s*[/,]\s*\d+)+)(?=\s|$)/.exec(rest);
      if (listMatch) {
        const nums = listMatch[1]
          .split(/[/,]+/)
          .map((p) => parseInt(p.trim(), 10))
          .filter((n) => Number.isFinite(n) && n > 0);
        for (const n of nums) {
          repEntries.push(String(n));
        }
        rest = rest.slice(listMatch[0].length).trim();
      } else {
        // 4) Single bare number when weight or bw is already known (e.g. "55kg 10 note")
        const singleRepMatch = /^(\d+)(?=\s|$)/.exec(rest);
        if (singleRepMatch && (kgValue || isBw)) {
          const n = parseInt(singleRepMatch[1], 10);
          if (Number.isFinite(n) && n > 0) {
            repEntries.push(String(n));
            rest = rest.slice(singleRepMatch[0].length).trim();
          }
        }
      }
    }
  }

  if (repEntries.length === 0) {
    return {
      ok: false,
      reason: 'Δεν βρέθηκαν έγκυρες επαναλήψεις ή χρόνος (π.χ. 9/9/8/7 ή 25″ 25″ 25″)',
    };
  }

  // Remaining text is the optional note (strip leading separator punctuation)
  const note = rest.replace(/^[-–·|,;:]+\s*/, '').trim();

  const sets: WeekTargetSet[] = repEntries.map((reps) => ({
    kg: kgValue,
    reps,
  }));

  const repsText = isTimeExercise ? repEntries.join(' ') : repEntries.join('/');
  let text = repsText;
  if (isAssist) {
    text = `assist ${kgValue} kg · ${repsText}`;
  } else if (isBw) {
    text = `bw · ${repsText}`;
  } else if (kgValue) {
    text = `${kgValue} kg · ${repsText}`;
  }

  return {
    ok: true,
    data: {
      target: {
        text,
        sets,
        note,
      },
    },
  };
}

export function parseAndImportWeekTargets(rawText: string): WeekTargetImportReport {
  const knownIds = new Set(getKnownExercises().map((e) => e.id));
  const lines = rawText.split(/\r?\n/);

  const existing = getAllWeekTargets();
  const nextTargets: WeekTargetsMap = { ...existing };

  let importedCount = 0;
  let commentCount = 0;
  const importedIds: string[] = [];
  const errors: WeekTargetImportError[] = [];

  lines.forEach((rawLine, index) => {
    const lineNumber = index + 1;
    const trimmed = rawLine.trim();
    if (!trimmed) return;
    if (trimmed.startsWith('#')) {
      commentCount++;
      return;
    }

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) {
      errors.push({
        lineNumber,
        raw: trimmed,
        reason: 'Λείπει ":" μετά το exerciseId',
      });
      return;
    }

    const exerciseId = trimmed.slice(0, colonIdx).trim();
    const specRaw = trimmed.slice(colonIdx + 1).trim();

    if (!exerciseId) {
      errors.push({
        lineNumber,
        raw: trimmed,
        reason: 'Λείπει το exerciseId πριν το ":"',
      });
      return;
    }

    if (!knownIds.has(exerciseId)) {
      errors.push({
        lineNumber,
        raw: trimmed,
        reason: `Άγνωστο exerciseId «${exerciseId}»`,
      });
      return;
    }

    const parsed = parseTargetSpec(specRaw);
    if (!parsed.ok) {
      errors.push({
        lineNumber,
        raw: trimmed,
        reason: parsed.reason,
      });
      return;
    }

    nextTargets[exerciseId] = parsed.data.target;
    importedIds.push(exerciseId);
    importedCount++;
  });

  if (importedCount > 0) {
    writeJson(WEEK_TARGETS_KEY, nextTargets);
    try {
      window.localStorage.setItem(WEEK_TARGETS_RAW_KEY, rawText);
    } catch {
      // ignore
    }
    notifyEvent(WEEK_TARGETS_EVENT);
  }

  return {
    importedCount,
    commentCount,
    errors,
    importedIds,
  };
}
