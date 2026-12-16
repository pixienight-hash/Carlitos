import type { DailyEntry, ExerciseMedal } from '@/types';
import { moodScores } from '@/data/constants';
import { getAllEntries } from './storage';
import { getDayOfWeekIndex, getTodayDateString, shiftDate } from './dates';
import { getAllWorkoutLogs } from './workoutLogs';
import { getAllCardioDays } from './cardioLogs';

export interface DailyScoreBreakdown {
  nutrition: number;
  training: number;
  protein: number;
  hydration: number;
  german: number;
  selfCare: number;
  mood: number;
  wellness: number;
  total: number;
}

export function calculateDailyScore(entry: DailyEntry): DailyScoreBreakdown {
  const nutrition = entry.nutrition === 'gold' ? 100 : entry.nutrition === 'silver' ? 75 : entry.nutrition === 'bronze' ? 50 : entry.nutrition === 'none' ? 20 : 0;
  const training = entry.exercise === 'gold' ? 100 : entry.exercise === 'silver' ? 75 : entry.exercise === 'bronze' ? 50 : entry.exercise === 'none' ? 20 : 0;
  const protein = entry.protein ? 100 : 0;
  const hydration = entry.waterGoal > 0 ? Math.min(100, Math.round((entry.water / entry.waterGoal) * 100)) : 0;
  const germanCount = [entry.germanNews, entry.germanApp, entry.germanReading].filter(Boolean).length;
  const german = germanCount > 0 ? Math.round((germanCount / 3) * 100) : 0;
  const selfCareCount = [entry.skincareFace, entry.skincareBody, entry.teeth].filter(Boolean).length;
  const selfCare = selfCareCount > 0 ? Math.round((selfCareCount / 3) * 100) : 0;
  const mood = entry.mood !== null ? 100 : 0;
  const wellnessCount = [entry.knee !== null, entry.headache !== null, entry.cycleDay !== null, entry.bowel !== null].filter(Boolean).length;
  const wellness = wellnessCount > 0 ? Math.round((wellnessCount / 4) * 100) : 0;

  const total = Math.round((nutrition + training + protein + hydration + german + selfCare + mood + wellness) / 8);

  return { nutrition, training, protein, hydration, german, selfCare, mood, wellness, total };
}

export function getStreak(todayStr: string = getTodayDateString()): number {
  const entries = getAllEntries();
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const dateStr = shiftDate(todayStr, -i);
    if (entries[dateStr] && hasAnyData(entries[dateStr])) {
      streak++;
    } else if (i > 0) {
      break;
    }
  }
  return streak;
}

function hasAnyData(entry: DailyEntry): boolean {
  return entry.mood !== null || entry.nutrition !== null || entry.exercise !== null ||
    entry.protein || entry.magnesium || entry.creatine || entry.water > 0 ||
    entry.germanNews || entry.germanApp || entry.germanReading ||
    entry.skincareFace || entry.skincareBody || entry.teeth ||
    entry.knee !== null || entry.cycleDay !== null || entry.bowel !== null || entry.headache !== null ||
    (entry.weight !== undefined && entry.weight !== null);
}

export function getWeeklyScore(todayStr: string = getTodayDateString()): number {
  const entries = getAllEntries();
  let totalScore = 0;
  let days = 0;
  for (let i = 0; i < 7; i++) {
    const dateStr = shiftDate(todayStr, -i);
    if (entries[dateStr] && hasAnyData(entries[dateStr])) {
      totalScore += calculateDailyScore(entries[dateStr]).total;
      days++;
    }
  }
  return days > 0 ? Math.round(totalScore / days) : 0;
}

export function getGermanStreak(todayStr: string = getTodayDateString()): number {
  const entries = getAllEntries();
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const dateStr = shiftDate(todayStr, -i);
    if (entries[dateStr] && (entries[dateStr].germanNews || entries[dateStr].germanApp || entries[dateStr].germanReading)) {
      streak++;
    } else if (i > 0) {
      break;
    }
  }
  return streak;
}

export function getGermanDaysCompleted(): number {
  const entries = getAllEntries();
  return Object.values(entries).filter(
    (e) => e.germanNews || e.germanApp || e.germanReading
  ).length;
}

