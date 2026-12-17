import { DEFAULT_FOODS } from '@/data/nutritionDefaults';
import { moodScores } from '@/data/constants';
import { calculateDailyScore } from '@/services/analytics';
import { getAllCardioDays, CARDIO_SESSION_OPTIONS } from '@/services/cardioLogs';
import { formatShortDate, getDayOfWeekIndex, shiftDate, toLocalDateString } from '@/services/dates';
import { getDayPlan, resolveDayWorkout } from '@/services/daySchedule';
import { computeAllGoals, getAllBodyScans, getAllMeasurements } from '@/services/goals';
import {
  autoTemplateId,
  eatenMacros,
  foodName,
  formatAmount,
  loadAllMealLogs,
  loadPlan,
  mealMacros,
  sumMacros,
} from '@/services/mealPlan';
import { collectLocalState } from '@/services/backup';
import { getAllEntries } from '@/services/storage';
import { getAllWorkoutLogs } from '@/services/workoutLogs';
import type { BodyMeasurement, BodyScan, CardioDay, DailyEntry, DayMealLog, Meal, Workout } from '@/types';

export type ExportRange =
  | { mode: 'month'; yearMonth: string }
  | { mode: 'week'; weekStart: string }
  | { mode: 'last7' };

export interface ExportPart {
  index: number;
  total: number;
  title: string;
  text: string;
}

export interface WeekOption {
  weekStart: string;
  weekEnd: string;
  label: string;
}

const SHORT_WEEKDAYS_SUN_FIRST = ['Κυ', 'Δε', 'Τρ', 'Τε', 'Πε', 'Πα', 'Σα'];
const GREEK_MONTHS = [
  'Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος',
  'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος',
];
const MEDAL_LABELS: Record<string, string> = {
  gold: 'χρυσό',
  silver: 'ασημί',
  bronze: 'χάλκινο',
  none: 'όχι',
};

const MAX_SUMMARY_CHARS = 1500;
const MAX_DAY_LINE_CHARS = 220;
const MAX_PART_CHARS = 6000;

function shortDayCode(dateStr: string): string {
  return SHORT_WEEKDAYS_SUN_FIRST[getDayOfWeekIndex(dateStr)] ?? '';
}

export function getMondayOfWeek(dateStr: string): string {
  const dow = getDayOfWeekIndex(dateStr); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  return shiftDate(dateStr, diffToMonday);
}

function listDatesForRange(range: ExportRange, todayStr: string): string[] {
  if (range.mode === 'last7') {
    const list: string[] = [];
    for (let i = 6; i >= 0; i--) list.push(shiftDate(todayStr, -i));
    return list;
  }
  if (range.mode === 'week') {
    const list: string[] = [];
    for (let i = 0; i < 7; i++) {
      const ds = shiftDate(range.weekStart, i);
      if (ds <= todayStr || hasAnyStoredDataForDate(ds)) {
        list.push(ds);
      }
    }
    return list;
  }
  const [y, m] = range.yearMonth.split('-').map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) return [];
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const list: string[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const ds = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (ds <= todayStr || hasAnyStoredDataForDate(ds)) {
      list.push(ds);
    }
  }
  return list;
}

function hasMeasurementData(m?: BodyMeasurement): boolean {
  if (!m) return false;
  return m.waist !== undefined || m.glutes !== undefined || m.thigh !== undefined;
}

function hasScanData(s?: BodyScan): boolean {
  if (!s) return false;
  return Object.values(s).some((v) => typeof v === 'number' && Number.isFinite(v) && v > 0);
}

function hasAnyStoredDataForDate(date: string): boolean {
  const entry = getAllEntries()[date];
  const wLogs = getAllWorkoutLogs()[date];
  const cardio = getAllCardioDays()[date];
  const meal = loadAllMealLogs()[date];
  const meas = getAllMeasurements()[date];
  const scan = getAllBodyScans()[date];
  return (
    hasEntryData(entry) ||
    hasWorkoutLogData(wLogs) ||
    hasCardioData(cardio) ||
    hasMealData(meal) ||
    hasMeasurementData(meas) ||
    hasScanData(scan)
  );
}

function hasEntryData(e?: DailyEntry): boolean {
  if (!e) return false;
  return (
    e.mood !== null ||
    e.nutrition !== null ||
    e.exercise !== null ||
    e.protein ||
    e.magnesium ||
    e.creatine ||
    e.water > 0 ||
    e.germanNews ||
    e.germanApp ||
    e.germanReading ||
    e.skincareFace ||
    e.skincareBody ||
    e.teeth ||
    e.knee !== null ||
    e.cycleDay !== null ||
    e.bowel !== null ||
    e.headache !== null ||
    (typeof e.weight === 'number' && Number.isFinite(e.weight) && e.weight > 0) ||
    e.notes.trim().length > 0 ||
    e.moodNote.trim().length > 0
  );
}

function hasWorkoutLogData(logs?: Record<string, { kg: string; sr: string; note: string; done: boolean; setsDone?: number }>): boolean {
  if (!logs) return false;
  return Object.values(logs).some(
    (l) => l.done || (l.setsDone ?? 0) > 0 || l.kg.trim() !== '' || l.sr.trim() !== '' || l.note.trim() !== '',
  );
}

