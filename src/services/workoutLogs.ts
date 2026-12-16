import type { Exercise } from '@/types';

const STORAGE_KEY = 'carlito_workout_logs';
export const WORKOUT_LOGS_EVENT = 'carlito:workout-logs';

export interface ExerciseSetLog {
  kg: string;
  reps: string;
  done: boolean;
}

export interface ExerciseLog {
  kg: string;
  sr: string;
  note: string;
  done: boolean;
  setsDone?: number;
  sets?: ExerciseSetLog[];
}

export interface ExerciseHistoryEntry {
  date: string;
  exerciseId: string;
  log: ExerciseLog;
}

export type ProgressionAction = 'increase' | 'build-reps' | 'hold' | 'first-time';

export interface ProgressionAdvice {
  action: ProgressionAction;
  headline: string;
  detail: string;
  suggestedKg?: string;
  suggestedSr?: string;
}

export function parseSetCount(sets: string): number {
  const count = parseInt(sets, 10);
  return Number.isFinite(count) && count > 0 ? count : 0;
}

export function canonicalExerciseId(exerciseId: string): string {
  return exerciseId.replace(/^(mon|tue|wed|thu|fri|sat|sun)-/i, '').toLowerCase();
}

export type DayWorkoutLogs = Record<string, ExerciseLog>;
type WorkoutLogs = Record<string, DayWorkoutLogs>;

function readAllLogs(): WorkoutLogs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as WorkoutLogs) : {};
  } catch {
    return {};
  }
}

function writeAllLogs(logs: WorkoutLogs): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  } catch {
    // storage unavailable or full
  }
}

export function getAllWorkoutLogs(): WorkoutLogs {
  return readAllLogs();
}

export function getDayLogs(date: string): DayWorkoutLogs {
  return readAllLogs()[date] ?? {};
}

export function saveDayLogs(date: string, dayLogs: DayWorkoutLogs): void {
  const logs = readAllLogs();
  logs[date] = dayLogs;
  writeAllLogs(logs);
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent(WORKOUT_LOGS_EVENT));
  }
}

function hasMeaningfulLog(log?: ExerciseLog): log is ExerciseLog {
  if (!log) return false;
  const hasSetData = Array.isArray(log.sets) && log.sets.some((s) => Boolean(s.done || s.kg.trim() || s.reps.trim()));
  return Boolean(
    hasSetData ||
    log.kg.trim() ||
    log.sr.trim() ||
    log.note.trim() ||
    log.done ||
    (typeof log.setsDone === 'number' && log.setsDone > 0),
  );
}

export function getExerciseHistory(
  exerciseId: string,
  beforeDate: string,
  limit = 5,
): ExerciseHistoryEntry[] {
  const logs = readAllLogs();
  const targetCanonical = canonicalExerciseId(exerciseId);
  const dates = Object.keys(logs)
    .filter((d) => d < beforeDate)
    .sort()
    .reverse();

  const results: ExerciseHistoryEntry[] = [];
  for (const date of dates) {
    const day = logs[date];
    if (!day) continue;

    // Prefer exact exerciseId match on that date, otherwise match canonical exercise key across days
    let matchedId: string | null = null;
    if (hasMeaningfulLog(day[exerciseId])) {
      matchedId = exerciseId;
    } else {
      for (const [id, entry] of Object.entries(day)) {
        if (canonicalExerciseId(id) === targetCanonical && hasMeaningfulLog(entry)) {
          matchedId = id;
          break;
        }
      }
    }

    if (matchedId) {
      results.push({ date, exerciseId: matchedId, log: day[matchedId] });
      if (results.length >= limit) break;
    }
  }
  return results;
}

export function getPreviousExerciseLog(
  exerciseId: string,
  beforeDate: string,
): { date: string; log: ExerciseLog } | null {
  const history = getExerciseHistory(exerciseId, beforeDate, 1);
  if (history.length === 0) return null;
  return { date: history[0].date, log: history[0].log };
}

function parseKgNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const normalized = raw.replace(/,/g, '.');
  const match = /(\d+(?:\.\d+)?)/.exec(normalized);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

interface TargetScheme {
  sets: number;
  kind: 'reps' | 'seconds';
  min: number;
  max: number;
}