export function getGermanWeeklyConsistency(todayStr: string = getTodayDateString()): number {
  const entries = getAllEntries();
  let count = 0;
  for (let i = 0; i < 7; i++) {
    const dateStr = shiftDate(todayStr, -i);
    if (entries[dateStr] && (entries[dateStr].germanNews || entries[dateStr].germanApp || entries[dateStr].germanReading)) {
      count++;
    }
  }
  return count;
}

export function getConsistencyWeek(todayStr: string = getTodayDateString()): ('green' | 'yellow' | 'red' | 'gray')[] {
  const entries = getAllEntries();
  const result: ('green' | 'yellow' | 'red' | 'gray')[] = [];

  const mondayOffset = (getDayOfWeekIndex(todayStr) + 6) % 7;
  const mondayStr = shiftDate(todayStr, -mondayOffset);

  for (let i = 0; i < 7; i++) {
    const dateStr = shiftDate(mondayStr, i);
    const entry = entries[dateStr];
    if (!entry || !hasAnyData(entry)) {
      result.push('gray');
    } else {
      const score = calculateDailyScore(entry).total;
      if (score >= 70) result.push('green');
      else if (score >= 40) result.push('yellow');
      else result.push('red');
    }
  }
  return result;
}

export function getAverageWater(days: number = 7, todayStr: string = getTodayDateString()): number {
  const entries = getAllEntries();
  let total = 0;
  let count = 0;
  for (let i = 0; i < days; i++) {
    const dateStr = shiftDate(todayStr, -i);
    if (entries[dateStr] && entries[dateStr].water > 0) {
      total += entries[dateStr].water;
      count++;
    }
  }
  return count > 0 ? Math.round((total / count) * 10) / 10 : 0;
}

export function getAverageMood(days: number = 7, todayStr: string = getTodayDateString()): number {
  const entries = getAllEntries();
  let total = 0;
  let count = 0;
  for (let i = 0; i < days; i++) {
    const dateStr = shiftDate(todayStr, -i);
    if (entries[dateStr] && entries[dateStr].mood) {
      total += moodScores[entries[dateStr].mood!];
      count++;
    }
  }
  return count > 0 ? Math.round((total / count) * 10) / 10 : 0;
}

export function getKneePainDays(days: number = 30, todayStr: string = getTodayDateString()): number {
  const entries = getAllEntries();
  let count = 0;
  for (let i = 0; i < days; i++) {
    const dateStr = shiftDate(todayStr, -i);
    if (entries[dateStr] && (entries[dateStr].knee === 'pain' || entries[dateStr].knee === 'discomfort')) {
      count++;
    }
  }
  return count;
}

export function getTrainingSessionsCompleted(days: number = 30, todayStr: string = getTodayDateString()): number {
  const entries = getAllEntries();
  let count = 0;
  for (let i = 0; i < days; i++) {
    const dateStr = shiftDate(todayStr, -i);
    if (entries[dateStr] && entries[dateStr].exercise && entries[dateStr].exercise !== 'none') {
      count++;
    }
  }
  return count;
}

export function getNutritionConsistency(days: number = 7, todayStr: string = getTodayDateString()): number {
  const entries = getAllEntries();
  let count = 0;
  for (let i = 0; i < days; i++) {
    const dateStr = shiftDate(todayStr, -i);
    if (entries[dateStr] && entries[dateStr].nutrition && entries[dateStr].nutrition !== 'none') {
      count++;
    }
  }
  return count;
}

export function getTrendData(days: number = 14, todayStr: string = getTodayDateString()): { date: string; score: number; mood: number | null; water: number; nutrition: boolean; exercise: boolean; protein: boolean; german: boolean; knee: string | null }[] {
  const entries = getAllEntries();
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const dateStr = shiftDate(todayStr, -i);
    const entry = entries[dateStr];
    if (entry) {
      result.push({
        date: dateStr,
        score: calculateDailyScore(entry).total,
        mood: entry.mood ? moodScores[entry.mood] : null,
        water: entry.water,
        nutrition: entry.nutrition !== null && entry.nutrition !== 'none',
        exercise: entry.exercise !== null && entry.exercise !== 'none',
        protein: entry.protein,
        german: entry.germanNews || entry.germanApp || entry.germanReading,
        knee: entry.knee,
      });
    } else {
      result.push({
        date: dateStr,
        score: 0,
        mood: null,
        water: 0,
        nutrition: false,
        exercise: false,
        protein: false,
        german: false,
        knee: null,
      });
    }
  }
  return result;
}