function hasCardioData(c?: CardioDay): boolean {
  if (!c) return false;
  return c.commute || c.sessions.length > 0 || (typeof c.steps === 'number' && c.steps > 0);
}

function hasMealData(m?: DayMealLog): boolean {
  if (!m) return false;
  return (
    m.synced !== undefined ||
    m.meals !== undefined ||
    m.template !== undefined ||
    Boolean(m.freeText && m.freeText.trim()) ||
    Object.values(m.eaten ?? {}).some(Boolean)
  );
}

function shortenExerciseId(id: string): string {
  return id.replace(/^(mon|tue|wed|thu|fri|sat|sun)-/, '');
}

function shortenWorkoutName(workout?: Workout): string {
  if (!workout) return '';
  return workout.nameEl.replace(/^ΠΡΟΑΙΡΕΤΙΚΗ\s*—\s*/i, '').trim();
}

function formatSafeNumber(n: number, decimals = 1): string {
  if (!Number.isFinite(n)) return '–';
  return decimals === 0 ? String(Math.round(n)) : n.toFixed(decimals).replace(/\.0$/, '');
}

function formatRangeTitle(range: ExportRange): string {
  if (range.mode === 'last7') return 'Τελευταίες 7 ημέρες';
  if (range.mode === 'week') {
    const end = shiftDate(range.weekStart, 6);
    return `Εβδομάδα ${formatShortDate(range.weekStart)}–${formatShortDate(end)}/${end.slice(0, 4)}`;
  }
  const [y, m] = range.yearMonth.split('-').map(Number);
  const name = GREEK_MONTHS[(m ?? 1) - 1] ?? range.yearMonth;
  return `${name} ${y}`;
}

function collectAllKnownDates(todayStr: string): string[] {
  const dates = new Set<string>([todayStr]);
  for (const d of Object.keys(getAllEntries())) dates.add(d);
  for (const d of Object.keys(getAllWorkoutLogs())) dates.add(d);
  for (const d of Object.keys(getAllCardioDays())) dates.add(d);
  for (const d of Object.keys(loadAllMealLogs())) dates.add(d);
  for (const d of Object.keys(getAllMeasurements())) dates.add(d);
  for (const d of Object.keys(getAllBodyScans())) dates.add(d);
  return Array.from(dates).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
}

export function getAvailableExportMonths(todayStr: string = toLocalDateString(new Date())): string[] {
  const months = new Set<string>([todayStr.slice(0, 7)]);
  for (const d of collectAllKnownDates(todayStr)) {
    months.add(d.slice(0, 7));
  }
  return Array.from(months).filter((m) => /^\d{4}-\d{2}$/.test(m)).sort().reverse();
}

export function getAvailableExportWeeks(todayStr: string = toLocalDateString(new Date())): WeekOption[] {
  const currentMonday = getMondayOfWeek(todayStr);
  const weekStarts = new Set<string>([currentMonday, shiftDate(currentMonday, -7)]);
  for (const d of collectAllKnownDates(todayStr)) {
    weekStarts.add(getMondayOfWeek(d));
  }
  return Array.from(weekStarts)
    .sort()
    .reverse()
    .map((weekStart) => {
      const weekEnd = shiftDate(weekStart, 6);
      const isCurrent = weekStart === currentMonday;
      const yearLabel = weekEnd.slice(0, 4);
      const label = `${formatShortDate(weekStart)} – ${formatShortDate(weekEnd)}/${yearLabel}${isCurrent ? ' (Τρέχουσα)' : ''}`;
      return { weekStart, weekEnd, label };
    });
}

function resolveDayMacros(
  date: string,
  mealLog: DayMealLog | undefined,
  planFoods: ReturnType<typeof loadPlan>['foods'],
  planTemplates: ReturnType<typeof loadPlan>['templates'],
): { kcal: number | null; protein: number | null; eatenMeals: Meal[] } {
  if (!mealLog) return { kcal: null, protein: null, eatenMeals: [] };
  const templateId = mealLog.template ?? autoTemplateId(date);
  const meals = mealLog.meals ?? planTemplates[templateId].meals;
  const eatenMap = mealLog.eaten ?? {};
  const eatenMeals = meals.filter((m) => eatenMap[m.id]);

  if (mealLog.synced && Number.isFinite(mealLog.synced.kcal)) {
    return { kcal: mealLog.synced.kcal, protein: mealLog.synced.protein, eatenMeals };
  }
  const eaten = eatenMacros(meals, eatenMap, planFoods);
  if (eaten.kcal > 0) {
    return { kcal: eaten.kcal, protein: eaten.protein, eatenMeals };
  }
  return { kcal: null, protein: null, eatenMeals };
}

