import { useMemo, useState, type ReactNode } from 'react';
import { Activity, Beef, BookOpen, Droplets, Dumbbell, Plus, Scale, Target } from 'lucide-react';
import BodyScanModal from '@/components/BodyScanModal';
import { useApp } from '@/context/AppContext';
import { formatShortDate, getDayOfWeekIndex, shiftDate } from '@/services/dates';
import { computeAllGoals, saveGoalsConfig } from '@/services/goals';
import { eatenMacros, getDayMealState, getMealTargets, loadPlan } from '@/services/mealPlan';
import { getAllWorkoutLogs } from '@/services/workoutLogs';
import type { ComputedGoal } from '@/types';

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const num = (n: number, digits = 1) =>
  n.toLocaleString('el-GR', { maximumFractionDigits: digits, minimumFractionDigits: 0 });

interface GoalCardProps {
  icon: ReactNode;
  title: string;
  current: string;
  target: string;
  progress: number;
  period: string;
  source: string;
  detail?: string;
  remaining?: string;
  children?: ReactNode;
}

function GoalCard({ icon, title, current, target, progress, period, source, detail, remaining, children }: GoalCardProps) {
  const pct = clamp(progress);
  return (
    <article className="min-w-0 rounded-3xl border border-fuchsia-400/25 bg-[linear-gradient(145deg,rgba(122,30,95,.55),rgba(27,4,22,.92))] p-4 shadow-[0_0_24px_rgba(247,37,133,.16)]">
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-pink-300/35 bg-pink-500/20 text-pink-200 shadow-[0_0_16px_rgba(255,79,163,.35)]">
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 className="font-bold leading-tight text-white">{title}</h3>
            <span className="text-xs font-bold tabular-nums text-pink-200">{pct}%</span>
          </div>
          <p className="mt-1 text-sm text-pink-100/85">
            <strong className="text-lg tabular-nums text-white">{current}</strong>
            <span className="mx-1.5 text-pink-300">→</span>
            <span className="font-semibold tabular-nums">{target}</span>
          </p>
          {remaining && (
            <p className="mt-1 inline-block rounded-full border border-pink-300/35 bg-pink-500/15 px-2.5 py-0.5 text-xs font-extrabold text-pink-100">
              {remaining}
            </p>
          )}
          {detail && <p className="mt-0.5 text-xs leading-snug text-pink-100/65">{detail}</p>}
        </div>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-black/45" aria-label={`Πρόοδος ${pct}%`}>
        <div
          className="h-full rounded-full bg-[linear-gradient(90deg,#B5179E,#FF4FA3,#FF8FC7)] shadow-[0_0_12px_rgba(255,79,163,.8)] transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-[11px] text-pink-100/60">
        <span>{period}</span>
        <span>{source}</span>
      </div>
      {children}
    </article>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h3 className="px-1 text-xs font-extrabold uppercase tracking-[0.16em] text-pink-200/80">{title}</h3>
      {children}
    </section>
  );
}

function computedCard(goal: ComputedGoal, period: string, source: string) {
  return (
    <GoalCard
      key={goal.id}
      icon={<Dumbbell size={20} />}
      title={goal.title}
      current={goal.currentLabel}
      target={goal.target3mLabel}
      progress={goal.progress}
      period={period}
      source={source}
      remaining={goal.progress >= 100 ? '✓ Στόχος επιτεύχθηκε' : `Μένει ${100 - clamp(goal.progress)}% της διαδρομής`}
      detail={`Έναρξη ${goal.startLabel}${goal.note ? ` · ${goal.note}` : ''}`}
    />
  );
}