export function generateInsights(todayStr: string = getTodayDateString()): { icon: string; textEl: string }[] {
  const insights: { icon: string; textEl: string }[] = [];
  const entries = getAllEntries();

  let germanCount = 0;
  let waterTotal = 0;
  let waterDays = 0;
  let trainingCount = 0;
  let painDays = 0;
  let painMoodTotal = 0;
  let painMoodCount = 0;
  let noPainMoodTotal = 0;
  let noPainMoodCount = 0;

  for (let i = 0; i < 7; i++) {
    const dateStr = shiftDate(todayStr, -i);
    const e = entries[dateStr];
    if (!e) continue;
    if (e.germanNews || e.germanApp || e.germanReading) germanCount++;
    if (e.water > 0) { waterTotal += e.water; waterDays++; }
    if (e.exercise && e.exercise !== 'none') trainingCount++;
    if (e.knee === 'pain' || e.knee === 'discomfort') {
      painDays++;
      if (e.mood) { painMoodTotal += moodScores[e.mood]; painMoodCount++; }
    } else if (e.knee === 'good') {
      if (e.mood) { noPainMoodTotal += moodScores[e.mood]; noPainMoodCount++; }
    }
  }

  if (germanCount > 0) {
    insights.push({ icon: 'book-open', textEl: `Πρακτική Γερμανικών: ${germanCount}/7 μέρες αυτή την εβδομάδα.` });
  }
  if (waterDays > 0) {
    insights.push({ icon: 'droplet', textEl: `Μέσος όρος ενυδάτωσης: ${(waterTotal / waterDays).toFixed(1)} L.` });
  }
  if (trainingCount > 0) {
    insights.push({ icon: 'dumbbell', textEl: `Προπονήσεις ολοκληρώθηκαν: ${trainingCount}.` });
  }
  if (painDays > 0 && painMoodCount > 0 && noPainMoodCount > 0) {
    const painAvg = (painMoodTotal / painMoodCount).toFixed(1);
    const noPainAvg = (noPainMoodTotal / noPainMoodCount).toFixed(1);
    insights.push({
      icon: 'info',
      textEl: `Σε μέρες με αναφερόμενο πόνο γόνατος, η καταγεγραμμένη διάθεση ήταν χαμηλότερη κατά μέσο όρο (${painAvg} vs ${noPainAvg}). Αυτό είναι παρατήρηση, όχι ιατρικό συμπέρασμα.`,
    });
  }

  if (insights.length === 0) {
    insights.push({ icon: 'sparkles', textEl: 'Ξεκίνα σήμερα. Ο μελλοντικός σου εαυτός θα σου ευχαριστήσει.' });
  }

  return insights;
}

export function getHeadacheStats(days: number = 30, todayStr: string = getTodayDateString()) {
  const entries = getAllEntries();
  let none = 0, mild = 0, strong = 0, recorded = 0;
  for (let i = 0; i < days; i++) {
    const dateStr = shiftDate(todayStr, -i);
    const e = entries[dateStr];
    if (e && e.headache !== null) {
      recorded++;
      if (e.headache === 'none') none++;
      else if (e.headache === 'mild') mild++;
      else if (e.headache === 'strong') strong++;
    }
  }
  const withHeadache = mild + strong;
  const pct = recorded > 0 ? Math.round((withHeadache / recorded) * 100) : 0;
  return { none, mild, strong, recorded, withHeadache, pct };
}

export function getHeadacheTrend(days: number = 14, todayStr: string = getTodayDateString()): { date: string; value: number }[] {
  const entries = getAllEntries();
  const result: { date: string; value: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const dateStr = shiftDate(todayStr, -i);
    const e = entries[dateStr];
    if (e && e.headache !== null) {
      result.push({ date: dateStr, value: e.headache === 'none' ? 0 : e.headache === 'mild' ? 1 : 2 });
    } else {
      result.push({ date: dateStr, value: -1 });
    }
  }
  return result;
}