function buildCompactDayLine(
  date: string,
  entry: DailyEntry | undefined,
  workout: Workout | undefined,
  hasExerciseLogs: boolean,
  cardio: CardioDay | undefined,
  mealLog: DayMealLog | undefined,
  planFoods: ReturnType<typeof loadPlan>['foods'],
  planTemplates: ReturnType<typeof loadPlan>['templates'],
): string {
  const parts: string[] = [`${date} ${shortDayCode(date)}`];

  const workoutDone = entry?.exercise && entry.exercise !== 'none';
  if (workout && (workout.type !== 'rest' || workoutDone || hasExerciseLogs)) {
    const wName = shortenWorkoutName(workout);
    parts.push(`προπ: ${wName}${workoutDone ? ' ✔' : ''}`);
  }

  if (cardio && (cardio.commute || cardio.sessions.length > 0)) {
    const cardioBits: string[] = [];
    if (cardio.commute) {
      cardioBits.push(`ποδήλατο ${cardio.commuteMin ?? 30}′`);
    }
    for (const s of cardio.sessions) {
      const label = CARDIO_SESSION_OPTIONS.find((o) => o.type === s.type)?.label ?? s.type;
      const shortLabel = label.split('(')[0].trim().toLowerCase();
      cardioBits.push(`${shortLabel} ${s.minutes}′`);
    }
    parts.push(`cardio: ${cardioBits.join(', ')}`);
  }

  if (cardio && typeof cardio.steps === 'number' && Number.isFinite(cardio.steps) && cardio.steps > 0) {
    parts.push(`βήματα ${Math.round(cardio.steps)}`);
  }

  const { kcal, protein } = resolveDayMacros(date, mealLog, planFoods, planTemplates);
  if (kcal !== null && protein !== null) {
    parts.push(`kcal ${Math.round(kcal)} P${Math.round(protein)}`);
  }

  if (entry && entry.water > 0) {
    parts.push(`νερό ${formatSafeNumber(entry.water, 1)}L`);
  }

  if (entry?.mood) {
    parts.push(`διάθεση ${moodScores[entry.mood]}/5`);
  }

  if (entry?.knee) {
    const kneeCode = entry.knee === 'good' ? 0 : entry.knee === 'discomfort' ? 1 : 2;
    parts.push(`γόνατο ${kneeCode}`);
  }

  if (entry?.headache) {
    const hCode = entry.headache === 'none' ? 0 : entry.headache === 'mild' ? 1 : 2;
    parts.push(`πονοκέφαλος ${hCode}`);
  }

  if (entry?.bowel) {
    parts.push(`έντερο ${entry.bowel === 'yes' ? 'ναι' : 'όχι'}`);
  }

  if (entry?.cycleDay !== null && entry?.cycleDay !== undefined) {
    parts.push(`κύκλος ημ.${entry.cycleDay}`);
  }

  if (entry && typeof entry.weight === 'number' && Number.isFinite(entry.weight) && entry.weight > 0) {
    parts.push(`βάρος ${formatSafeNumber(entry.weight, 1)}kg`);
  }

  const line = parts.join(' | ');
  return line.length > MAX_DAY_LINE_CHARS ? line.slice(0, MAX_DAY_LINE_CHARS - 1) + '…' : line;
}

