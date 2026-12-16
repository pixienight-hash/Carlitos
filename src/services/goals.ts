import type { BodyMeasurement, BodyScan, ComputedGoal, GoalStatus, GoalsConfig } from '@/types';
import { formatShortDate, shiftDate, toLocalDateString } from '@/services/dates';
import { getAllEntries } from '@/services/storage';
import { getAllWorkoutLogs } from '@/services/workoutLogs';

const GOALS_KEY = 'carlito_goals';
const MEASUREMENTS_KEY = 'carlito_measurements';
const BODY_SCANS_KEY = 'carlito_body_scans';
export const BODY_SCANS_EVENT = 'carlito:body-scans';

export const INITIAL_MESCAN: BodyScan = {
  weight: 70.8,
  fatPct: 20.7,
  fatKg: 14.7,
  muscleKg: 23.2,
  legR: 5.3,
  legL: 5.1,
};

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

export function getGoalsConfig(): GoalsConfig {
  const today = toLocalDateString(new Date());
  const stored = readJson<Partial<GoalsConfig>>(GOALS_KEY, {});
  if (stored.startDate && /^\d{4}-\d{2}-\d{2}$/.test(stored.startDate)) {
    return { startDate: stored.startDate };
  }
  const initial: GoalsConfig = { startDate: today };
  writeJson(GOALS_KEY, initial);
  return initial;
}

export function saveGoalsConfig(config: GoalsConfig): void {
  writeJson(GOALS_KEY, config);
}

export function getGoalMilestones(startDate: string): {
  month1Date: string;
  month3Date: string;
  month6Date: string;
} {
  return {
    month1Date: shiftDate(startDate, 28),
    month3Date: shiftDate(startDate, 91),
    month6Date: shiftDate(startDate, 182),
  };
}

export function getAllMeasurements(): Record<string, BodyMeasurement> {
  return readJson<Record<string, BodyMeasurement>>(MEASUREMENTS_KEY, {});
}

export function getMeasurement(date: string): BodyMeasurement {
  return getAllMeasurements()[date] ?? {};
}

export function saveMeasurement(date: string, measurement: BodyMeasurement): void {
  const all = getAllMeasurements();
  const cleaned: BodyMeasurement = {};
  if (typeof measurement.waist === 'number' && Number.isFinite(measurement.waist) && measurement.waist > 0) {
    cleaned.waist = Math.round(measurement.waist * 10) / 10;
  }
  if (typeof measurement.glutes === 'number' && Number.isFinite(measurement.glutes) && measurement.glutes > 0) {
    cleaned.glutes = Math.round(measurement.glutes * 10) / 10;
  }
  if (typeof measurement.thigh === 'number' && Number.isFinite(measurement.thigh) && measurement.thigh > 0) {
    cleaned.thigh = Math.round(measurement.thigh * 10) / 10;
  }
  if (cleaned.waist === undefined && cleaned.glutes === undefined && cleaned.thigh === undefined) {
    delete all[date];
  } else {
    all[date] = cleaned;
  }
  writeJson(MEASUREMENTS_KEY, all);
}

function cleanScan(scan: BodyScan): BodyScan {
  const fields: (keyof BodyScan)[] = [
    'weight', 'fatPct', 'fatKg', 'muscleKg', 'legR', 'legL', 'waist', 'glutes', 'thigh',
  ];
  const out: BodyScan = {};
  for (const f of fields) {
    const val = scan[f];
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      out[f] = Math.round(val * 10) / 10;
    }
  }
  return out;
}

export function ensureInitialBodyScan(todayDate: string = toLocalDateString(new Date())): Record<string, BodyScan> {
  const existing = readJson<Record<string, BodyScan>>(BODY_SCANS_KEY, {});
  if (Object.keys(existing).length > 0) return existing;
  const seeded: Record<string, BodyScan> = { [todayDate]: { ...INITIAL_MESCAN } };
  writeJson(BODY_SCANS_KEY, seeded);
  return seeded;
}

export function getAllBodyScans(): Record<string, BodyScan> {
  return ensureInitialBodyScan();
}

export function getBodyScan(date: string): BodyScan {
  return getAllBodyScans()[date] ?? {};
}