export function getHeadacheCorrelations(todayStr: string = getTodayDateString()): { icon: string; textEl: string }[] {
  const entries = getAllEntries();
  const correlations: { icon: string; textEl: string }[] = [];

  let headacheDays = 0, nonHeadacheDays = 0;
  let headacheWaterTotal = 0, nonHeadacheWaterTotal = 0;
  let headacheMoodTotal = 0, nonHeadacheMoodTotal = 0;
  let headacheMoodCount = 0, nonHeadacheMoodCount = 0;
  let headacheCycleDays = 0, nonHeadacheCycleDays = 0;

  for (let i = 0; i < 30; i++) {
    const dateStr = shiftDate(todayStr, -i);
    const e = entries[dateStr];
    if (!e || e.headache === null) continue;
    const hasHeadache = e.headache === 'mild' || e.headache === 'strong';
    if (hasHeadache) {
      headacheDays++;
      headacheWaterTotal += e.water;
      if (e.mood) { headacheMoodTotal += moodScores[e.mood]; headacheMoodCount++; }
      if (e.cycleDay !== null && e.cycleDay <= 5) headacheCycleDays++;
    } else {
      nonHeadacheDays++;
      nonHeadacheWaterTotal += e.water;
      if (e.mood) { nonHeadacheMoodTotal += moodScores[e.mood]; nonHeadacheMoodCount++; }
      if (e.cycleDay !== null && e.cycleDay <= 5) nonHeadacheCycleDays++;
    }
  }

  if (headacheDays < 3 || nonHeadacheDays < 3) return correlations;

  const headacheAvgWater = headacheWaterTotal / headacheDays;
  const nonHeadacheAvgWater = nonHeadacheWaterTotal / nonHeadacheDays;
  if (Math.abs(headacheAvgWater - nonHeadacheAvgWater) > 0.3) {
    const lower = headacheAvgWater < nonHeadacheAvgWater ? 'χαμηλότερη' : 'υψηλότερη';
    correlations.push({
      icon: 'droplet',
      textEl: `Πιθανό μοτίβο: Τις μέρες με πονοκέφαλο, η ενυδάτωση ήταν ${lower} κατά μέσο όρο (${headacheAvgWater.toFixed(1)}L vs ${nonHeadacheAvgWater.toFixed(1)}L). Παρατήρηση, όχι ιατρικό συμπέρασμα.`,
    });
  }

  if (headacheMoodCount > 0 && nonHeadacheMoodCount > 0) {
    const headacheAvgMood = headacheMoodTotal / headacheMoodCount;
    const nonHeadacheAvgMood = nonHeadacheMoodTotal / nonHeadacheMoodCount;
    if (nonHeadacheAvgMood - headacheAvgMood > 0.5) {
      correlations.push({
        icon: 'heart',
        textEl: `Πιθανό μοτίβο: Η διάθεση ήταν χαμηλότερη τις μέρες με πονοκέφαλο (${headacheAvgMood.toFixed(1)} vs ${nonHeadacheAvgMood.toFixed(1)}). Παρατήρηση, όχι ιατρικό συμπέρασμα.`,
      });
    }
  }

  const headacheCyclePct = headacheDays > 0 ? Math.round((headacheCycleDays / headacheDays) * 100) : 0;
  const nonHeadacheCyclePct = nonHeadacheDays > 0 ? Math.round((nonHeadacheCycleDays / nonHeadacheDays) * 100) : 0;
  if (headacheCyclePct - nonHeadacheCyclePct > 20) {
    correlations.push({
      icon: 'info',
      textEl: `Πιθανό μοτίβο: Ο πονοκέφαλος εμφανίστηκε συχνότερα κατά τη διάρκεια εμμηνορυσίας (${headacheCyclePct}% vs ${nonHeadacheCyclePct}%). Παρατήρηση, όχι ιατρικό συμπέρασμα.`,
    });
  }

  return correlations;
}