export function generateFeedbackExport(
  range: ExportRange,
  options: { summaryOnly?: boolean; todayDate?: string } = {},
): { parts: ExportPart[]; fullText: string; summaryText: string } {
  const todayStr = options.todayDate ?? toLocalDateString(new Date());
  const dates = listDatesForRange(range, todayStr);
  const allEntries = getAllEntries();
  const allWorkoutLogs = getAllWorkoutLogs();
  const allCardio = getAllCardioDays();
  const allMealLogs = loadAllMealLogs();
  const allMeasurements = getAllMeasurements();
  const allScans = getAllBodyScans();
  const plan = loadPlan();
  const periodTitle = formatRangeTitle(range);

  // Accumulate summary stats
  let weightSum = 0, weightCnt = 0;
  let kcalSum = 0, proteinSum = 0, macroCnt = 0;
  let waterSum = 0, waterCnt = 0;
  let moodSum = 0, moodCnt = 0;
  let kneePainDays = 0, kneeRecorded = 0;
  let bowelYes = 0, bowelRecorded = 0;
  let headacheMild = 0, headacheStrong = 0;
  let workoutsDone = 0, workoutsPlanned = 0;
  let cardioMinutes = 0, commuteDays = 0;
  let stepsSum = 0, stepsCnt = 0;
  let germanDays = 0;

  let totalMealsPlanned = 0;
  let totalMealsEaten = 0;
  const editedMealDays: string[] = [];

  const dayBlocks: string[] = [];

  for (const date of dates) {
    const entry = allEntries[date];
    const wLogs = allWorkoutLogs[date];
    const cardio = allCardio[date];
    const mealLog = allMealLogs[date];
    const measurement = allMeasurements[date];
    const scan = allScans[date];
    const resolvedWorkout = resolveDayWorkout(date);

    if (date <= todayStr && resolvedWorkout && resolvedWorkout.type !== 'rest') {
      workoutsPlanned++;
    }

    const emptyDay =
      !hasEntryData(entry) &&
      !hasWorkoutLogData(wLogs) &&
      !hasCardioData(cardio) &&
      !hasMealData(mealLog) &&
      !hasMeasurementData(measurement) &&
      !hasScanData(scan);
    if (emptyDay) continue;

    if (entry) {
      if (typeof entry.weight === 'number' && Number.isFinite(entry.weight) && entry.weight > 0) {
        weightSum += entry.weight;
        weightCnt++;
      }
      if (entry.water > 0) {
        waterSum += entry.water;
        waterCnt++;
      }
      if (entry.mood) {
        moodSum += moodScores[entry.mood];
        moodCnt++;
      }
      if (entry.knee) {
        kneeRecorded++;
        if (entry.knee === 'discomfort' || entry.knee === 'pain') kneePainDays++;
      }
      if (entry.bowel) {
        bowelRecorded++;
        if (entry.bowel === 'yes') bowelYes++;
      }
      if (entry.headache === 'mild') headacheMild++;
      if (entry.headache === 'strong') headacheStrong++;
      if (entry.exercise && entry.exercise !== 'none') workoutsDone++;
      if (entry.germanNews || entry.germanApp || entry.germanReading) germanDays++;
    }

    if (cardio) {
      if (cardio.commute) {
        commuteDays++;
        cardioMinutes += cardio.commuteMin ?? 30;
      }
      for (const s of cardio.sessions) {
        if (Number.isFinite(s.minutes)) cardioMinutes += s.minutes;
      }
      if (typeof cardio.steps === 'number' && Number.isFinite(cardio.steps) && cardio.steps > 0) {
        stepsSum += cardio.steps;
        stepsCnt++;
      }
    }

    if (mealLog) {
      const templateId = mealLog.template ?? autoTemplateId(date);
      const meals = mealLog.meals ?? plan.templates[templateId].meals;
      const eatenMap = mealLog.eaten ?? {};
      const eatenCnt = meals.filter((m) => eatenMap[m.id]).length;
      if (meals.length > 0 && (eatenCnt > 0 || mealLog.synced)) {
        totalMealsPlanned += meals.length;
        totalMealsEaten += eatenCnt;
      }
      if (mealLog.meals) {
        const plannedMacros = sumMacros(mealLog.meals.map((m) => mealMacros(m, plan.foods)));
        editedMealDays.push(`${date}: ${mealLog.meals.length} γεύματα (${Math.round(plannedMacros.kcal)} kcal)`);
      }
    }

    const dayMacros = resolveDayMacros(date, mealLog, plan.foods, plan.templates);
    if (dayMacros.kcal !== null && dayMacros.protein !== null) {
      kcalSum += dayMacros.kcal;
      proteinSum += dayMacros.protein;
      macroCnt++;
    }

    // Build day block with ALL daily data clearly grouped per day
    const lines: string[] = [
      buildCompactDayLine(
        date,
        entry,
        resolvedWorkout,
        hasWorkoutLogData(wLogs),
        cardio,
        mealLog,
        plan.foods,
        plan.templates,
      ),
    ];

    if (entry) {
      const habitBits: string[] = [];
      if (entry.nutrition) habitBits.push(`διατροφή: ${MEDAL_LABELS[entry.nutrition] ?? entry.nutrition}`);
      const supps = [
        entry.protein ? 'πρωτεΐνη' : null,
        entry.magnesium ? 'μαγνήσιο' : null,
        entry.creatine ? 'κρεατίνη' : null,
      ].filter(Boolean);
      if (supps.length > 0) habitBits.push(`συμπλ: ${supps.join(', ')}`);

      const germanParts = [
        entry.germanNews ? 'ειδήσεις' : null,
        entry.germanApp ? 'app' : null,
        entry.germanReading ? 'διάβασμα' : null,
      ].filter(Boolean);
      if (germanParts.length > 0) habitBits.push(`γερμανικά: ${germanParts.join(', ')}`);

      const careParts = [
        entry.skincareFace ? 'πρόσωπο' : null,
        entry.skincareBody ? 'σώμα' : null,
        entry.teeth ? 'δόντια' : null,
      ].filter(Boolean);
      if (careParts.length > 0) habitBits.push(`φροντίδα: ${careParts.join(', ')}`);

      if (habitBits.length > 0) {
        lines.push(`  συνήθειες: ${habitBits.join(' | ')}`);
      }
    }

    if (mealLog) {
      const { eatenMeals } = resolveDayMacros(date, mealLog, plan.foods, plan.templates);
      if (eatenMeals.length > 0) {
        const mealSummaries = eatenMeals.map((m) => {
          const itemsStr = m.items
            .map((it) => `${foodName(plan.foods, it.foodId)} ${formatAmount(it.grams)}g`)
            .join(', ');
          const textStr = m.freeText?.trim() ? `κείμενο: ${m.freeText.trim().replace(/\s+/g, ' ')}` : '';
          const detail = [itemsStr, textStr].filter(Boolean).join('; ');
          return detail ? `${m.title} (${detail})` : m.title;
        });
        lines.push(`  γεύματα: ${mealSummaries.join(' · ')}`);
      }
      if (mealLog.freeText && mealLog.freeText.trim()) {
        lines.push(`  φαγητό (κείμενο): ${mealLog.freeText.trim().replace(/\s+/g, ' ')}`);
      }
    }

    if (wLogs) {
      for (const [exId, log] of Object.entries(wLogs)) {
        const hasVal = log.kg.trim() || log.sr.trim() || log.note.trim() || log.done || (log.setsDone ?? 0) > 0;
        if (!hasVal) continue;
        const kgPart = log.kg.trim() ? `${log.kg.trim()}${/kg/i.test(log.kg) ? '' : 'kg'}` : '';
        const srPart = log.sr.trim() ? log.sr.trim() : log.setsDone ? `${log.setsDone} σετ` : '';
        const notePart = log.note.trim() ? `[${log.note.trim()}]` : '';
        const detail = [kgPart, srPart, notePart].filter(Boolean).join(' ');
        if (detail) {
          lines.push(`  ${shortenExerciseId(exId)}: ${detail}`);
        }
      }
    }

    if (hasMeasurementData(measurement) && measurement) {
      const mBits = [
        measurement.waist !== undefined ? `μέση ${formatSafeNumber(measurement.waist, 1)}cm` : null,
        measurement.glutes !== undefined ? `γλουτοί ${formatSafeNumber(measurement.glutes, 1)}cm` : null,
        measurement.thigh !== undefined ? `μηρός ${formatSafeNumber(measurement.thigh, 1)}cm` : null,
      ].filter(Boolean);
      if (mBits.length > 0) lines.push(`  μετρήσεις: ${mBits.join(', ')}`);
    }

    if (hasScanData(scan) && scan) {
      const sBits = [
        scan.weight !== undefined ? `${formatSafeNumber(scan.weight, 1)}kg` : null,
        scan.fatPct !== undefined ? `λίπος ${formatSafeNumber(scan.fatPct, 1)}%` : null,
        scan.muscleKg !== undefined ? `μύες ${formatSafeNumber(scan.muscleKg, 1)}kg` : null,
      ].filter(Boolean);
      if (sBits.length > 0) lines.push(`  mescan: ${sBits.join(', ')}`);
    }

    const rawNote = [entry?.moodNote, entry?.notes].filter((s) => s && s.trim()).join(' / ').replace(/\s+/g, ' ').trim();
    if (rawNote) {
      lines.push(`  σημ: ${rawNote}`);
    }

    dayBlocks.push(lines.join('\n'));
  }

  // Latest body scan & goals snapshot (compact)
  const { goals, kneeGoals, latestScan } = computeAllGoals(todayStr);
  const activeGoals = goals.filter((g) => g.status !== 'no-data');
  const onTrackCount = activeGoals.filter((g) => g.status === 'on-track').length;
  const behindCount = activeGoals.filter((g) => g.status === 'behind').length;

  let scanLine = '';
  if (latestScan) {
    const s = latestScan.scan;
    const scanBits = [
      s.weight !== undefined ? `${formatSafeNumber(s.weight, 1)}kg` : null,
      s.fatPct !== undefined ? `λίπος ${formatSafeNumber(s.fatPct, 1)}%` : null,
      s.fatKg !== undefined ? `(${formatSafeNumber(s.fatKg, 1)}kg)` : null,
      s.muscleKg !== undefined ? `μύες ${formatSafeNumber(s.muscleKg, 1)}kg` : null,
      s.legR !== undefined && s.legL !== undefined
        ? `πόδια Δ${formatSafeNumber(s.legR, 1)}/Α${formatSafeNumber(s.legL, 1)}`
        : null,
      s.waist !== undefined ? `μέση ${formatSafeNumber(s.waist, 1)}cm` : null,
    ].filter(Boolean);
    if (scanBits.length > 0) {
      scanLine = `Mescan (${latestScan.date}): ${scanBits.join(' ')}`;
    }
  }

  const prioritizedGoals = [
    ...goals.filter((g) => g.category === 'weight' && g.currentLabel !== '–'),
    ...kneeGoals.filter((g) => g.currentLabel !== '–'),
    ...goals.filter((g) => g.category !== 'weight' && g.category !== 'knee' && g.currentLabel !== '–'),
  ];
  const goalsSummaryBits = prioritizedGoals
    .slice(0, 6)
    .map((g) => `${g.title.split('(')[0].trim()}: ${g.currentLabel} (${g.statusLabel})`);

  const summaryLines = [
    `CARLITO — ${periodTitle} (εξαγωγή ${todayStr})`,
    `ΣΥΝΟΨΗ`,
    `Βάρος μ.ό.: ${weightCnt > 0 ? `${formatSafeNumber(weightSum / weightCnt, 1)} kg (${weightCnt} ημ.)` : '–'} | Θερμίδες/Πρωτ. μ.ό.: ${macroCnt > 0 ? `${Math.round(kcalSum / macroCnt)} kcal / P${Math.round(proteinSum / macroCnt)}g` : '–'}`,
    `Νερό μ.ό.: ${waterCnt > 0 ? `${formatSafeNumber(waterSum / waterCnt, 1)} L` : '–'} | Διάθεση μ.ό.: ${moodCnt > 0 ? `${formatSafeNumber(moodSum / moodCnt, 1)}/5` : '–'}`,
    `Γόνατο ενόχληση/πόνος: ${kneeRecorded > 0 ? `${kneePainDays}/${kneeRecorded} ημ.` : '–'} | Πονοκέφαλος: ήπιος ${headacheMild}, έντονος ${headacheStrong}`,
    `Έντερο (ναι): ${bowelRecorded > 0 ? `${bowelYes}/${bowelRecorded} ημ.` : '–'} | Γερμανικά: ${germanDays} ημ.`,
    `Προπονήσεις: ${workoutsDone}/${workoutsPlanned} | Cardio: ${cardioMinutes}′ (${commuteDays} ημ. μετακ.) | Βήματα μ.ό.: ${stepsCnt > 0 ? Math.round(stepsSum / stepsCnt) : '–'}`,
  ];
  if (scanLine) {
    summaryLines.push(scanLine);
  }
  if (activeGoals.length > 0) {
    const statusHeader = `Στόχοι (${onTrackCount}/${activeGoals.length} στην πορεία${behindCount > 0 ? `, ${behindCount} πίσω` : ''})`;
    summaryLines.push(goalsSummaryBits.length > 0 ? `${statusHeader}: ${goalsSummaryBits.join('; ')}` : statusHeader);
  } else {
    summaryLines.push('Στόχοι: δεν υπάρχουν καταγεγραμμένα δεδομένα ακόμα');
  }

  let summaryText = summaryLines.join('\n');
  if (summaryText.length > MAX_SUMMARY_CHARS) {
    summaryText = summaryText.slice(0, MAX_SUMMARY_CHARS - 1) + '…';
  }

  // Nutrition section
  const defaultFoodIds = new Set(DEFAULT_FOODS.map((f) => f.id));
  const addedFoods = plan.foods.filter((f) => !defaultFoodIds.has(f.id));
  const nutritionLines = [
    'ΔΙΑΤΡΟΦΗ',
    `Γεύματα που φαγώθηκαν vs προγραμματισμένα: ${totalMealsPlanned > 0 ? `${totalMealsEaten}/${totalMealsPlanned}` : '–'}`,
  ];
  if (editedMealDays.length > 0) {
    nutritionLines.push(`Τροποποιημένα γεύματα (${editedMealDays.length} ημ.): ${editedMealDays.slice(0, 6).join(' · ')}`);
  }
  if (addedFoods.length > 0) {
    nutritionLines.push(
      `Νέα τρόφιμα: ${addedFoods.map((f) => `${f.name} (${Math.round(f.kcalPer100)}kcal/P${Math.round(f.proteinPer100)}g ανά 100g)`).join(', ')}`,
    );
  }
  const nutritionText = nutritionLines.join('\n');

  if (options.summaryOnly) {
    return {
      parts: [{ index: 1, total: 1, title: `Σύνοψη — ${periodTitle}`, text: summaryText }],
      summaryText,
      fullText: summaryText,
    };
  }

  const daysSection = dayBlocks.length > 0 ? `ΗΜΕΡΗΣΙΑ ΚΑΤΑΓΡΑΦΗ\n${dayBlocks.join('\n')}` : 'ΗΜΕΡΗΣΙΑ ΚΑΤΑΓΡΑΦΗ\n(Καμία καταγραφή)';
  const fullText = [summaryText, daysSection, nutritionText].join('\n\n');

  if (fullText.length <= MAX_PART_CHARS) {
    return {
      parts: [{ index: 1, total: 1, title: periodTitle, text: fullText }],
      summaryText,
      fullText,
    };
  }

  // Split at day boundaries into <= 6000 char parts with short headers
  const headerPrefix = `CARLITO — ${periodTitle}`;
  const chunks: string[][] = [];
  let currentChunk: string[] = [summaryText, '\nΗΜΕΡΗΣΙΑ ΚΑΤΑΓΡΑΦΗ'];
  let currentLen = summaryText.length + 65;

  for (const block of dayBlocks) {
    const addition = block.length + 1;
    if (currentLen + addition > MAX_PART_CHARS - 60 && currentChunk.length > 0) {
      chunks.push(currentChunk);
      currentChunk = [block];
      currentLen = block.length + 60;
    } else {
      currentChunk.push(block);
      currentLen += addition;
    }
  }

  if (currentLen + nutritionText.length + 2 <= MAX_PART_CHARS - 40) {
    currentChunk.push(`\n${nutritionText}`);
    chunks.push(currentChunk);
  } else {
    if (currentChunk.length > 0) chunks.push(currentChunk);
    chunks.push([nutritionText]);
  }

  const total = chunks.length;
  const parts: ExportPart[] = chunks.map((blocks, idx) => {
    const num = idx + 1;
    const header = `${headerPrefix} — Μέρος ${num}/${total}`;
    return {
      index: num,
      total,
      title: `Μέρος ${num}/${total}`,
      text: `${header}\n${blocks.join('\n')}`,
    };
  });

  return { parts, summaryText, fullText };
}