export function saveBodyScan(date: string, scan: BodyScan): void {
  const all = getAllBodyScans();
  const cleaned = cleanScan(scan);
  if (Object.keys(cleaned).length === 0) {
    delete all[date];
  } else {
    all[date] = cleaned;
  }
  writeJson(BODY_SCANS_KEY, all);
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent(BODY_SCANS_EVENT));
  }
}

export function getLatestBodyScan(): { date: string; scan: BodyScan } | null {
  const all = getAllBodyScans();
  const dates = Object.keys(all).sort();
  if (dates.length === 0) return null;
  const latestDate = dates[dates.length - 1];
  return { date: latestDate, scan: all[latestDate] };
}

export function getLatestCombinedMetrics(todayDate: string = toLocalDateString(new Date())): {
  latestDate: string | null;
  values: BodyScan;
} {
  const scans = ensureInitialBodyScan(todayDate);
  const measurements = getAllMeasurements();
  const allDates = Array.from(new Set([...Object.keys(scans), ...Object.keys(measurements)])).sort();
  const values: BodyScan = {};
  let latestDate: string | null = null;

  const fields: (keyof BodyScan)[] = [
    'weight', 'fatPct', 'fatKg', 'muscleKg', 'legR', 'legL', 'waist', 'glutes', 'thigh',
  ];

  for (const d of allDates) {
    const s = scans[d];
    const m = measurements[d];
    let touched = false;
    for (const f of fields) {
      const scanVal = s?.[f];
      const measVal = f === 'waist' || f === 'glutes' || f === 'thigh' ? m?.[f] : undefined;
      const picked =
        typeof scanVal === 'number' && Number.isFinite(scanVal) && scanVal > 0
          ? scanVal
          : typeof measVal === 'number' && Number.isFinite(measVal) && measVal > 0
            ? measVal
            : undefined;
      if (picked !== undefined) {
        values[f] = picked;
        touched = true;
      }
    }
    if (touched) latestDate = d;
  }

  return { latestDate, values };
}

export function parseNumericValue(raw: string | undefined): number | null {
  if (!raw) return null;
  const normalized = raw.replace(/,/g, '.');
  const match = /(\d+(?:\.\d+)?)/.exec(normalized);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isFinite(num) && num > 0 ? num : null;
}

/**
 * Parse sets/reps text for handstand hold seconds or hanging-knee-raise reps.
 * Examples: "5×30″" -> 30, "3×12–15" -> 15, "25" -> 25. Unparseable -> null.
 */
export function parseSetsRepsNumber(sr: string | undefined): number | null {
  if (!sr) return null;
  const trimmed = sr.trim();
  if (!trimmed) return null;
  const afterTimes = trimmed.split(/[×x*]/i).pop() ?? trimmed;
  const rangeMatch = /(\d+(?:[.,]\d+)?)\s*[–-]\s*(\d+(?:[.,]\d+)?)/.exec(afterTimes);
  if (rangeMatch) {
    const upper = Number(rangeMatch[2].replace(',', '.'));
    return Number.isFinite(upper) && upper > 0 ? upper : null;
  }
  const singleMatch = /(\d+(?:[.,]\d+)?)/.exec(afterTimes);
  if (!singleMatch) return null;
  const val = Number(singleMatch[1].replace(',', '.'));
  return Number.isFinite(val) && val > 0 ? val : null;
}

export function getSevenDayAverageWeight(endDate: string): number | null {
  const entries = getAllEntries();
  let total = 0;
  let count = 0;
  for (let i = 0; i < 7; i++) {
    const dateStr = shiftDate(endDate, -i);
    const w = entries[dateStr]?.weight;
    if (typeof w === 'number' && Number.isFinite(w) && w > 0) {
      total += w;
      count++;
    }
  }
  return count > 0 ? Math.round((total / count) * 10) / 10 : null;
}

export function getWeeklyKneePainScore(endDate: string): { avgScore: number | null; recordedDays: number } {
  const entries = getAllEntries();
  let total = 0;
  let count = 0;
  for (let i = 0; i < 7; i++) {
    const dateStr = shiftDate(endDate, -i);
    const knee = entries[dateStr]?.knee;
    if (!knee) continue;
    const score = knee === 'good' ? 0 : knee === 'discomfort' ? 2 : 5;
    total += score;
    count++;
  }
  return {
    avgScore: count > 0 ? Math.round((total / count) * 10) / 10 : null,
    recordedDays: count,
  };
}