export default function GoalsSection() {
  const { todayDate: today, todayEntry, allEntries, updateTodayEntry } = useApp();
  const [revision, setRevision] = useState(0);
  const [scanModalOpen, setScanModalOpen] = useState(false);

  const data = useMemo(() => computeAllGoals(today), [today, revision]);
  const { config, milestones, goals, measurementGoals, exerciseGoals, kneeGoals, bodyCompositionRows, latestScan } = data;
  const period = `3 μήνες · έως ${formatShortDate(milestones.month3Date)}`;
  const weightGoal = goals[0];

  // Latest real weight: daily entry or body scan, whichever is newer.
  const weightEntries = Object.values(allEntries)
    .filter((e) => typeof e.weight === 'number' && e.weight > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const latestEntryWeight = weightEntries[weightEntries.length - 1];
  const scanWeight = latestScan?.scan.weight;
  const useEntryWeight =
    latestEntryWeight && (!latestScan || latestEntryWeight.date >= latestScan.date);
  const currentWeight = useEntryWeight ? latestEntryWeight.weight! : scanWeight;
  const currentWeightDate = useEntryWeight ? latestEntryWeight.date : latestScan?.date;
  const weightProgress =
    currentWeight !== undefined ? clamp(((69 - currentWeight) / (69 - 65)) * 100) : weightGoal.progress;

  // Today's protein from the actual meal log and today's plan target.
  const plan = loadPlan();
  const mealState = getDayMealState(today, plan);
  const proteinToday = eatenMacros(mealState.meals, mealState.eaten, plan.foods).protein;
  const mealTargets = getMealTargets(today, mealState.templateId);

  // Workouts in the current Mon–Sun week, from workout logs or exercise medal.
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
  const realExerciseGoals = exerciseGoals.filter((g) => g.status !== 'no-data');
  const realKneeGoals = kneeGoals.filter((g) => g.status !== 'no-data');
  const realMeasurementGoals = measurementGoals.filter((g) => g.status !== 'no-data');
  // Body-composition rows other than weight (weight has its own card above).
  const bodyRows = bodyCompositionRows.filter((r) => r.id !== 'bc-weight' && r.currentLabel !== '–');

  return (
    <div className="min-w-0 space-y-5 animate-slide-up">
      <header className="rounded-3xl border border-pink-400/30 bg-[radial-gradient(circle_at_top_right,rgba(255,79,163,.35),transparent_55%),linear-gradient(145deg,#4A0E38,#1B0416)] p-4 shadow-[0_0_28px_rgba(247,37,133,.22)]">
        <div className="flex items-center gap-2.5">
          <Target className="text-pink-300" size={22} />
          <h2 className="text-xl font-extrabold text-white">Στόχοι</h2>
        </div>
        <p className="mt-1.5 text-sm leading-snug text-pink-100/75">
          Μόνο μετρήσιμοι στόχοι από το πλάνο και τις καταγραφές σου, με τωρινή τιμή και πρόοδο.
        </p>
        <label className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/25 px-3 py-2 text-xs text-pink-100/75">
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
            className="min-w-0 rounded-lg border border-pink-300/30 bg-[#2A0720] px-2 py-1.5 text-xs font-semibold text-white [color-scheme:dark]"
            aria-label="Ημερομηνία έναρξης στόχων"
          />
        </label>
      </header>

      <Section title="Σήμερα & εβδομάδα">
        <GoalCard
          icon={<Beef size={20} />}
          title="Πρωτεΐνη σήμερα"
          current={`${num(proteinToday, 0)} g`}
          target={`${mealTargets.protein} g`}
          progress={mealTargets.protein > 0 ? (proteinToday / mealTargets.protein) * 100 : 0}
          period="Σήμερα"
          source="Στόχος από το πλάνο διατροφής"
          remaining={proteinToday >= mealTargets.protein ? '✓ Στόχος επιτεύχθηκε' : `Μένουν ${num(mealTargets.protein - proteinToday, 0)} g ακόμη`}
          detail={proteinToday > 0 ? 'Από τα καταγραμμένα γεύματα' : 'Δεν έχει καταγραφεί γεύμα ακόμη'}
        />
        <GoalCard
          icon={<Droplets size={20} />}
          title="Νερό σήμερα"
          current={`${num(todayEntry.water, 2)} L`}
          target={`${num(todayEntry.waterGoal)} L`}
          progress={todayEntry.waterGoal > 0 ? (todayEntry.water / todayEntry.waterGoal) * 100 : 0}
          period="Σήμερα"
          source="Ο στόχος νερού της ημέρας"
          remaining={todayEntry.water >= todayEntry.waterGoal ? '✓ Στόχος επιτεύχθηκε' : `Μένουν ${num(todayEntry.waterGoal - todayEntry.water, 2)} L ακόμη`}
        >
          <label className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/25 px-3 py-2 text-xs text-pink-100/75">
            <span>Αλλαγή στόχου (L)</span>
            <input
              type="number"
              min="0.5"
              max="5"
              step="0.25"
              value={todayEntry.waterGoal}
              onChange={(e) => {
                const value = Number(e.target.value);
                if (Number.isFinite(value) && value >= 0.5 && value <= 5) updateTodayEntry({ waterGoal: value });
              }}
              className="w-20 rounded-lg border border-pink-300/30 bg-[#2A0720] px-2 py-1.5 text-right text-xs font-bold text-white"
              aria-label="Στόχος νερού σε λίτρα"
            />
          </label>
        </GoalCard>
        <GoalCard
          icon={<Dumbbell size={20} />}
          title="Προπονήσεις εβδομάδας"
          current={`${workoutsThisWeek}`}
          target="3+"
          progress={(workoutsThisWeek / 3) * 100}
          period={`Εβδομάδα από ${formatShortDate(monday)}`}
          source="Στόχος προγράμματος 3+/εβδ."
          remaining={workoutsThisWeek >= 3 ? '✓ Στόχος εβδομάδας επιτεύχθηκε' : `Μένουν ${3 - workoutsThisWeek} προπονήσεις αυτή την εβδομάδα`}
        />
        <GoalCard
          icon={<BookOpen size={20} />}
          title="Γερμανικά σήμερα"
          current={`${germanToday}/3`}
          target="3/3"
          progress={(germanToday / 3) * 100}
          period="Σήμερα"
          source="Ημερήσια λίστα Γερμανικών"
          remaining={germanToday >= 3 ? '✓ Στόχος επιτεύχθηκε' : `Μένουν ${3 - germanToday} από τα 3 σήμερα`}
        />
      </Section>

      <Section title="Σώμα · τρίμηνο">
        <GoalCard
          icon={<Scale size={20} />}
          title="Βάρος"
          current={currentWeight !== undefined ? `${num(currentWeight)} kg` : 'Χωρίς μέτρηση'}
          target={weightGoal.target3mLabel}
          progress={weightProgress}
          period={period}
          source="Στόχος πλάνου 69 → 64–65 kg"
          remaining={
            currentWeight === undefined
              ? 'Χρειάζεται μέτρηση για να φανεί η απόσταση'
              : currentWeight <= 65
                ? '✓ Μέσα στον στόχο 64–65 kg'
                : `Μένουν ${num(currentWeight - 65)} kg για τα 65 kg`
          }
          detail={
            currentWeightDate
              ? `Τελευταία μέτρηση ${formatShortDate(currentWeightDate)}`
              : 'Καταγραφή μέτρησης για να ξεκινήσει η πρόοδος'
          }
        >
          <button
            type="button"
            onClick={() => setScanModalOpen(true)}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-pink-300/40 bg-pink-500/25 px-3 py-2.5 text-sm font-bold text-white shadow-[0_0_16px_rgba(255,79,163,.3)] transition active:scale-[0.98]"
          >
            <Plus size={16} /> Καταγραφή μέτρησης σώματος
          </button>
        </GoalCard>
        {bodyRows.map((row) => {
          const first = data.allScans[0]?.scan;
          const start =
            row.id === 'bc-fat-pct' ? first?.fatPct
            : row.id === 'bc-fat-kg' ? first?.fatKg
            : row.id === 'bc-muscle-kg' ? first?.muscleKg
            : undefined;
          const current = Number.parseFloat(row.currentLabel.replace(',', '.'));
          const targetNums = row.target3m.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];
          const target = targetNums.length ? targetNums.reduce((a, b) => a + b, 0) / targetNums.length : NaN;
          const progress =
            start !== undefined && Number.isFinite(current) && Number.isFinite(target) && target !== start
              ? clamp(((current - start) / (target - start)) * 100)
              : 0;
          return (
            <GoalCard
              key={row.id}
              icon={<Activity size={20} />}
              title={row.title}
              current={row.currentLabel}
              target={row.target3m}
              progress={progress}
              period={period}
              source={latestScan ? `Τελευταίο Mescan ${formatShortDate(latestScan.date)}` : 'Mescan'}
              remaining={
                Number.isFinite(current) && Number.isFinite(target)
                  ? Math.abs(current - target) < 0.05
                    ? '✓ Στόχος επιτεύχθηκε'
                    : `Απόσταση από στόχο: ${num(Math.abs(current - target))}`
                  : undefined
              }
              detail={start !== undefined ? `Έναρξη ${num(start)}` : 'Η πρόοδος θα φανεί με την επόμενη μέτρηση'}
            />
          );
        })}
        {realMeasurementGoals.map((goal) => computedCard(goal, period, 'Μεζούρα'))}
      </Section>

      {realExerciseGoals.length > 0 && (
        <Section title="Δύναμη · τρίμηνο">
          {realExerciseGoals.map((goal) => computedCard(goal, period, 'Καλύτερη καταγραφή'))}
        </Section>
      )}

      {realKneeGoals.length > 0 && (
        <Section title="Γόνατο">
          {realKneeGoals.map((goal) => computedCard(goal, period, 'Καταγραφές γόνατος'))}
        </Section>
      )}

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