function csvCell(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  return `"${s.replace(/"/g, '""')}"`;
}

function buildDayRecord(
  date: string,
  allEntries: Record<string, DailyEntry>,
  allWorkoutLogs: ReturnType<typeof getAllWorkoutLogs>,
  allCardio: ReturnType<typeof getAllCardioDays>,
  allMealLogs: ReturnType<typeof loadAllMealLogs>,
  allMeasurements: ReturnType<typeof getAllMeasurements>,
  allScans: ReturnType<typeof getAllBodyScans>,
  plan: ReturnType<typeof loadPlan>,
) {
  const entry = allEntries[date] ?? null;
  const workoutLogs = allWorkoutLogs[date] ?? null;
  const cardio = allCardio[date] ?? null;
  const mealLog = allMealLogs[date] ?? null;
  const measurement = allMeasurements[date] ?? null;
  const bodyScan = allScans[date] ?? null;
  const workout = resolveDayWorkout(date);
  const { kcal, protein, eatenMeals } = resolveDayMacros(date, mealLog ?? undefined, plan.foods, plan.templates);

  return {
    date,
    weekday: shortDayCode(date),
    dailyScore: entry ? calculateDailyScore(entry).total : null,
    entry,
    workoutPlanOverride: getDayPlan(date),
    workoutName: workout ? shortenWorkoutName(workout) : null,
    workoutLogs,
    cardio,
    resolvedMacros:
      kcal !== null && protein !== null
        ? { kcal: Math.round(kcal), protein: Math.round(protein * 10) / 10 }
        : null,
    meals: mealLog
      ? {
          template: mealLog.template ?? autoTemplateId(date),
          kcal: kcal !== null ? Math.round(kcal) : null,
          protein: protein !== null ? Math.round(protein * 10) / 10 : null,
          eatenMeals: eatenMeals.map((m) => ({
            title: m.title,
            items: m.items.map((it) => ({
              foodId: it.foodId,
              name: foodName(plan.foods, it.foodId),
              grams: it.grams,
            })),
            freeText: m.freeText?.trim() ? m.freeText.trim() : null,
          })),
          synced: mealLog.synced ?? null,
          freeText: mealLog.freeText?.trim() ? mealLog.freeText.trim() : null,
        }
      : null,
    measurement,
    bodyScan,
  };
}