function daysBetween(startDate: string, endDate: string): number {
  const [sy, sm, sd] = startDate.split('-').map(Number);
  const [ey, em, ed] = endDate.split('-').map(Number);
  const s = Date.UTC(sy, sm - 1, sd);
  const e = Date.UTC(ey, em - 1, ed);
  return Math.round((e - s) / 86400000);
}

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function statusLabel(status: GoalStatus): string {
  switch (status) {
    case 'on-track':
      return 'Στην πορεία';
    case 'behind':
      return 'Πίσω';
    default:
      return 'Δεν υπάρχουν δεδομένα';
  }
}

function evaluateProgress(
  startVal: number,
  currentVal: number | null,
  target1mVal: number,
  target3mVal: number,
  elapsedDays: number,
  lowerIsBetter = false,
): { progress: number; status: GoalStatus } {
  if (currentVal === null) return { progress: 0, status: 'no-data' };

  const totalSpan = lowerIsBetter ? startVal - target3mVal : target3mVal - startVal;
  const achieved = lowerIsBetter ? startVal - currentVal : currentVal - startVal;
  const progress = totalSpan > 0 ? clampPct((achieved / totalSpan) * 100) : 0;

  if (elapsedDays <= 7) {
    const regressed = lowerIsBetter ? currentVal > startVal + 1.5 : currentVal < startVal - 1.5;
    return { progress, status: regressed ? 'behind' : 'on-track' };
  }

  let expectedVal: number;
  if (elapsedDays <= 28) {
    const t = Math.max(0, Math.min(1, elapsedDays / 28));
    expectedVal = startVal + (target1mVal - startVal) * t;
  } else {
    const t = Math.max(0, Math.min(1, (elapsedDays - 28) / (91 - 28)));
    expectedVal = target1mVal + (target3mVal - target1mVal) * t;
  }

  const expectedAchieved = lowerIsBetter ? startVal - expectedVal : expectedVal - startVal;
  const expectedPct = totalSpan > 0 ? clampPct((expectedAchieved / totalSpan) * 100) : 0;

  return {
    progress,
    status: progress + 12 >= expectedPct ? 'on-track' : 'behind',
  };
}

function formatNum(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
}

function roundHalf(n: number): string {
  const rounded = Math.round(n * 2) / 2;
  return formatNum(rounded);
}

interface StaticExerciseSpec {
  id: string;
  title: string;
  exerciseIds: string[];
  startNum: number;
  startLabel: string;
  target1mNum: number;
  target1mLabel: string;
  target3mNum: number;
  target3mLabel: string;
  target6mLabel: string;
  lowerIsBetter?: boolean;
  parseFrom?: 'kg' | 'sr-seconds' | 'sr-reps';
  note?: string;
}

