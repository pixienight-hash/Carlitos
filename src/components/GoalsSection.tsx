import { useId, useMemo, useState, type ReactNode } from 'react';
import {
  Activity, Beef, BookOpen, CalendarRange, Droplets, Dumbbell, Flame, HeartPulse,
  Plus, Ruler, Scale, Target, TrendingUp,
} from 'lucide-react';
import BodyScanModal from '@/components/BodyScanModal';
import { useApp } from '@/context/AppContext';
import { formatShortDate, getDayOfWeekIndex, shiftDate } from '@/services/dates';
import { computeAllGoals, saveGoalsConfig } from '@/services/goals';
import { eatenMacros, getDayMealState, getMealTargets, loadPlan } from '@/services/mealPlan';
import { getAllWorkoutLogs } from '@/services/workoutLogs';
import type { ComputedGoal } from '@/types';

/* ------------------------------------------------------------------ helpers */

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const num = (n: number, digits = 1) =>
  n.toLocaleString('el-GR', { maximumFractionDigits: digits, minimumFractionDigits: 0 });

function daysBetween(start: string, end: string): number {
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  return Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / 86400000);
}

/** First number (or midpoint of a range) in a label. */
function parseLabel(label: string): number | null {
  const nums = label.replace(/,/g, '.').match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  if (!nums.length) return null;
  // A trailing date in parentheses (e.g. "80 cm (12/11)") must not pollute the value.
  const beforeParen = label.split('(')[0].replace(/,/g, '.');
  const head = beforeParen.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? nums;
  return head.length >= 2 ? (head[0] + head[1]) / 2 : head[0];
}

const PROGRAM_DAYS = 91; // 3 months, as in services/goals milestones

interface Timeline {
  start: number;
  target: number;
  unit: string;
  digits?: number;
}

/**
 * Linear expectation over the 3-month program.
 * Monthly milestones are the linear values at ~1, ~2 and 3 months;
 * "expected now" is the linear value today; deviation compares the real
 * progress % with the expected progress % and is worded without shaming.
 */
function timelineInfo(t: Timeline, current: number | null, elapsedDays: number) {
  const { start, target, unit } = t;
  const digits = t.digits ?? 1;
  const frac = Math.max(0, Math.min(1, elapsedDays / PROGRAM_DAYS));
  const at = (f: number) => start + (target - start) * f;
  const expected = at(frac);
  const milestones = [at(1 / 3), at(2 / 3), target];
  const span = target - start;
  const progress =
    current === null || span === 0 ? 0 : clamp(((current - start) / span) * 100);
  const expectedPct = clamp(frac * 100);
  const weeksLeft = Math.max(1, Math.ceil((PROGRAM_DAYS - Math.max(0, elapsedDays)) / 7));
  const plannedWeekly = Math.abs(span) / 13;
  const neededWeekly =
    current === null ? plannedWeekly : Math.abs(target - current) / weeksLeft;

  let deviation: { label: string; tone: 'ahead' | 'pace' | 'behind' | 'none' };
  if (current === null) deviation = { label: 'Χρειάζεται μέτρηση', tone: 'none' };
  else if (elapsedDays < 0) deviation = { label: 'Δεν ξεκίνησε ακόμη', tone: 'none' };
  else if (progress >= 100) deviation = { label: '✓ Στόχος επιτεύχθηκε', tone: 'ahead' };
  else if (progress - expectedPct >= 10) deviation = { label: 'Μπροστά από τον ρυθμό', tone: 'ahead' };
  else if (progress - expectedPct >= -12) deviation = { label: 'Μέσα στον ρυθμό', tone: 'pace' };
  else deviation = { label: 'Λίγο πίσω, καλύπτεται', tone: 'behind' };

  const fmt = (v: number) => `${num(v, digits)}${unit ? ` ${unit}` : ''}`;
  return {
    progress,
    expectedLabel: fmt(expected),
    milestoneLabels: milestones.map(fmt),
    deviation,
    weeklyLabel:
      current !== null && progress < 100
        ? `Βήμα: ~${fmt(neededWeekly)}/εβδ. (πλάνο ${fmt(plannedWeekly)})`
        : `Βήμα πλάνου: ~${fmt(plannedWeekly)}/εβδ.`,
  };
}