export function exportPeriodJSON(
  range: ExportRange,
  todayStr: string = toLocalDateString(new Date()),
): string {
  const dates = listDatesForRange(range, todayStr);
  const allEntries = getAllEntries();
  const allWorkoutLogs = getAllWorkoutLogs();
  const allCardio = getAllCardioDays();
  const allMealLogs = loadAllMealLogs();
  const allMeasurements = getAllMeasurements();
  const allScans = getAllBodyScans();
  const plan = loadPlan();

  const days = dates
    .filter((d) => hasAnyStoredDataForDate(d))
    .map((d) =>
      buildDayRecord(d, allEntries, allWorkoutLogs, allCardio, allMealLogs, allMeasurements, allScans, plan),
    );

  return JSON.stringify(
    {
      app: 'CARLITO',
      period: formatRangeTitle(range),
      exportedAt: todayStr,
      daysCount: days.length,
      days,
    },
    null,
    2,
  );
}

function formatWorkoutLogsForCsv(
  wLogs: Record<string, { kg: string; sr: string; note: string; done: boolean; setsDone?: number }> | null,
): string {
  if (!wLogs) return '';
  const items: string[] = [];
  for (const [exId, log] of Object.entries(wLogs)) {
    const hasVal = log.kg.trim() || log.sr.trim() || log.note.trim() || log.done || (log.setsDone ?? 0) > 0;
    if (!hasVal) continue;
    const kgPart = log.kg.trim() ? `${log.kg.trim()}${/kg/i.test(log.kg) ? '' : 'kg'}` : '';
    const srPart = log.sr.trim() ? log.sr.trim() : log.setsDone ? `${log.setsDone} σετ` : '';
    const donePart = log.done ? '✔' : '';
    const notePart = log.note.trim() ? `[${log.note.trim()}]` : '';
    const detail = [kgPart, srPart, donePart, notePart].filter(Boolean).join(' ');
    if (detail) {
      items.push(`${shortenExerciseId(exId)}: ${detail}`);
    }
  }
  return items.join(' | ');
}