function parseTargetScheme(exercise: Exercise): TargetScheme {
  const sets = parseSetCount(exercise.sets) || 3;
  const raw = exercise.reps.trim();
  const isSeconds = /[″"]|κράτημα|\bs\b|\bsec/i.test(raw);
  const rangeMatch = /(\d+)\s*[–-]\s*(\d+)/.exec(raw);
  if (rangeMatch) {
    const a = parseInt(rangeMatch[1], 10);
    const b = parseInt(rangeMatch[2], 10);
    return { sets, kind: isSeconds ? 'seconds' : 'reps', min: Math.min(a, b), max: Math.max(a, b) };
  }
  const singleMatch = /(\d+)/.exec(raw);
  if (singleMatch) {
    const n = parseInt(singleMatch[1], 10);
    return { sets, kind: isSeconds ? 'seconds' : 'reps', min: n, max: n };
  }
  return { sets, kind: isSeconds ? 'seconds' : 'reps', min: 10, max: 12 };
}

interface ParsedLoggedReps {
  minRep: number;
  maxRep: number;
  loggedSets: number | null;
  label: string;
}

function parseLoggedReps(sr: string | undefined): ParsedLoggedReps | null {
  if (!sr) return null;
  const trimmed = sr.trim();
  if (!trimmed) return null;

  // Format: "4×10", "4x8-10", "5×30″", "3×12"
  const timesMatch = /^(\d+)\s*[×x*]\s*(.+)$/i.exec(trimmed);
  if (timesMatch) {
    const loggedSets = parseInt(timesMatch[1], 10);
    const rest = timesMatch[2].trim();
    const nums = Array.from(rest.matchAll(/(\d+)/g)).map((m) => parseInt(m[1], 10)).filter((n) => n > 0);
    if (nums.length === 0) return null;
    const minRep = Math.min(...nums);
    const maxRep = Math.max(...nums);
    const label = minRep === maxRep ? `${minRep}` : `${minRep}–${maxRep}`;
    return { minRep, maxRep, loggedSets, label };
  }

  // Per-set list: "10, 10, 9" or "10/10/10"
  if (/[,/]/.test(trimmed)) {
    const nums = trimmed
      .split(/[,/]+/)
      .map((part) => parseInt(part.trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (nums.length > 0) {
      const minRep = Math.min(...nums);
      const maxRep = Math.max(...nums);
      return { minRep, maxRep, loggedSets: nums.length, label: nums.join('/') };
    }
  }

  // Range: "8–10" or "8-10"
  const rangeMatch = /(\d+)\s*[–-]\s*(\d+)/.exec(trimmed);
  if (rangeMatch) {
    const a = parseInt(rangeMatch[1], 10);
    const b = parseInt(rangeMatch[2], 10);
    return { minRep: Math.min(a, b), maxRep: Math.max(a, b), loggedSets: null, label: `${Math.min(a, b)}–${Math.max(a, b)}` };
  }

  // Single number: "10", "12 επ.", "30″"
  const singleMatch = /(\d+)/.exec(trimmed);
  if (singleMatch) {
    const n = parseInt(singleMatch[1], 10);
    if (n > 0) return { minRep: n, maxRep: n, loggedSets: null, label: `${n}` };
  }

  return null;
}

function getWeightStep(canonicalKey: string): number {
  if (/lateral-raise|rear-delt|face-pull/.test(canonicalKey)) return 1;
  if (/kickback|overhead-press/.test(canonicalKey)) return 2;
  return 2.5;
}

function formatKg(val: number): string {
  const rounded = Math.round(val * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace(/\.0$/, '');
}

function hasPainMention(note: string): boolean {
  return /πόνο|πονο|ενόχλ|ενοχλ|τσίμπ|τσιμπ|πρήξ|πρηξ|pain|hurt/i.test(note);
}

export function getExerciseProgressionAdvice(
  exercise: Exercise,
  history: ExerciseHistoryEntry[],
): ProgressionAdvice {
  const target = parseTargetScheme(exercise);
  const canonical = canonicalExerciseId(exercise.id);
  const isAssisted = canonical.includes('assisted-pull-up');
  const isKneeCaution = canonical.includes('leg-press');
  const stepKg = getWeightStep(canonical);

  if (history.length === 0) {
    const startWeight = exercise.weight ? ` (${exercise.weight})` : '';
    return {
      action: 'first-time',
      headline: `Στόχος 1ης φοράς: ${target.sets}×${exercise.reps}`,
      detail: `Ξεκίνα με ελεγχόμενο βάρος${startWeight} και σημείωσε κιλά & επαναλήψεις για να σου προτείνω ακριβώς τι να κάνεις την επόμενη φορά.`,
    };
  }

  const last = history[0].log;
  const prevKg = parseKgNumber(last.kg);
  const prevReps = parseLoggedReps(last.sr);
  const completedSets = prevReps?.loggedSets ?? last.setsDone ?? (last.done ? target.sets : null);
  const didAllSets = completedSets === null ? true : completedSets >= target.sets;

  // Pain / discomfort guard
  if (hasPainMention(last.note)) {
    const kgText = prevKg !== null ? `${formatKg(prevKg)} kg` : 'το ίδιο βάρος';
    return {
      action: 'hold',
      headline: `Προσοχή · κράτα ${kgText} χωρίς πόνο`,
      detail: `Την προηγούμενη φορά σημείωσες ενόχληση («${last.note.trim()}»). Μείνε σταθερά ή κατέβα λίγο βάρος/εύρος μέχρι να βγαίνει απόλυτα άνετα.`,
      suggestedKg: prevKg !== null ? formatKg(prevKg) : undefined,
      suggestedSr: `${target.sets}×${target.min}${target.kind === 'seconds' ? '″' : ''}`,
    };
  }

  // Timed holds (Wall Handstand, Isometric Leg Press)
  if (target.kind === 'seconds') {
    if (prevReps) {
      const prevSec = prevReps.minRep;
      const ceiling = canonical.includes('wall-handstand') ? 60 : Math.max(target.max, 40);
      if (prevSec >= ceiling) {
        return {
          action: 'hold',
          headline: `Σταθερά ${target.sets}×${prevSec}″`,
          detail: `Έκανες ${prevReps.label}″ την προηγούμενη φορά — έφτασες το στόχο! Κράτα ${target.sets}×${prevSec}″ με καθαρή τεχνική.`,
          suggestedKg: prevKg !== null ? formatKg(prevKg) : undefined,
          suggestedSr: `${target.sets}×${prevSec}″`,
        };
      }
      const nextSec = Math.min(ceiling, prevSec + 5);
      return {
        action: 'increase',
        headline: `Πρόσθεσε +${nextSec - prevSec}″ → ${target.sets}×${nextSec}″`,
        detail: `Την προηγούμενη φορά κράτησες ${prevReps.label}″. Σήμερα στόχευσε ${target.sets}×${nextSec}″${isKneeCaution ? ' χωρίς πόνο στο γόνατο' : ''}.`,
        suggestedKg: prevKg !== null ? formatKg(prevKg) : undefined,
        suggestedSr: `${target.sets}×${nextSec}″`,
      };
    }
    return {
      action: 'build-reps',
      headline: `Στόχος ${target.sets}×${exercise.reps}`,
      detail: `Σημείωσε τα δευτερόλεπτα (π.χ. ${target.sets}×${target.min}″) για να σου προτείνω αύξηση την επόμενη φορά.`,
      suggestedSr: `${target.sets}×${target.min}″`,
    };
  }

  // Assisted Pull-up: LOWER assistance kg = stronger!
  if (isAssisted) {
    if (prevKg !== null && prevReps) {
      if (prevReps.minRep >= target.max && didAllSets) {
        const nextKg = Math.max(0, Math.round((prevKg - stepKg) * 10) / 10);
        return {
          action: 'increase',
          headline: `Μείωσε βοήθεια → ${formatKg(nextKg)} kg × ${target.min} επ.`,
          detail: `Έκανες ${formatKg(prevKg)} kg βοήθεια × ${prevReps.label} επ. Έπιασες το πάνω όριο (${target.max}) — κατέβα στα ${formatKg(nextKg)} kg για ${target.sets}×${target.min} επ.`,
          suggestedKg: formatKg(nextKg),
          suggestedSr: `${target.sets}×${target.min}`,
        };
      }
      const nextRep = prevReps.minRep < target.min ? target.min : Math.min(target.max, prevReps.minRep + 1);
      return {
        action: prevReps.minRep < target.min ? 'hold' : 'build-reps',
        headline: `Κράτα ${formatKg(prevKg)} kg βοήθεια → ${target.sets}×${nextRep} επ.`,
        detail: `Την προηγούμενη φορά έκανες ${formatKg(prevKg)} kg × ${prevReps.label} επ. Κράτα ${formatKg(prevKg)} kg και στόχευσε ${nextRep} επ. σε όλα τα σετ (στις ${target.max} επ. μειώνεις 2,5 kg).`,
        suggestedKg: formatKg(prevKg),
        suggestedSr: `${target.sets}×${nextRep}`,
      };
    }
    if (prevKg !== null) {
      return {
        action: 'build-reps',
        headline: `Κράτα ${formatKg(prevKg)} kg βοήθεια → ${target.sets}×${target.max} επ.`,
        detail: `Την προηγούμενη φορά έκανες ${formatKg(prevKg)} kg βοήθεια. Σημείωσε επαναλήψεις (π.χ. ${target.sets}×${target.max}) — όταν βγουν ${target.max}, κατεβαίνεις στα ${formatKg(Math.max(0, prevKg - stepKg))} kg.`,
        suggestedKg: formatKg(prevKg),
        suggestedSr: `${target.sets}×${target.min}`,
      };
    }
  }

  // Standard weighted exercise (Double Progression)
  if (prevKg !== null && prevKg > 0) {
    if (prevReps) {
      // Hit top of rep range across all sets -> raise weight!
      if (prevReps.minRep >= target.max && didAllSets) {
        const nextKg = Math.round((prevKg + stepKg) * 10) / 10;
        const resetRep = target.min;
        return {
          action: 'increase',
          headline: `Ανέβασε κιλά → ${formatKg(nextKg)} kg × ${resetRep} επ.`,
          detail: `Την προηγούμενη φορά έκανες ${formatKg(prevKg)} kg × ${prevReps.label} επ. Έπιασες το στόχο (${target.max} επ.) — ανέβασε +${formatKg(stepKg)} kg στα ${formatKg(nextKg)} kg για ${target.sets}×${resetRep} επ.${isKneeCaution ? ' (μόνο αν είσαι χωρίς πόνο στο γόνατο)' : ''}`,
          suggestedKg: formatKg(nextKg),
          suggestedSr: `${target.sets}×${resetRep}`,
        };
      }

      // Hit target reps on some sets, or still within range [min, max)
      if (prevReps.minRep >= target.min) {
        const nextRep = Math.min(target.max, prevReps.minRep + 1);
        const repRangeText = nextRep === target.max ? `${nextRep}` : `${nextRep}–${target.max}`;
        const nextKg = Math.round((prevKg + stepKg) * 10) / 10;
        return {
          action: 'build-reps',
          headline: `Κράτα ${formatKg(prevKg)} kg → στόχος ${repRangeText} επ.`,
          detail: `Την προηγούμενη φορά έκανες ${formatKg(prevKg)} kg × ${prevReps.label} επ. Κράτα ${formatKg(prevKg)} kg και πρόσθεσε επαναλήψεις (${target.sets}×${repRangeText}). Μόλις βγουν ${target.max} επ. σε όλα τα σετ, ανεβάζεις στα ${formatKg(nextKg)} kg.`,
          suggestedKg: formatKg(prevKg),
          suggestedSr: `${target.sets}×${nextRep}`,
        };
      }

      // Below target minimum reps -> hold weight and consolidate
      return {
        action: 'hold',
        headline: `Κράτα ${formatKg(prevKg)} kg → χτίσε ${target.min} επ.`,
        detail: `Την προηγούμενη φορά έκανες ${formatKg(prevKg)} kg × ${prevReps.label} επ. Μείνε στα ${formatKg(prevKg)} kg μέχρι να βγαίνουν σταθερά ${target.sets}×${target.min} επαναλήψεις.`,
        suggestedKg: formatKg(prevKg),
        suggestedSr: `${target.sets}×${target.min}`,
      };
    }

    // Logged kg without reps text
    const nextKg = Math.round((prevKg + stepKg) * 10) / 10;
    return {
      action: 'build-reps',
      headline: `Κράτα ${formatKg(prevKg)} kg → ${target.sets}×${target.max} επ.`,
      detail: `Την προηγούμενη φορά έκανες ${formatKg(prevKg)} kg. Γράψε πόσες επαναλήψεις έβγαλες (π.χ. ${target.sets}×${target.max}) — αν τις βγάλεις άνετα όλες, την επόμενη φορά ανεβάζεις στα ${formatKg(nextKg)} kg.`,
      suggestedKg: formatKg(prevKg),
      suggestedSr: `${target.sets}×${target.min}`,
    };
  }

  // Bodyweight / band exercises (reps only)
  if (prevReps) {
    if (prevReps.minRep >= target.max && didAllSets) {
      const nextRep = prevReps.minRep + 1;
      return {
        action: 'increase',
        headline: `Πρόοδος → ${target.sets}×${nextRep} επ.`,
        detail: `Την προηγούμενη φορά έκανες ${prevReps.label} επ. Έπιασες το πάνω όριο (${target.max}) — δοκίμασε ${target.sets}×${nextRep} επ. ή πιο αργό έλεγχο.`,
        suggestedSr: `${target.sets}×${nextRep}`,
      };
    }
    const nextRep = prevReps.minRep < target.min ? target.min : Math.min(target.max, prevReps.minRep + 1);
    return {
      action: 'build-reps',
      headline: `Στόχος σήμερα → ${target.sets}×${nextRep} επ.`,
      detail: `Την προηγούμενη φορά έκανες ${prevReps.label} επ. Πρόσθεσε +1 επανάληψη ανά σετ (στόχος ${target.sets}×${nextRep}).`,
      suggestedSr: `${target.sets}×${nextRep}`,
    };
  }

  return {
    action: 'build-reps',
    headline: `Στόχος: ${target.sets}×${exercise.reps}`,
    detail: `Σημείωσε κιλά & επαναλήψεις σήμερα για ακριβή πρόταση προόδου στην επόμενη προπόνηση.`,
    suggestedSr: `${target.sets}×${target.min}`,
  };
}
