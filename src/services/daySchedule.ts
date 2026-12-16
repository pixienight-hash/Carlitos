import type { Exercise, Workout } from '@/types';
import { dayLabelsFull, dayOfDate, getWorkoutById, getWorkoutForDate } from '@/data/workouts';

const CHOICES_KEY = 'carlito_day_choices';
const PLAN_KEY = 'carlito_day_plan';

export const CUSTOM_WORKOUT_ID = 'custom';
export const REST_DAY_ID = 'rest';
export const CARDIO_ONLY_ID = 'cardio-only';

export interface CustomWorkoutDraft {
  name: string;
  exercises: Exercise[];
}

export interface DayChoice {
  workoutId?: string;
  custom?: CustomWorkoutDraft;
}

type DayChoices = Record<string, DayChoice>;
type DayPlans = Record<string, string>;

function readMap<T>(key: string): Record<string, T> {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, T>) : {};
  } catch {
    return {};
  }
}

function writeMap<T>(key: string, map: Record<string, T>): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // storage unavailable or full
  }
}

export function getDayChoice(date: string): DayChoice | null {
  return readMap<DayChoice>(CHOICES_KEY)[date] ?? null;
}

export function saveDayChoice(date: string, choice: DayChoice | null): void {
  const choices: DayChoices = readMap<DayChoice>(CHOICES_KEY);
  if (choice) {
    choices[date] = choice;
    const plans: DayPlans = readMap<string>(PLAN_KEY);
    delete plans[date];
    writeMap(PLAN_KEY, plans);
  } else {
    delete choices[date];
  }
  writeMap(CHOICES_KEY, choices);
}

export function getDayPlan(date: string): string | null {
  return readMap<string>(PLAN_KEY)[date] ?? null;
}

export function setDayPlan(date: string, value: string): void {
  const plans: DayPlans = readMap<string>(PLAN_KEY);
  plans[date] = value;
  writeMap(PLAN_KEY, plans);
}

export function resetDayWorkout(date: string): void {
  const plans: DayPlans = readMap<string>(PLAN_KEY);
  delete plans[date];
  writeMap(PLAN_KEY, plans);
  saveDayChoice(date, null);
}

export function hasDayWorkoutOverride(date: string): boolean {
  return getDayPlan(date) !== null || getDayChoice(date) !== null;
}

function buildSpecialWorkout(date: string, kind: 'rest' | 'cardio'): Workout {
  const day = dayOfDate(date);
  const base = { day, dayEl: dayLabelsFull[day] };
  if (kind === 'rest') {
    return { ...base, id: REST_DAY_ID, type: 'rest', name: 'REST', nameEl: 'Ανάπαυση', category: 'recovery' };
  }
  return { ...base, id: CARDIO_ONLY_ID, type: 'cardio', name: 'CARDIO ONLY', nameEl: 'Μόνο cardio', category: 'cycling' };
}

function buildCustomWorkout(date: string, draft: CustomWorkoutDraft): Workout {
  const day = dayOfDate(date);
  return {
    id: CUSTOM_WORKOUT_ID,
    day,
    dayEl: dayLabelsFull[day],
    type: 'custom',
    name: draft.name,
    nameEl: draft.name,
    category: 'strength',
    exercises: draft.exercises,
  };
}

export function resolveDayWorkout(date: string): Workout | undefined {
  const plan = getDayPlan(date);
  if (plan === REST_DAY_ID) return buildSpecialWorkout(date, 'rest');
  if (plan === CARDIO_ONLY_ID) return buildSpecialWorkout(date, 'cardio');
  const plannedWorkout = plan ? getWorkoutById(plan) : undefined;
  if (plannedWorkout) return plannedWorkout;

  const choice = getDayChoice(date);
  if (choice?.custom) return buildCustomWorkout(date, choice.custom);
  if (choice?.workoutId) return getWorkoutById(choice.workoutId);
  return getWorkoutForDate(date);
}

export function resolveWorkout(workoutId: string, date: string): Workout | undefined {
  if (workoutId === REST_DAY_ID) return buildSpecialWorkout(date, 'rest');
  if (workoutId === CARDIO_ONLY_ID) return buildSpecialWorkout(date, 'cardio');
  if (workoutId !== CUSTOM_WORKOUT_ID) return getWorkoutById(workoutId);
  const custom = getDayChoice(date)?.custom;
  return custom ? buildCustomWorkout(date, custom) : undefined;
}