const CSV_HEADERS = [
  'date', 'weekday', 'dailyScore', 'mood', 'moodNote', 'weight',
  'nutrition', 'kcal', 'protein_g', 'mealsEaten',
  'exercise', 'workoutName', 'workoutLogs', 'cardioMinutes', 'commute', 'steps',
  'water_L', 'waterGoal_L', 'proteinSupp', 'magnesium', 'creatine',
  'germanNews', 'germanApp', 'germanReading',
  'skincareFace', 'skincareBody', 'teeth',
  'knee', 'headache', 'bowel', 'cycleDay',
  'scan_weight_kg', 'scan_fat_pct', 'scan_fat_kg', 'scan_muscle_kg', 'scan_legR_kg', 'scan_legL_kg',
  'waist_cm', 'glutes_cm', 'thigh_cm', 'notes',
];

function buildCsvRowsForDates(dates: string[]): string[] {
  const allEntries = getAllEntries();
  const allWorkoutLogs = getAllWorkoutLogs();
  const allCardio = getAllCardioDays();
  const allMealLogs = loadAllMealLogs();
  const allMeasurements = getAllMeasurements();
  const allScans = getAllBodyScans();
  const plan = loadPlan();

  const rows: string[] = [];
  for (const date of dates) {
    if (!hasAnyStoredDataForDate(date)) continue;
    const rec = buildDayRecord(date, allEntries, allWorkoutLogs, allCardio, allMealLogs, allMeasurements, allScans, plan);
    const e = rec.entry;
    const c = rec.cardio;
    const scan = rec.bodyScan;
    let cardioMin = 0;
    if (c) {
      if (c.commute) cardioMin += c.commuteMin ?? 30;
      for (const s of c.sessions) {
        if (Number.isFinite(s.minutes)) cardioMin += s.minutes;
      }
    }
    const structuredMealsText = rec.meals
      ? rec.meals.eatenMeals
          .map((m) => {
            const items = m.items.map((it) => `${it.name} ${formatAmount(it.grams)}g`).join(', ');
            const text = m.freeText ? `κείμενο: ${m.freeText.replace(/\s+/g, ' ')}` : '';
            return `${m.title}: ${[items, text].filter(Boolean).join('; ')}`;
          })
          .join(' | ')
      : '';
    const freeMealNote = rec.meals?.freeText ? `[Κείμενο: ${rec.meals.freeText.replace(/\s+/g, ' ')}]` : '';
    const mealsText = [structuredMealsText, freeMealNote].filter(Boolean).join(' | ');
    const workoutLogsText = formatWorkoutLogsForCsv(rec.workoutLogs);

    rows.push(
      [
        rec.date, rec.weekday, rec.dailyScore ?? '', e?.mood ?? '', e?.moodNote ?? '', e?.weight ?? '',
        e?.nutrition ?? '', rec.resolvedMacros?.kcal ?? '', rec.resolvedMacros?.protein ?? '', mealsText,
        e?.exercise ?? '', rec.workoutName ?? '', workoutLogsText, cardioMin || '', c?.commute ?? false, c?.steps ?? '',
        e?.water ?? 0, e?.waterGoal ?? 2.5, e?.protein ?? false, e?.magnesium ?? false, e?.creatine ?? false,
        e?.germanNews ?? false, e?.germanApp ?? false, e?.germanReading ?? false,
        e?.skincareFace ?? false, e?.skincareBody ?? false, e?.teeth ?? false,
        e?.knee ?? '', e?.headache ?? '', e?.bowel ?? '', e?.cycleDay ?? '',
        scan?.weight ?? '', scan?.fatPct ?? '', scan?.fatKg ?? '', scan?.muscleKg ?? '', scan?.legR ?? '', scan?.legL ?? '',
        rec.measurement?.waist ?? scan?.waist ?? '',
        rec.measurement?.glutes ?? scan?.glutes ?? '',
        rec.measurement?.thigh ?? scan?.thigh ?? '',
        e?.notes ?? '',
      ]
        .map(csvCell)
        .join(','),
    );
  }
  return rows;
}