const STATIC_EXERCISE_SPECS: StaticExerciseSpec[] = [
  {
    id: 'hip-thrust',
    title: 'Hip Thrust',
    exerciseIds: ['mon-hip-thrust'],
    startNum: 55,
    startLabel: '55 kg',
    target1mNum: 60,
    target1mLabel: '60–62.5 kg',
    target3mNum: 72.5,
    target3mLabel: '72.5–80 kg',
    target6mLabel: '80–90 kg',
  },
  {
    id: 'rdl',
    title: 'Romanian Deadlift (RDL)',
    exerciseIds: ['mon-rdl'],
    startNum: 45,
    startLabel: '45 kg',
    target1mNum: 50,
    target1mLabel: '50 kg',
    target3mNum: 62.5,
    target3mLabel: '62.5–70 kg',
    target6mLabel: '70–80 kg',
  },
  {
    id: 'deadlift',
    title: 'Deadlift',
    exerciseIds: ['fri-deadlift'],
    startNum: 65,
    startLabel: '65 kg',
    target1mNum: 70,
    target1mLabel: '70 kg',
    target3mNum: 82.5,
    target3mLabel: '82.5–90 kg',
    target6mLabel: '90–100 kg',
  },
  {
    id: 'leg-press',
    title: 'Leg Press',
    exerciseIds: ['mon-leg-press'],
    startNum: 40,
    startLabel: '40 kg',
    target1mNum: 50,
    target1mLabel: '50 kg',
    target3mNum: 70,
    target3mLabel: '70–80 kg',
    target6mLabel: '80–100 kg',
    note: 'Μόνο αν δεν υπάρχει πόνος στο γόνατο.',
  },
  {
    id: 'kickback',
    title: 'Cable Kickback',
    exerciseIds: ['mon-cable-kickback', 'tue-cable-kickback'],
    startNum: 12,
    startLabel: '12 kg',
    target1mNum: 14,
    target1mLabel: '14 kg',
    target3mNum: 17.5,
    target3mLabel: '17.5–20 kg',
    target6mLabel: '20–22.5 kg',
  },
  {
    id: 'assisted-pull-up',
    title: 'Assisted Pull-up (βοήθεια)',
    exerciseIds: ['wed-assisted-pull-up', 'thu-assisted-pull-up'],
    startNum: 21,
    startLabel: '21 kg',
    target1mNum: 19,
    target1mLabel: '17.5–19 kg',
    target3mNum: 12,
    target3mLabel: '9–12 kg (6–8 επαν.)',
    target6mLabel: '0–5 kg βοήθεια',
    lowerIsBetter: true,
    note: 'Χαμηλότερο βάρος βοήθειας = μεγαλύτερη πρόοδος. Πρώτη αυστηρή έλξη αναμένεται μήνα 4–6.',
  },
  {
    id: 'seated-row',
    title: 'Seated Row',
    exerciseIds: ['wed-seated-row', 'thu-seated-row'],
    startNum: 27.5,
    startLabel: '25–30 kg',
    target1mNum: 30,
    target1mLabel: '30–32.5 kg',
    target3mNum: 40,
    target3mLabel: '40 kg',
    target6mLabel: '40–45 kg',
  },
  {
    id: 'lat-pulldown',
    title: 'Lat Pulldown',
    exerciseIds: ['wed-lat-pulldown', 'thu-lat-pulldown'],
    startNum: 32.5,
    startLabel: '30–35 kg',
    target1mNum: 35,
    target1mLabel: '35–37.5 kg',
    target3mNum: 45,
    target3mLabel: '45 kg',
    target6mLabel: '45–50 kg',
  },
  {
    id: 'pallof-press',
    title: 'Pallof Press',
    exerciseIds: ['fri-pallof-press'],
    startNum: 10,
    startLabel: '10 kg',
    target1mNum: 12.5,
    target1mLabel: '12.5 kg',
    target3mNum: 15,
    target3mLabel: '15–17.5 kg',
    target6mLabel: '17.5–20 kg',
  },
  {
    id: 'wall-handstand',
    title: 'Wall Handstand',
    exerciseIds: ['thu-wall-handstand'],
    startNum: 20,
    startLabel: '5×20″',
    target1mNum: 30,
    target1mLabel: '5×30″',
    target3mNum: 45,
    target3mLabel: '5×45–60″',
    target6mLabel: '5×45–60″',
    parseFrom: 'sr-seconds',
  },
  {
    id: 'hanging-knee-raise',
    title: 'Hanging Knee Raise',
    exerciseIds: ['mon-hanging-knee-raise'],
    startNum: 11,
    startLabel: '3×10–12',
    target1mNum: 13,
    target1mLabel: '3×12–15',
    target3mNum: 17,
    target3mLabel: '3×15–20',
    target6mLabel: '3×20',
    parseFrom: 'sr-reps',
  },
];

interface DynamicExerciseSpec {
  id: string;
  title: string;
  exerciseIds: string[];
}

const DYNAMIC_EXERCISE_SPECS: DynamicExerciseSpec[] = [
  { id: 'overhead-press', title: 'Overhead Press', exerciseIds: ['wed-overhead-press'] },
  { id: 'leg-curl', title: 'Leg Curl', exerciseIds: ['fri-leg-curl'] },
  { id: 'abduction', title: 'Hip Abduction', exerciseIds: ['mon-hip-abduction', 'tue-hip-abduction'] },
];

export interface BodyCompositionRow {
  id: string;
  title: string;
  currentLabel: string;
  target1m: string;
  target3m: string;
  target6m: string;
}