/* ------------------------------------------------------------------ ring */

function Ring({ pct, size = 76 }: { pct: number; size?: number }) {
  const gid = useId().replace(/:/g, '');
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  const filled = (clamp(pct) / 100) * c;
  return (
    <div className="relative max-w-full shrink-0" style={{ width: size, height: size, maxWidth: '100%' }} aria-label={`Πρόοδος ${clamp(pct)}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="rgba(27,4,22,.72)" stroke="rgba(255,255,255,.14)" strokeWidth="7" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={`url(#${gid})`} strokeWidth="7" strokeLinecap="round"
          strokeDasharray={`${filled} ${c - filled}`}
          style={{ filter: 'drop-shadow(0 0 6px rgba(255,79,163,.85))', transition: 'stroke-dasharray .5s' }}
        />
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#B5179E" />
            <stop offset="60%" stopColor="#FF4FA3" />
            <stop offset="100%" stopColor="#FF8FC7" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="text-base font-extrabold tabular-nums text-white">{clamp(pct)}%</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ card */

interface GoalCardProps {
  icon: ReactNode;
  photo?: string;
  title: string;
  current: string;
  target: string;
  progress: number;
  remaining?: string;
  expected?: string;
  deviation?: { label: string; tone: 'ahead' | 'pace' | 'behind' | 'none' };
  milestones?: string[];
  weekly?: string;
  source: string;
  children?: ReactNode;
}

const toneClass = {
  ahead: 'border-fuchsia-300/50 bg-fuchsia-500/25 text-fuchsia-50',
  pace: 'border-pink-300/40 bg-pink-500/20 text-pink-50',
  behind: 'border-amber-300/40 bg-amber-500/15 text-amber-100',
  none: 'border-white/15 bg-primary-500/10 text-pink-100/70',
} as const;

function GoalCard(p: GoalCardProps) {
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-[1.35rem] border border-fuchsia-400/25 bg-[linear-gradient(160deg,rgba(122,30,95,.5),rgba(27,4,22,.94))] shadow-[0_0_10px_rgba(247,37,133,.09)]">
      <div className="relative h-20 shrink-0">
        {p.photo ? (
          <img src={p.photo} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(circle_at_top_right,rgba(255,79,163,.45),transparent_60%),linear-gradient(140deg,#7A1E5F,#2A0720)]" />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(27,4,22,.05),rgba(27,4,22,.88))]" />
        <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between gap-2">
          <h3 className="min-w-0 break-words text-[13px] font-extrabold leading-tight text-white">{p.title}</h3>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-2xl border border-pink-300/40 bg-[#2A0720]/80 text-pink-200 shadow-[0_0_12px_rgba(255,79,163,.4)]">
            {p.icon}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center gap-1.5 px-3 pb-3 pt-2 text-center">
        <Ring pct={p.progress} />
        <p className="text-sm leading-snug text-pink-100/85">
          <strong className="text-base tabular-nums text-white">{p.current}</strong>
          <span className="mx-1 text-pink-300">→</span>
          <span className="font-semibold tabular-nums">{p.target}</span>
        </p>
        {p.remaining && (
          <p className="max-w-full break-words rounded-2xl border border-pink-300/35 bg-pink-500/15 px-2 py-0.5 text-[10px] font-extrabold leading-snug text-pink-100">
            {p.remaining}
          </p>
        )}
        {p.expected && (
          <p className="text-[11px] leading-snug text-pink-100/65">
            Αναμενόμενο τώρα: <span className="font-bold tabular-nums text-pink-100">{p.expected}</span>
          </p>
        )}
        {p.deviation && (
          <p className={`max-w-full break-words rounded-2xl border px-2 py-0.5 text-[10px] font-bold leading-snug ${toneClass[p.deviation.tone]}`}>
            {p.deviation.label}
          </p>
        )}
        {p.milestones && (
          <div className="mt-1 grid w-full min-w-0 grid-cols-3 gap-1 text-[9px] [&>*]:min-w-0 leading-tight text-pink-100/60">
            {p.milestones.map((m, i) => (
              <span key={i} className="min-w-0 rounded-2xl bg-black/30 px-1 py-1">
                Μήνας {i + 1}
                <span className="block truncate font-bold tabular-nums text-pink-100">{m}</span>
              </span>
            ))}
          </div>
        )}
        {p.weekly && <p className="text-[11px] leading-snug text-pink-100/65">{p.weekly}</p>}
        <p className="mt-auto pt-1 text-[10px] leading-snug text-pink-100/45">{p.source}</p>
        {p.children}
      </div>
    </article>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h3 className="px-1 text-xs font-extrabold uppercase tracking-[0.16em] text-pink-200/80">{title}</h3>
      <div className="grid min-w-0 grid-cols-2 items-stretch gap-2.5 [&>*]:min-w-0 sm:gap-3">{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ photos */

const EXERCISE_PHOTO: Record<string, string> = {
  'hip-thrust': 'hip-thrust', rdl: 'romanian-deadlift', deadlift: 'deadlift',
  'leg-press': 'leg-press', kickback: 'cable-kickback',
  'assisted-pull-up': 'assisted-pull-up', 'seated-row': 'seated-row',
  'lat-pulldown': 'lat-pulldown', 'pallof-press': 'pallof-press',
  'wall-handstand': 'wall-handstand', 'hanging-knee-raise': 'hanging-knee-raise',
  'overhead-press': 'overhead-press', 'leg-curl': 'leg-curl', abduction: 'hip-abduction',
  'knee-isometric-leg-press': 'isometric-leg-press',
};

/* ------------------------------------------------------------------ section */

export default function GoalsSection() {
  const { todayDate: today, todayEntry, allEntries, updateTodayEntry } = useApp();
  const [revision, setRevision] = useState(0);
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [confirmStart, setConfirmStart] = useState(false);

  const data = useMemo(() => computeAllGoals(today), [today, revision]);
  const { config, milestones, goals, measurementGoals, exerciseGoals, kneeGoals, bodyCompositionRows, latestScan, allScans } = data;
  const weightGoal = goals[0];
  const elapsedDays = daysBetween(config.startDate, today);
  const weekNo = Math.max(1, Math.min(13, Math.floor(Math.max(0, elapsedDays) / 7) + 1));
  const month2Date = shiftDate(config.startDate, 61);

  /* ---- body: latest real weight (entry or scan, whichever newer) ---- */
  const weightEntries = Object.values(allEntries)
    .filter((e) => typeof e.weight === 'number' && e.weight > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const latestEntryWeight = weightEntries[weightEntries.length - 1];
  const useEntryWeight = latestEntryWeight && (!latestScan || latestEntryWeight.date >= latestScan.date);
  const currentWeight = useEntryWeight ? latestEntryWeight.weight! : latestScan?.scan.weight;
  const currentWeightDate = useEntryWeight ? latestEntryWeight.date : latestScan?.date;

  const weightTl = timelineInfo(
    { start: 69, target: 63, unit: 'kg' },
    currentWeight ?? null,
    elapsedDays,
  );

  const firstScan = allScans[0]?.scan;
  const bodyCards = bodyCompositionRows
    .filter((r) => r.id !== 'bc-weight' && r.id !== 'bc-waist-change' && r.currentLabel !== '–')
    .map((row) => {
      const start =
        row.id === 'bc-fat-pct' ? firstScan?.fatPct
        : row.id === 'bc-fat-kg' ? firstScan?.fatKg
        : row.id === 'bc-muscle-kg' ? firstScan?.muscleKg
        : undefined;
      const current = parseLabel(row.currentLabel);
      const target = parseLabel(row.target3m);
      const unit = row.id === 'bc-fat-pct' ? '%' : 'kg';
      const tl =
        start !== undefined && current !== null && target !== null
          ? timelineInfo({ start, target, unit }, current, elapsedDays)
          : null;
      return { row, current, target, unit, tl };
    });

  /* ---- computed goals (measurements / strength / knee) with real data ---- */
  const computedCard = (goal: ComputedGoal, icon: ReactNode, source: string) => {
    const start = parseLabel(goal.startLabel);
    const current = parseLabel(goal.currentLabel);
    const target = parseLabel(goal.target3mLabel);
    const unitMatch = goal.target3mLabel.match(/kg|cm|″|επαν\.|\/10/);
    const unit = unitMatch ? unitMatch[0] : '';
    const tl =
      start !== null && current !== null && target !== null && start !== target
        ? timelineInfo({ start, target, unit }, current, elapsedDays)
        : null;
    const photo = EXERCISE_PHOTO[goal.id]
      ? `/images/exercises/${EXERCISE_PHOTO[goal.id]}.jpg`
      : goal.category === 'knee'
        ? '/images/exercises/terminal-knee-extension.jpg'
        : undefined;
    return (
      <GoalCard
        key={goal.id}
        icon={icon}
        photo={photo}
        title={goal.title}
        current={goal.currentLabel}
        target={goal.target3mLabel}
        progress={tl ? tl.progress : goal.progress}
        remaining={
          goal.progress >= 100
            ? '✓ Στόχος επιτεύχθηκε'
            : current !== null && target !== null
              ? `Μένουν ${num(Math.abs(target - current))}${unit ? ` ${unit}` : ''}`
              : `Μένει ${100 - clamp(goal.progress)}% της διαδρομής`
        }
        expected={tl?.expectedLabel ?? (goal.id === 'knee-weekly-pain' ? '≤ 2/10 κάθε εβδομάδα' : undefined)}
        deviation={
          tl?.deviation ??
          (goal.id === 'knee-weekly-pain' && current !== null
            ? current <= 2
              ? { label: 'Μέσα στον ρυθμό', tone: 'pace' as const }
              : { label: 'Λίγο πάνω, παρακολουθούμε', tone: 'behind' as const }
            : undefined)
        }
        milestones={tl?.milestoneLabels}
        weekly={tl?.weeklyLabel ?? (goal.id === 'knee-weekly-pain' ? 'Μ.ό. τελευταίων 7 ημερών' : undefined)}
        source={`${source} · έναρξη ${goal.startLabel}`}
      />
    );
  };

  const realMeasurementGoals = measurementGoals.filter((g) => g.status !== 'no-data');
  const realExerciseGoals = exerciseGoals.filter((g) => g.status !== 'no-data');
  const realKneeGoals = kneeGoals.filter((g) => g.status !== 'no-data');

  /* ---- today / week ---- */
  const plan = loadPlan();
  const mealState = getDayMealState(today, plan);
  const proteinToday = eatenMacros(mealState.meals, mealState.eaten, plan.foods).protein;
  const mealTargets = getMealTargets(today, mealState.templateId);

  const monday = shiftDate(today, -((getDayOfWeekIndex(today) + 6) % 7));
  const workoutLogs = getAllWorkoutLogs();
  let workoutsThisWeek = 0;
  for (let i = 0; i < 7; i++) {
    const date = shiftDate(monday, i);
    if (date > today) break;
    const logged = Object.values(workoutLogs[date] ?? {}).some((log) => log.done || (log.setsDone ?? 0) > 0);
    const medal = allEntries[date]?.exercise && allEntries[date].exercise !== 'none';
    if (logged || medal) workoutsThisWeek++;
  }

  const germanToday = [todayEntry.germanNews, todayEntry.germanApp, todayEntry.germanReading].filter(Boolean).length;

  // Weekly review figures: last 7 days, recorded days only.
  let proteinSum = 0, proteinDays = 0, waterSum = 0, waterDays = 0, germanWeek = 0;
  for (let i = 0; i < 7; i++) {
    const date = shiftDate(today, -i);
    const st = getDayMealState(date, plan);
    const p = eatenMacros(st.meals, st.eaten, plan.foods).protein;
    if (p > 0) { proteinSum += p; proteinDays++; }
    const e = allEntries[date];
    if (e) {
      if (e.water > 0) { waterSum += e.water; waterDays++; }
      germanWeek += [e.germanNews, e.germanApp, e.germanReading].filter(Boolean).length;
    }
  }

  /* ---- weekly review summary over program goals ---- */
  const paceStates = [
    weightTl.deviation.tone,
    ...bodyCards.map((b) => b.tl?.deviation.tone ?? 'none'),
  ];
  const onPace = paceStates.filter((t) => t === 'pace' || t === 'ahead').length;
  const behind = paceStates.filter((t) => t === 'behind').length;

  return (
    <div className="min-w-0 space-y-3 animate-slide-up">
      <header className="rounded-[1.35rem] border border-pink-400/30 bg-[radial-gradient(circle_at_top_right,rgba(255,79,163,.35),transparent_55%),linear-gradient(145deg,#4A0E38,#1B0416)] p-3 shadow-[0_0_12px_rgba(247,37,133,.13)]">
        <div className="flex items-center gap-2.5">
          <Target className="text-pink-300" size={22} />
          <h2 className="text-xl font-extrabold text-white">Στόχοι</h2>
          <span className="ml-auto max-w-full break-words rounded-2xl border border-pink-300/35 bg-pink-500/15 px-2 py-0.5 text-[10px] font-extrabold text-pink-100">
            {elapsedDays < 0
              ? `Ξεκινά σε ${Math.abs(elapsedDays)} μέρες`
              : `Εβδομάδα ${weekNo}/13`}
          </span>
        </div>
        <p className="mt-1.5 text-sm leading-snug text-pink-100/75">
          Μετρήσιμοι και ρεαλιστικοί: πού είσαι, πού περιμένουμε να είσαι τώρα,
          και το μικρό βήμα κάθε εβδομάδας.
        </p>

        {!confirmStart ? (
          <button
            type="button"
            onClick={() => setConfirmStart(true)}
            className="mt-3 w-full rounded-2xl bg-[linear-gradient(90deg,#F72585,#B5179E)] px-4 py-3 text-base font-extrabold text-white shadow-[0_0_24px_rgba(247,37,133,.55)] transition active:scale-[0.98]"
          >
            ▶ Έναρξη προγράμματος
          </button>
        ) : (
          <div className="mt-3 rounded-2xl border border-pink-300/40 bg-black/30 p-3 text-center">
            <p className="text-sm font-bold text-white">Ξεκινάς το πρόγραμμα σήμερα;</p>
            <p className="mt-0.5 text-[11px] text-pink-100/70">Η έναρξη θα οριστεί σήμερα και οι στόχοι 3 μηνών θα μετρούν από εδώ.</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => { saveGoalsConfig({ startDate: today }); setConfirmStart(false); setRevision((r) => r + 1); }}
                className="rounded-2xl bg-[linear-gradient(90deg,#F72585,#B5179E)] px-3 py-2.5 text-sm font-extrabold text-white shadow-[0_0_18px_rgba(247,37,133,.5)] transition active:scale-[0.98]"
              >
                Ναι, έναρξη
              </button>
              <button
                type="button"
                onClick={() => setConfirmStart(false)}
                className="rounded-2xl border border-white/20 bg-primary-500/10 px-3 py-2.5 text-sm font-bold text-pink-100 transition active:scale-[0.98]"
              >
                Άκυρο
              </button>
            </div>
          </div>
        )}
        {elapsedDays >= 0 && (
          <p className="mt-2 text-center text-[11px] font-semibold text-pink-100/70">
            Έναρξη: {formatShortDate(config.startDate)} · Εβδομάδα {weekNo}/13 · Λήξη {formatShortDate(milestones.month3Date)}
          </p>
        )}

        <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[10px] leading-tight text-pink-100/60">
          {[
            ['Μήνας 1', milestones.month1Date],
            ['Μήνας 2', month2Date],
            ['Μήνας 3', milestones.month3Date],
          ].map(([label, date]) => (
            <span key={label} className="min-w-0 rounded-2xl bg-black/30 px-1 py-1.5">
              {label}
              <span className="block font-bold text-pink-100">{formatShortDate(date)}</span>
            </span>
          ))}
        </div>

        <p className="mt-3 flex items-start gap-2 rounded-2xl border border-primary-300/20 bg-black/25 px-3 py-2 text-xs leading-snug text-pink-100/80">
          <CalendarRange size={15} className="mt-0.5 shrink-0 text-pink-300" />
          <span>
            Εβδομαδιαία ανασκόπηση: {onPace} στόχοι σώματος μέσα στον ρυθμό
            {behind > 0 ? `, ${behind} λίγο πίσω — καλύπτεται με το εβδομαδιαίο βήμα` : ''}.
            Προπονήσεις εβδομάδας {workoutsThisWeek}/3.
          </span>
        </p>

        <label className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary-300/20 bg-black/25 px-3 py-2 text-xs text-pink-100/75">
          <span>Έναρξη τριμήνου · λήξη {formatShortDate(milestones.month3Date)}</span>
          <input
            type="date"
            value={config.startDate}
            onChange={(e) => {
              if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) {
                saveGoalsConfig({ startDate: e.target.value });
                setRevision((r) => r + 1);
              }
            }}
            className="min-w-0 rounded-2xl border border-pink-300/30 bg-[#2A0720] px-2 py-1.5 text-xs font-semibold text-white [color-scheme:dark]"
            aria-label="Ημερομηνία έναρξης στόχων"
          />
        </label>
      </header>

      <Section title="Σώμα · τρίμηνο">
        <GoalCard
          icon={<Scale size={17} />}
          photo="/images/glutes-legs.jpg"
          title="Βάρος"
          current={currentWeight !== undefined ? `${num(currentWeight)} kg` : 'Χωρίς μέτρηση'}
          target={weightGoal.target3mLabel}
          progress={weightTl.progress}
          remaining={
            currentWeight === undefined
              ? 'Χρειάζεται μέτρηση'
              : currentWeight <= 63
                ? '✓ Στόχος τριμήνου 63 kg επιτεύχθηκε'
                : `Μένουν ${num(currentWeight - 63)} kg για τα 63 kg`
          }
          expected={weightTl.expectedLabel}
          deviation={weightTl.deviation}
          milestones={weightTl.milestoneLabels}
          weekly={weightTl.weeklyLabel}
          source={`Τρίμηνο 69 → 63 kg · τελικός στόχος 59 kg${currentWeightDate ? ` · μέτρηση ${formatShortDate(currentWeightDate)}` : ''}`}
        >
          <button
            type="button"
            onClick={() => setScanModalOpen(true)}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-pink-300/40 bg-pink-500/25 px-2 py-2 text-xs font-bold text-white shadow-[0_0_14px_rgba(255,79,163,.3)] transition active:scale-[0.98]"
          >
            <Plus size={14} /> Μέτρηση σώματος
          </button>
        </GoalCard>

        {bodyCards.map(({ row, current, target, unit, tl }) => (
          <GoalCard
            key={row.id}
            icon={row.id === 'bc-muscle-kg' ? <TrendingUp size={17} /> : <Flame size={17} />}
            photo={row.id === 'bc-muscle-kg' ? '/images/hero-dumbbells.jpg' : '/images/back-workout.jpg'}
            title={row.title}
            current={row.currentLabel}
            target={row.target3m}
            progress={tl ? tl.progress : 0}
            remaining={
              current !== null && target !== null
                ? Math.abs(current - target) < 0.05
                  ? '✓ Στόχος επιτεύχθηκε'
                  : `Μένουν ${num(Math.abs(target - current))} ${unit}`
                : undefined
            }
            expected={tl?.expectedLabel}
            deviation={tl?.deviation}
            milestones={tl?.milestoneLabels}
            weekly={tl?.weeklyLabel}
            source={latestScan ? `Mescan ${formatShortDate(latestScan.date)} · στόχος πλάνου` : 'Mescan · στόχος πλάνου'}
          />
        ))}

        {realMeasurementGoals.map((goal) => computedCard(goal, <Ruler size={17} />, 'Μεζούρα'))}
      </Section>

      <Section title="Σήμερα & εβδομάδα">
        <GoalCard
          icon={<Beef size={17} />}
          photo="/images/foods/protein-shake.jpg"
          title="Πρωτεΐνη"
          current={`${num(proteinToday, 0)} g`}
          target={`${mealTargets.protein} g`}
          progress={mealTargets.protein > 0 ? (proteinToday / mealTargets.protein) * 100 : 0}
          remaining={proteinToday >= mealTargets.protein ? '✓ Στόχος επιτεύχθηκε' : `Μένουν ${num(mealTargets.protein - proteinToday, 0)} g ακόμη`}
          expected={`${mealTargets.protein} g / μέρα`}
          weekly={proteinDays > 0 ? `Μ.ό. 7 ημερών: ${num(proteinSum / proteinDays, 0)} g (${proteinDays} καταγραμμένες)` : 'Χωρίς καταγραφή γευμάτων ακόμη'}
          source="Στόχος από το πλάνο διατροφής"
        />
        <GoalCard
          icon={<Droplets size={17} />}
          title="Νερό"
          current={`${num(todayEntry.water, 2)} L`}
          target={`${num(todayEntry.waterGoal)} L`}
          progress={todayEntry.waterGoal > 0 ? (todayEntry.water / todayEntry.waterGoal) * 100 : 0}
          remaining={todayEntry.water >= todayEntry.waterGoal ? '✓ Στόχος επιτεύχθηκε' : `Μένουν ${num(todayEntry.waterGoal - todayEntry.water, 2)} L ακόμη`}
          expected={`${num(todayEntry.waterGoal)} L / μέρα`}
          weekly={waterDays > 0 ? `Μ.ό. 7 ημερών: ${num(waterSum / waterDays, 2)} L (${waterDays} καταγραμμένες)` : 'Χωρίς καταγραφή νερού ακόμη'}
          source="Ο στόχος νερού της ημέρας"
        >
          <label className="mt-2 flex w-full items-center justify-between gap-2 rounded-2xl border border-primary-300/20 bg-black/25 px-2.5 py-1.5 text-[11px] text-pink-100/75">
            <span>Στόχος (L)</span>
            <input
              type="number" min="0.5" max="5" step="0.25" value={todayEntry.waterGoal}
              onChange={(e) => {
                const value = Number(e.target.value);
                if (Number.isFinite(value) && value >= 0.5 && value <= 5) updateTodayEntry({ waterGoal: value });
              }}
              className="w-16 min-w-0 rounded-2xl border border-pink-300/30 bg-[#2A0720] px-2 py-1 text-right text-xs font-bold text-white"
              aria-label="Στόχος νερού σε λίτρα"
            />
          </label>
        </GoalCard>
        <GoalCard
          icon={<Dumbbell size={17} />}
          photo="/images/hero-dumbbells.jpg"
          title="Προπονήσεις"
          current={`${workoutsThisWeek}`}
          target="3+"
          progress={(workoutsThisWeek / 3) * 100}
          remaining={workoutsThisWeek >= 3 ? '✓ Στόχος εβδομάδας επιτεύχθηκε' : `Μένουν ${3 - workoutsThisWeek} αυτή την εβδομάδα`}
          expected="3 / εβδομάδα"
          weekly={`Εβδομάδα από ${formatShortDate(monday)} · ρυθμός τριμήνου 3+/εβδ.`}
          source="Στόχος προγράμματος"
        />
        <GoalCard
          icon={<BookOpen size={17} />}
          title="Γερμανικά"
          current={`${germanToday}/3`}
          target="3/3"
          progress={(germanToday / 3) * 100}
          remaining={germanToday >= 3 ? '✓ Στόχος επιτεύχθηκε' : `Μένουν ${3 - germanToday} από τα 3 σήμερα`}
          expected="3 / μέρα"
          weekly={`Τελευταίες 7 μέρες: ${germanWeek}/21`}
          source="Ημερήσια λίστα Γερμανικών"
        />
      </Section>

      {realExerciseGoals.length > 0 && (
        <Section title="Δύναμη · τρίμηνο">
          {realExerciseGoals.map((goal) => computedCard(goal, <Dumbbell size={17} />, 'Καλύτερη καταγραφή'))}
        </Section>
      )}

      {realKneeGoals.length > 0 && (
        <Section title="Γόνατο">
          {realKneeGoals.map((goal) => computedCard(goal, <HeartPulse size={17} />, 'Καταγραφές γόνατος'))}
        </Section>
      )}

      <p className="flex items-start gap-2 px-1 text-[11px] leading-snug text-pink-100/50">
        <Activity size={13} className="mt-0.5 shrink-0" />
        <span>
          Τα «αναμενόμενο τώρα» και τα μηνιαία ορόσημα είναι γραμμικά από την έναρξη έως τον στόχο
          τριμήνου του πλάνου. Μικρή απόκλιση είναι φυσιολογική· κοιτάμε τον ρυθμό της εβδομάδας, όχι μία μέρα.
        </span>
      </p>

      {scanModalOpen && (
        <BodyScanModal
          todayDate={today}
          onSaved={() => setRevision((r) => r + 1)}
          onClose={() => setScanModalOpen(false)}
        />
      )}
    </div>
  );
}