export function getMonthlyAnalytics(year: number, month: number) {
  const entries = getAllEntries();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  let daysRecorded = 0;
  let nutritionGood = 0;
  let exerciseDone = 0;
  let proteinDays = 0;
  let germanDays = 0;
  let waterTotal = 0;
  let waterDays = 0;
  let kneePainDays = 0;
  let moodTotal = 0;
  let moodDays = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const e = entries[dateStr];
    if (!e || !hasAnyData(e)) continue;
    daysRecorded++;
    if (e.nutrition && e.nutrition !== 'none') nutritionGood++;
    if (e.exercise && e.exercise !== 'none') exerciseDone++;
    if (e.protein) proteinDays++;
    if (e.germanNews || e.germanApp || e.germanReading) germanDays++;
    if (e.water > 0) { waterTotal += e.water; waterDays++; }
    if (e.knee === 'pain' || e.knee === 'discomfort') kneePainDays++;
    if (e.mood) { moodTotal += moodScores[e.mood]; moodDays++; }
  }

  return {
    daysRecorded,
    nutritionGood,
    exerciseDone,
    proteinDays,
    germanDays,
    averageWater: waterDays > 0 ? Math.round((waterTotal / waterDays) * 10) / 10 : 0,
    kneePainDays,
    averageMood: moodDays > 0 ? Math.round((moodTotal / moodDays) * 10) / 10 : 0,
  };
}

export function getAllTimeAnalytics() {
  const entries = Object.values(getAllEntries()).filter(hasAnyData);
  return {
    daysRecorded: entries.length,
    nutritionGood: entries.filter((e) => e.nutrition && e.nutrition !== 'none').length,
    exerciseDone: entries.filter((e) => e.exercise && e.exercise !== 'none').length,
    proteinDays: entries.filter((e) => e.protein).length,
    germanDays: entries.filter((e) => e.germanNews || e.germanApp || e.germanReading).length,
    averageWater: entries.length > 0 ? Math.round((entries.reduce((s, e) => s + e.water, 0) / entries.filter((e) => e.water > 0).length || 0) * 10) / 10 : 0,
    kneePainDays: entries.filter((e) => e.knee === 'pain' || e.knee === 'discomfort').length,
    averageMood: 0,
  };
}

export type HeatmapIntensity = 0 | 1 | 2 | 3 | 4;

export interface WorkoutHeatmapDay {
  date: string;
  level: HeatmapIntensity;
  hasWorkout: boolean;
  isToday: boolean;
  isFuture: boolean;
  exerciseMedal: ExerciseMedal | null;
  loggedExercises: number;
  cardioSessions: number;
  cardioMinutes: number;
  commute: boolean;
}

export interface WorkoutHeatmapWeek {
  weekStart: string;
  days: WorkoutHeatmapDay[];
  workoutCount: number;
}

export interface WorkoutConsistencyHeatmap {
  weeks: WorkoutHeatmapWeek[];
  currentStreak: number;
  bestStreak: number;
  thisWeekCount: number;
  activeWeeksStreak: number;
  totalWorkoutsInRange: number;
}

function evaluateWorkoutDay(
  date: string,
  todayStr: string,
  entries: Record<string, DailyEntry>,
  workoutLogs: ReturnType<typeof getAllWorkoutLogs>,
  cardioLogs: ReturnType<typeof getAllCardioDays>,
): WorkoutHeatmapDay {
  const isFuture = date > todayStr;
  const isToday = date === todayStr;

  if (isFuture) {
    return {
      date,
      level: 0,
      hasWorkout: false,
      isToday: false,
      isFuture: true,
      exerciseMedal: null,
      loggedExercises: 0,
      cardioSessions: 0,
      cardioMinutes: 0,
      commute: false,
    };
  }

  const entry = entries[date];
  const exerciseMedal = entry?.exercise ?? null;

  const dayWorkout = workoutLogs[date] ?? {};
  const loggedExercises = Object.values(dayWorkout).filter((log) =>
    Boolean(
      log.done ||
      (typeof log.setsDone === 'number' && log.setsDone > 0) ||
      log.kg.trim() ||
      log.sr.trim(),
    ),
  ).length;

  const cardioDay = cardioLogs[date];
  const cardioSessions = cardioDay?.sessions.length ?? 0;
  const cardioMinutes = (cardioDay?.sessions ?? []).reduce((sum, s) => sum + (s.minutes || 0), 0);
  const commute = Boolean(cardioDay?.commute);

  const medalLevel =
    exerciseMedal === 'gold' ? 4 :
    exerciseMedal === 'silver' ? 3 :
    exerciseMedal === 'bronze' ? 2 : 0;

  const exerciseLevel =
    loggedExercises >= 5 ? 4 :
    loggedExercises >= 3 ? 3 :
    loggedExercises >= 1 ? 2 : 0;

  const cardioLevel =
    cardioSessions >= 2 || cardioMinutes >= 40 ? 3 :
    cardioSessions >= 1 ? 2 : 0;

  const commuteLevel = commute ? 1 : 0;

  const level = Math.max(medalLevel, exerciseLevel, cardioLevel, commuteLevel) as HeatmapIntensity;
  const hasWorkout = level >= 2;

  return {
    date,
    level,
    hasWorkout,
    isToday,
    isFuture: false,
    exerciseMedal,
    loggedExercises,
    cardioSessions,
    cardioMinutes,
    commute,
  };
}