export function exportPeriodCSV(
  range: ExportRange,
  todayStr: string = toLocalDateString(new Date()),
): string {
  const dates = listDatesForRange(range, todayStr);
  const rows = buildCsvRowsForDates(dates);
  return `\uFEFF${[CSV_HEADERS.join(','), ...rows].join('\n')}`;
}

export function exportCurrentMonthCSV(todayStr: string = toLocalDateString(new Date())): {
  csv: string;
  filename: string;
  monthLabel: string;
  rowCount: number;
} {
  const yearMonth = todayStr.slice(0, 7);
  const range: ExportRange = { mode: 'month', yearMonth };
  const dates = listDatesForRange(range, todayStr);
  const rows = buildCsvRowsForDates(dates);
  return {
    csv: `\uFEFF${[CSV_HEADERS.join(','), ...rows].join('\n')}`,
    filename: `carlito-${yearMonth}.csv`,
    monthLabel: formatRangeTitle(range),
    rowCount: rows.length,
  };
}

export function exportFullBackupJSON(todayStr: string = toLocalDateString(new Date())): string {
  const allEntries = getAllEntries();
  const allWorkoutLogs = getAllWorkoutLogs();
  const allCardio = getAllCardioDays();
  const allMealLogs = loadAllMealLogs();
  const allMeasurements = getAllMeasurements();
  const allScans = getAllBodyScans();
  const plan = loadPlan();

  const dates = collectAllKnownDates(todayStr).filter((d) => hasAnyStoredDataForDate(d));
  const days: Record<string, ReturnType<typeof buildDayRecord>> = {};
  for (const d of dates) {
    days[d] = buildDayRecord(d, allEntries, allWorkoutLogs, allCardio, allMealLogs, allMeasurements, allScans, plan);
  }

  return JSON.stringify(
    {
      app: 'CARLITO',
      exportedAt: todayStr,
      daysCount: dates.length,
      days,
      // Complete snapshot of every carlito_* localStorage key, so a
      // restore brings back plans, goals, week targets and settings too.
      rawLocalStorage: collectLocalState(),
      raw: {
        carlito_entries: allEntries,
        carlito_workout_logs: allWorkoutLogs,
        carlito_cardio_logs: allCardio,
        carlito_meal_log: allMealLogs,
        carlito_nutrition_plan: plan,
        carlito_measurements: allMeasurements,
        carlito_body_scans: allScans,
      },
    },
    null,
    2,
  );
}

export function exportAllDatesCSV(todayStr: string = toLocalDateString(new Date())): string {
  const dates = collectAllKnownDates(todayStr).filter((d) => hasAnyStoredDataForDate(d));
  const rows = buildCsvRowsForDates(dates);
  return `\uFEFF${[CSV_HEADERS.join(','), ...rows].join('\n')}`;
}