export function computeAllGoals(todayDate: string = toLocalDateString(new Date())): {
  config: GoalsConfig;
  milestones: { month1Date: string; month3Date: string; month6Date: string };
  goals: ComputedGoal[];
  measurementGoals: ComputedGoal[];
  exerciseGoals: ComputedGoal[];
  kneeGoals: ComputedGoal[];
  bodyCompositionRows: BodyCompositionRow[];
  latestScan: { date: string; scan: BodyScan } | null;
  allScans: { date: string; scan: BodyScan }[];
} {
  const config = getGoalsConfig();
  const milestones = getGoalMilestones(config.startDate);
  const elapsedDays = Math.max(0, daysBetween(config.startDate, todayDate));
  const afterWeek2Date = shiftDate(config.startDate, 14);

  // Body scans
  const scansMap = ensureInitialBodyScan(todayDate);
  const scanDates = Object.keys(scansMap).sort();
  const allScans = scanDates.map((d) => ({ date: d, scan: scansMap[d] }));
  const firstScan = allScans[0]?.scan ?? null;
  const latestScan = allScans.length > 0 ? allScans[allScans.length - 1] : null;

  // 1. Weight goal
  const avgWeight = getSevenDayAverageWeight(todayDate);
  const weightEval = evaluateProgress(69, avgWeight, 67.5, 65, elapsedDays, true);
  const weightGoal: ComputedGoal = {
    id: 'weight',
    title: 'Βάρος (μ.ό. 7 ημερών)',
    category: 'weight',
    startLabel: '69 kg',
    currentLabel: avgWeight !== null ? `${avgWeight.toFixed(1)} kg` : '–',
    target1mLabel: '67–67.5 kg',
    target3mLabel: '64–65 kg',
    target6mLabel: '65.5–67.5 kg',
    progress: weightEval.progress,
    status: weightEval.status,
    statusLabel: statusLabel(weightEval.status),
    note: 'Με λιγότερες μέρες ποδηλάτου ο ρυθμός μπορεί να είναι 0,3–0,4 kg/εβδ., που είναι απολύτως εντάξει.',
  };

  // 2. Body measurements (combine carlito_measurements + optional waist/glutes/thigh from scans)
  const measurements = getAllMeasurements();
  const mDates = Array.from(new Set([...Object.keys(measurements), ...scanDates])).sort();

  const firstAndLatest = (field: keyof BodyMeasurement): { first: number | null; latest: number | null; firstDate?: string } => {
    let first: number | null = null;
    let firstDate: string | undefined;
    let latest: number | null = null;
    for (const d of mDates) {
      const val = measurements[d]?.[field] ?? scansMap[d]?.[field];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        if (first === null) {
          first = val;
          firstDate = d;
        }
        latest = val;
      }
    }
    return { first, latest, firstDate };
  };

  const waistData = firstAndLatest('waist');
  const waistEval =
    waistData.first !== null && waistData.latest !== null
      ? evaluateProgress(waistData.first, waistData.latest, waistData.first - 1.5, waistData.first - 3, elapsedDays, true)
      : { progress: 0, status: 'no-data' as GoalStatus };
  const waistGoal: ComputedGoal = {
    id: 'waist',
    title: 'Μέση (cm)',
    category: 'measurement',
    startLabel: waistData.first !== null ? `${formatNum(waistData.first)} cm (${formatShortDate(waistData.firstDate!)})` : '–',
    currentLabel: waistData.latest !== null ? `${formatNum(waistData.latest)} cm` : '–',
    target1mLabel:
      waistData.first !== null
        ? `${formatNum(Math.round((waistData.first - 3) * 10) / 10)}–${formatNum(Math.round((waistData.first - 1.5) * 10) / 10)} cm`
        : '−1.5 έως −3 cm',
    target3mLabel:
      waistData.first !== null
        ? `${formatNum(Math.round((waistData.first - 5) * 10) / 10)}–${formatNum(Math.round((waistData.first - 3) * 10) / 10)} cm`
        : '−3 έως −5 cm',
    target6mLabel:
      waistData.first !== null
        ? `${formatNum(Math.round((waistData.first - 7) * 10) / 10)}–${formatNum(Math.round((waistData.first - 4) * 10) / 10)} cm`
        : '−4 έως −7 cm',
    progress: waistEval.progress,
    status: waistEval.status,
    statusLabel: statusLabel(waistEval.status),
  };

  const glutesData = firstAndLatest('glutes');
  let glutesStatus: GoalStatus = 'no-data';
  let glutesProgress = 0;
  if (glutesData.first !== null && glutesData.latest !== null) {
    const diff = glutesData.latest - glutesData.first;
    glutesStatus = diff >= -0.5 ? 'on-track' : 'behind';
    glutesProgress = diff >= 1 ? 100 : diff >= 0 ? 50 + clampPct(diff * 50) : clampPct(50 + diff * 25);
  }
  const glutesGoal: ComputedGoal = {
    id: 'glutes',
    title: 'Γλουτοί (cm)',
    category: 'measurement',
    startLabel: glutesData.first !== null ? `${formatNum(glutesData.first)} cm` : '–',
    currentLabel: glutesData.latest !== null ? `${formatNum(glutesData.latest)} cm` : '–',
    target1mLabel: glutesData.first !== null ? `~${formatNum(glutesData.first)} cm (σταθερό)` : 'Σταθερό',
    target3mLabel:
      glutesData.first !== null
        ? `${formatNum(glutesData.first)}–${formatNum(Math.round((glutesData.first + 2) * 10) / 10)} cm`
        : 'Σταθερό έως +1–2 cm',
    target6mLabel:
      glutesData.first !== null
        ? `${formatNum(glutesData.first)}–${formatNum(Math.round((glutesData.first + 2.5) * 10) / 10)} cm`
        : 'Σταθερό έως +1–2.5 cm',
    progress: glutesProgress,
    status: glutesStatus,
    statusLabel: statusLabel(glutesStatus),
  };

  const thighData = firstAndLatest('thigh');
  let thighStatus: GoalStatus = 'no-data';
  let thighProgress = 0;
  if (thighData.first !== null && thighData.latest !== null) {
    const diff = thighData.latest - thighData.first;
    thighStatus = diff <= 0.5 ? 'on-track' : 'behind';
    thighProgress = diff <= -1 ? 100 : diff <= 0 ? 50 + clampPct(Math.abs(diff) * 50) : clampPct(50 - diff * 25);
  }
  const thighGoal: ComputedGoal = {
    id: 'thigh',
    title: 'Μηρός (cm)',
    category: 'measurement',
    startLabel: thighData.first !== null ? `${formatNum(thighData.first)} cm` : '–',
    currentLabel: thighData.latest !== null ? `${formatNum(thighData.latest)} cm` : '–',
    target1mLabel: thighData.first !== null ? `~${formatNum(thighData.first)} cm (σταθερό)` : 'Σταθερό',
    target3mLabel:
      thighData.first !== null
        ? `${formatNum(Math.round((thighData.first - 1) * 10) / 10)}–${formatNum(thighData.first)} cm`
        : 'Σταθερό έως −1 cm',
    target6mLabel:
      thighData.first !== null
        ? `${formatNum(Math.round((thighData.first - 1.5) * 10) / 10)}–${formatNum(thighData.first)} cm`
        : 'Σταθερό έως −1.5 cm',
    progress: thighProgress,
    status: thighStatus,
    statusLabel: statusLabel(thighStatus),
  };

  const measurementGoals = [waistGoal, glutesGoal, thighGoal];

  // Body composition card rows (1 / 3 / 6 months)
  const latestS = latestScan?.scan;
  const waistDelta =
    waistData.first !== null && waistData.latest !== null
      ? Math.round((waistData.latest - waistData.first) * 10) / 10
      : null;
  const bodyCompositionRows: BodyCompositionRow[] = [
    {
      id: 'bc-weight',
      title: 'Βάρος',
      currentLabel: latestS?.weight !== undefined ? `${formatNum(latestS.weight)} kg` : '–',
      target1m: '69–69.5 kg',
      target3m: '66–67 kg',
      target6m: '65.5–67.5 kg',
    },
    {
      id: 'bc-fat-pct',
      title: 'Λίπος %',
      currentLabel: latestS?.fatPct !== undefined ? `${formatNum(latestS.fatPct)}%` : '–',
      target1m: '18.8–19.5%',
      target3m: '16–17%',
      target6m: '15–17%',
    },
    {
      id: 'bc-fat-kg',
      title: 'Μάζα λίπους',
      currentLabel: latestS?.fatKg !== undefined ? `${formatNum(latestS.fatKg)} kg` : '–',
      target1m: '13–13.5 kg',
      target3m: '10.5–11.5 kg',
      target6m: '10–11.5 kg',
    },
    {
      id: 'bc-muscle-kg',
      title: 'Μυϊκή μάζα',
      currentLabel: latestS?.muscleKg !== undefined ? `${formatNum(latestS.muscleKg)} kg` : '–',
      target1m: '23.1–23.4 kg',
      target3m: '23.4–23.9 kg',
      target6m: '23.7–24.4 kg',
    },
    {
      id: 'bc-waist-change',
      title: 'Μεταβολή μέσης',
      currentLabel:
        waistDelta !== null
          ? `${waistDelta > 0 ? '+' : ''}${formatNum(waistDelta)} cm`
          : firstScan?.waist !== undefined
            ? '0 cm'
            : '–',
      target1m: '−1.5 έως −3 cm',
      target3m: '−3 έως −5 cm',
      target6m: '−4 έως −7 cm',
    },
  ];

  // 3. Exercises
  const workoutLogs = getAllWorkoutLogs();
  const logDates = Object.keys(workoutLogs).sort();

  const findBestExerciseValue = (
    exerciseIds: string[],
    lowerIsBetter: boolean,
    parseFrom: 'kg' | 'sr-seconds' | 'sr-reps',
  ): number | null => {
    let best: number | null = null;
    for (const d of logDates) {
      const day = workoutLogs[d];
      for (const exId of exerciseIds) {
        const log = day?.[exId];
        if (!log) continue;
        const val = parseFrom === 'kg' ? parseNumericValue(log.kg) : parseSetsRepsNumber(log.sr);
        if (val === null) continue;
        if (best === null) {
          best = val;
        } else if (lowerIsBetter ? val < best : val > best) {
          best = val;
        }
      }
    }
    return best;
  };

  const exerciseGoals: ComputedGoal[] = STATIC_EXERCISE_SPECS.map((spec) => {
    const parseFrom = spec.parseFrom ?? 'kg';
    const best = findBestExerciseValue(spec.exerciseIds, !!spec.lowerIsBetter, parseFrom);
    const ev = evaluateProgress(
      spec.startNum,
      best,
      spec.target1mNum,
      spec.target3mNum,
      elapsedDays,
      !!spec.lowerIsBetter,
    );

    let currentLabel = '–';
    if (best !== null) {
      if (parseFrom === 'sr-seconds') currentLabel = `${formatNum(best)}″`;
      else if (parseFrom === 'sr-reps') currentLabel = `${formatNum(best)} επαν.`;
      else currentLabel = `${formatNum(best)} kg`;
    }

    return {
      id: spec.id,
      title: spec.title,
      category: 'exercise',
      startLabel: spec.startLabel,
      currentLabel,
      target1mLabel: spec.target1mLabel,
      target3mLabel: spec.target3mLabel,
      target6mLabel: spec.target6mLabel,
      progress: ev.progress,
      status: ev.status,
      statusLabel: statusLabel(ev.status),
      note: spec.note,
    };
  });

  // Dynamic baseline exercises (overhead-press, leg-curl, abduction)
  for (const spec of DYNAMIC_EXERCISE_SPECS) {
    let baseline: number | null = null;
    let baselineDate: string | undefined;
    for (const d of logDates) {
      if (d < afterWeek2Date) continue;
      for (const exId of spec.exerciseIds) {
        const val = parseNumericValue(workoutLogs[d]?.[exId]?.kg);
        if (val !== null) {
          baseline = val;
          baselineDate = d;
          break;
        }
      }
      if (baseline !== null) break;
    }

    const best = findBestExerciseValue(spec.exerciseIds, false, 'kg');

    if (baseline === null) {
      const status: GoalStatus = best !== null ? 'on-track' : 'no-data';
      exerciseGoals.push({
        id: spec.id,
        title: spec.title,
        category: 'exercise',
        startLabel: 'Μετά τη 2η εβδ.',
        currentLabel: best !== null ? `${formatNum(best)} kg` : '–',
        target1mLabel: '+8–10%',
        target3mLabel: '+25–30%',
        target6mLabel: '+35–45%',
        progress: 0,
        status,
        statusLabel: statusLabel(status),
        note: 'Βάση = 1η καταγραφή μετά τη 2η εβδομάδα.',
      });
    } else {
      const t1Low = roundHalf(baseline * 1.08);
      const t1High = roundHalf(baseline * 1.1);
      const t3Low = roundHalf(baseline * 1.25);
      const t3High = roundHalf(baseline * 1.3);
      const t6Low = roundHalf(baseline * 1.35);
      const t6High = roundHalf(baseline * 1.45);
      const ev = evaluateProgress(baseline, best, baseline * 1.08, baseline * 1.25, elapsedDays, false);
      exerciseGoals.push({
        id: spec.id,
        title: spec.title,
        category: 'exercise',
        startLabel: `${formatNum(baseline)} kg (${formatShortDate(baselineDate!)})`,
        currentLabel: best !== null ? `${formatNum(best)} kg` : '–',
        target1mLabel: t1Low === t1High ? `${t1Low} kg` : `${t1Low}–${t1High} kg`,
        target3mLabel: t3Low === t3High ? `${t3Low} kg` : `${t3Low}–${t3High} kg`,
        target6mLabel: t6Low === t6High ? `${t6Low} kg` : `${t6Low}–${t6High} kg`,
        progress: ev.progress,
        status: ev.status,
        statusLabel: statusLabel(ev.status),
      });
    }
  }

  // 4. Knee goals
  const weeklyKnee = getWeeklyKneePainScore(todayDate);
  const kneePainStatus: GoalStatus =
    weeklyKnee.avgScore === null ? 'no-data' : weeklyKnee.avgScore <= 2 ? 'on-track' : 'behind';
  const kneePainProgress =
    weeklyKnee.avgScore === null ? 0 : weeklyKnee.avgScore <= 2 ? 100 : clampPct(100 - (weeklyKnee.avgScore - 2) * 30);

  const isoBestSec = findBestExerciseValue(['fri-isometric-leg-press'], false, 'sr-seconds');
  const isoPainFree = weeklyKnee.avgScore === null || weeklyKnee.avgScore <= 2;
  const isoStatus: GoalStatus =
    isoBestSec === null
      ? 'no-data'
      : (isoBestSec >= 40 && isoPainFree) || elapsedDays <= 14
        ? 'on-track'
        : isoBestSec >= 30 && isoPainFree
          ? 'on-track'
          : 'behind';
  const isoProgress = isoBestSec === null ? 0 : clampPct((isoBestSec / 40) * 100);

  const kneeGoals: ComputedGoal[] = [
    {
      id: 'knee-weekly-pain',
      title: 'Εβδομαδιαίος μέσος όρος πόνου γόνατος',
      category: 'knee',
      startLabel: 'Ημερήσια παρακολούθηση',
      currentLabel: weeklyKnee.avgScore !== null ? `${formatNum(weeklyKnee.avgScore)}/10` : '–',
      target1mLabel: '≤ 2/10',
      target3mLabel: '≤ 2/10',
      target6mLabel: '≤ 1/10',
      progress: kneePainProgress,
      status: kneePainStatus,
      statusLabel: statusLabel(kneePainStatus),
      note: 'Υπολογίζεται από την ημερήσια κατάσταση γόνατος των τελευταίων 7 ημερών.',
    },
    {
      id: 'knee-isometric-leg-press',
      title: 'Isometric Leg Press (χωρίς πόνο)',
      category: 'knee',
      startLabel: '3×30–40″',
      currentLabel: isoBestSec !== null ? `3×${formatNum(isoBestSec)}″` : '–',
      target1mLabel: '3×40″ χωρίς πόνο',
      target3mLabel: '3×40″ σταθερά',
      target6mLabel: 'Ελεύθερο εύρος χωρίς πόνο',
      progress: isoProgress,
      status: isoStatus,
      statusLabel: statusLabel(isoStatus),
    },
  ];

  return {
    config,
    milestones,
    goals: [weightGoal, ...measurementGoals, ...exerciseGoals, ...kneeGoals],
    measurementGoals,
    exerciseGoals,
    kneeGoals,
    bodyCompositionRows,
    latestScan,
    allScans,
  };
}