export function getWorkoutConsistencyHeatmap(
  todayStr: string = getTodayDateString(),
  weekCount: number = 8,
  entriesOverride?: Record<string, DailyEntry>,
): WorkoutConsistencyHeatmap {
  const entries = entriesOverride ?? getAllEntries();
  const workoutLogs = getAllWorkoutLogs();
  const cardioLogs = getAllCardioDays();

  // Align to Monday of the current week
  const mondayOffset = (getDayOfWeekIndex(todayStr) + 6) % 7;
  const currentMonday = shiftDate(todayStr, -mondayOffset);

  const weeks: WorkoutHeatmapWeek[] = [];
  let totalWorkoutsInRange = 0;

  for (let w = weekCount - 1; w >= 0; w--) {
    const weekStart = shiftDate(currentMonday, -w * 7);
    const days: WorkoutHeatmapDay[] = [];
    let workoutCount = 0;

    for (let d = 0; d < 7; d++) {
      const date = shiftDate(weekStart, d);
      const dayInfo = evaluateWorkoutDay(date, todayStr, entries, workoutLogs, cardioLogs);
      if (dayInfo.hasWorkout) {
        workoutCount++;
        totalWorkoutsInRange++;
      }
      days.push(dayInfo);
    }

    weeks.push({ weekStart, days, workoutCount });
  }

  const thisWeekCount = weeks[weeks.length - 1]?.workoutCount ?? 0;

  // Current workout streak (allows today to be incomplete without breaking yesterday's streak)
  let currentStreak = 0;
  for (let i = 0; i < 365; i++) {
    const date = shiftDate(todayStr, -i);
    const info = evaluateWorkoutDay(date, todayStr, entries, workoutLogs, cardioLogs);
    if (info.hasWorkout) {
      currentStreak++;
    } else if (i > 0) {
      break;
    }
  }

  // Best workout streak across last 365 days
  let bestStreak = 0;
  let running = 0;
  for (let i = 364; i >= 0; i--) {
    const date = shiftDate(todayStr, -i);
    const info = evaluateWorkoutDay(date, todayStr, entries, workoutLogs, cardioLogs);
    if (info.hasWorkout) {
      running++;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 0;
    }
  }

  // Consecutive consistent weeks (>= 3 workouts/week); current week only counts if already >= 3, otherwise check from last week
  let activeWeeksStreak = 0;
  for (let w = 0; w < 52; w++) {
    const weekStart = shiftDate(currentMonday, -w * 7);
    let count = 0;
    for (let d = 0; d < 7; d++) {
      const date = shiftDate(weekStart, d);
      if (date > todayStr) continue;
      if (evaluateWorkoutDay(date, todayStr, entries, workoutLogs, cardioLogs).hasWorkout) {
        count++;
      }
    }
    if (count >= 3) {
      activeWeeksStreak++;
    } else if (w > 0) {
      break;
    }
  }

  return {
    weeks,
    currentStreak,
    bestStreak,
    thisWeekCount,
    activeWeeksStreak,
    totalWorkoutsInRange,
  };
}

