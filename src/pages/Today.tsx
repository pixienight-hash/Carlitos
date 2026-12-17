import { useEffect, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { formatGreekDateString, kneeStatusOptions, headacheStatusOptions } from '@/data/constants';
import { calculateDailyScore, getStreak } from '@/services/analytics';
import { hasDayWorkoutOverride, resetDayWorkout, resolveDayWorkout, setDayPlan } from '@/services/daySchedule';
import ProgressRing from '@/components/ProgressRing';
import MoodPicker from '@/components/MoodPicker';
import WorkoutCard from '@/components/WorkoutCard';
import WorkoutPicker from '@/components/WorkoutPicker';
import DayMealsCard from '@/components/DayMealsCard';
import type { ScreenName, KneeStatus, HeadacheStatus, BowelStatus } from '@/types';
import { ArrowLeftRight, BookOpen, Brain, Check, Droplet, Flame, Footprints, Heart, Flower2, Minus, Pencil, Plus, Radio, RefreshCw, Scale, Smartphone, Sparkles, Utensils, Sun, Pill, Zap } from 'lucide-react';
import { useMealPlan } from '@/hooks/useMealPlan';
import { getDayLogs } from '@/services/workoutLogs';

interface TodayProps {
  onNavigate: (screen: ScreenName) => void;
  onOpenWorkout: (workoutId: string) => void;
}

// Only meals expand (its slot list); everything else is directly tappable
// small symmetric boxes, per Maria: no popup windows for wellness/self-care.

// Today = the mockup, and the mockup controls ARE the controls.
// No duplicate old cards below, no scroll-to-old-card buttons:
// tapping a card expands its real controls inline.
export default function Today({ onOpenWorkout }: TodayProps) {
  const { todayDate, todayEntry, updateTodayEntry } = useApp();
  const [mealsOpen, setMealsOpen] = useState(false);
  const [workoutPickerOpen, setWorkoutPickerOpen] = useState(false);
  const { dayName, dateStr } = formatGreekDateString(todayDate);
  const score = calculateDailyScore(todayEntry);
  const streak = getStreak(todayDate);
  const todayWorkout = resolveDayWorkout(todayDate);

  useEffect(() => { setMealsOpen(false); setWorkoutPickerOpen(false); }, [todayDate]);

    const selfCareCount = [todayEntry.skincareFace, todayEntry.skincareBody, todayEntry.teeth].filter(Boolean).length;
  const selfCarePct = Math.round((selfCareCount / 3) * 100);
  const germanCount = [todayEntry.germanNews, todayEntry.germanApp, todayEntry.germanReading].filter(Boolean).length;
  const { dayState: mealDayState } = useMealPlan(todayDate);
  const mealEatenCount = mealDayState.meals.filter((m) => mealDayState.eaten[m.id]).length;
  const mealDisplayCount = mealEatenCount + (mealDayState.freeText.trim() && mealEatenCount === 0 ? 1 : 0);
  const mealDisplayTotal = Math.max(mealDayState.meals.length, mealDisplayCount, 1);
  const dayLogs = getDayLogs(todayDate);
  const workoutDoneCount = todayWorkout ? (todayWorkout.exercises ?? []).filter((ex) => dayLogs[ex.id]?.done).length : 0;
  const wellnessCount = [
    todayEntry.knee !== null, todayEntry.headache !== null, todayEntry.cycleDay !== null,
    todayEntry.bowel !== null, typeof todayEntry.weight === 'number' && todayEntry.weight > 0,
  ].filter(Boolean).length;
  // Medal cards were removed as duplicates; derive them from real activity
  // so the daily score does not punish Maria for controls that no longer exist.
  useEffect(() => {
    const patch: Partial<typeof todayEntry> = {};
    if (workoutDoneCount > 0 && !todayEntry.exercise) patch.exercise = 'silver';
    if (mealDisplayCount > 0 && !todayEntry.nutrition) patch.nutrition = 'silver';
    if (Object.keys(patch).length > 0) updateTodayEntry(patch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workoutDoneCount, mealDisplayCount]);

  const adjustWater = (delta: number) =>
    updateTodayEntry({ water: Math.max(0, Math.round((todayEntry.water + delta) * 100) / 100) });

  // Small symmetric directly-tappable boxes (German, self-care).
  const smallToggles = (items: { key: string; label: string; value: boolean; Icon: typeof Radio }[]) => (
    <div className="grid grid-cols-3 gap-2.5 min-w-0 [&>*]:min-w-0">
      {items.map((item) => (
        <button key={item.key} type="button" aria-pressed={item.value}
          onClick={() => updateTodayEntry({ [item.key]: !item.value } as Partial<typeof todayEntry>)}
          className={`flex aspect-[4/3] flex-col items-center justify-center gap-1.5 rounded-3xl border px-1.5 py-2 text-center active:scale-95 transition-all ${
            item.value
              ? 'border-primary-200/80 bg-gradient-to-b from-primary-500/35 to-violet-900/40 shadow-[0_0_16px_rgba(247,37,133,0.5)]'
              : 'border-primary-300/25 bg-primary-500/[0.07]'}`}>
          <span className={`flex h-8 w-8 items-center justify-center rounded-full border ${item.value ? 'border-primary-200/70 bg-white/15 shadow-[0_0_12px_rgba(255,79,163,0.7)]' : 'border-primary-300/30 bg-primary-500/10'}`}>
            {item.value ? <Check size={15} className="text-white" strokeWidth={3.5} /> : <item.Icon size={15} className="text-primary-300" />}
          </span>
          <span className="text-[11px] font-bold leading-tight text-white">{item.label}</span>
        </button>
      ))}
    </div>
  );

  const sectionTitle = (icon: React.ReactNode, title: string, badge?: string) => (
    <div className="mb-2.5 flex items-center justify-between gap-2">
      <h2 className="flex min-w-0 items-center gap-2 text-base font-extrabold text-white">{icon}{title}</h2>
      {badge && <span className="shrink-0 rounded-full border border-primary-300/40 bg-primary-500/15 px-2.5 py-0.5 text-xs font-extrabold text-primary-100 tabular-nums">{badge}</span>}
    </div>
  );

  // Wellness status box: label on top, equal mini-pills below, direct tap.
  const statusBox = <T extends string>(title: string, Icon: typeof Radio,
    options: { status: T; labelEl: string }[], value: T | null, onPick: (s: T) => void) => (
    <div className="card flex min-w-0 flex-col p-3">
      <p className="mb-2 flex items-center gap-1.5 text-[13px] font-extrabold text-white"><Icon size={15} className="shrink-0 text-primary-300" />{title}</p>
      <div className="mt-auto grid min-w-0 gap-1.5 [&>*]:min-w-0" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }}>
        {options.map((opt) => (
          <button key={opt.status} type="button" aria-pressed={value === opt.status} onClick={() => onPick(opt.status)}
            className={`neon-pill tap-target !px-1 !py-1.5 !text-[11px] ${value === opt.status ? 'neon-pill-on' : ''}`}>
            {opt.labelEl}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen pb-nav w-full max-w-[100vw] overflow-x-hidden">
      <div className="safe-top px-5 pt-6 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white">Carlito<span className="text-primary-400">.</span></h1>
            <p className="mt-1 text-sm font-semibold text-primary-100/80">
              {dayName} {dateStr}
              {streak > 0 && <span className="ml-2 inline-flex items-center gap-1 text-amber-300 font-bold"><Flame size={14} /> {streak}</span>}
            </p>
          </div>
          <ProgressRing value={score.total} size={76} strokeWidth={7} color="#FF4FA3" gradientColors={['#FF8FC7', '#F72585']} glow>
            <span className="text-lg font-extrabold text-white tabular-nums leading-none">{score.total}<span className="text-[10px] text-primary-200/80">/100</span></span>
          </ProgressRing>
        </div>
      </div>

      <div className="px-4 space-y-3 w-full min-w-0">
        {todayWorkout && (
          <div className="animate-slide-up">
            <WorkoutCard workout={todayWorkout} onClick={() => onOpenWorkout(todayWorkout.id)}
              actionLabel={todayWorkout.type === 'rest' ? 'Προβολή' : workoutDoneCount > 0 ? 'Συνέχεια' : 'Έναρξη'}
              progressLabel={`${workoutDoneCount}/${(todayWorkout.exercises ?? []).length}`} />
            <button onClick={() => setWorkoutPickerOpen(true)}
              className="mt-2 w-full text-center text-xs font-semibold text-primary-300/90 inline-flex items-center justify-center gap-1.5 py-1">
              <ArrowLeftRight size={13} /> Άλλαγή προπόνησης
            </button>
          </div>
        )}

        {/* Water + Meals: smaller, square, symmetric */}
        <div className="grid grid-cols-2 gap-3 min-w-0 [&>*]:min-w-0">
          <div className="card flex aspect-square flex-col items-center justify-center p-3">
            <h2 className="mb-1.5 text-base font-extrabold text-white">Νερό</h2>
            <div className="relative">
              <ProgressRing value={todayEntry.waterGoal > 0 ? Math.min(100, (todayEntry.water / todayEntry.waterGoal) * 100) : 0}
                size={96} strokeWidth={9} color="#FF4FA3" gradientColors={['#FF8FC7', '#F72585']} glow>
                <span className="text-xl font-extrabold leading-none text-white tabular-nums">
                  {todayEntry.water.toLocaleString('el-GR', { maximumFractionDigits: 2 })} L
                </span>
                <span className="mt-1 text-[10px] font-semibold text-primary-200/70">από {todayEntry.waterGoal.toLocaleString('el-GR')} L</span>
              </ProgressRing>
              <button onClick={() => adjustWater(-0.25)} aria-label="Μείον 250 ml"
                className="absolute left-0 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-primary-300/50 bg-base-700/90 text-white active:scale-90"><Minus size={15} /></button>
              <button onClick={() => adjustWater(0.25)} aria-label="Συν 250 ml"
                className="absolute right-0 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-primary-300/50 bg-base-700/90 text-white active:scale-90"><Plus size={15} /></button>
            </div>
            <span className="mt-1.5 text-[11px] font-semibold text-primary-200/70">± 250 ml</span>
          </div>

          <div className={`card flex aspect-square flex-col items-center justify-center p-3 ${mealsOpen ? 'border-primary-300/60' : ''}`}>
            <h2 className="mb-1.5 text-base font-extrabold text-white">Γεύματα</h2>
            <ProgressRing value={(mealDisplayCount / mealDisplayTotal) * 100} size={96} strokeWidth={9}
              color="#C77DFF" gradientColors={['#E0AAFF', '#9D4EDD']} glow>
              <Utensils size={18} className="mb-0.5 text-primary-200" />
              <span className="text-2xl font-extrabold leading-none text-white tabular-nums">{mealDisplayCount}/{mealDisplayTotal}</span>
            </ProgressRing>
            <button onClick={() => setMealsOpen((o) => !o)} aria-expanded={mealsOpen}
              className="mt-1.5 rounded-full border border-primary-300/40 bg-primary-500/15 px-4 py-1.5 text-xs font-bold text-primary-100 active:scale-95">
              {mealsOpen ? 'Κλείσιμο' : 'Καταγραφή'}
            </button>
          </div>
        </div>

        {mealsOpen && (
          <div className="animate-slide-up"><DayMealsCard key={todayDate} date={todayDate} water={todayEntry.water} waterGoal={todayEntry.waterGoal} /></div>
        )}

        {/* Supplements: three equal symmetric boxes */}
        <div className="card p-3.5">
          {sectionTitle(<Sparkles size={17} className="text-primary-300" />, 'Συμπληρώματα')}
          <div className="grid grid-cols-3 gap-2.5 min-w-0 [&>*]:min-w-0">
            {[
              { key: 'protein' as const, label: 'D3+K2', value: todayEntry.protein, Icon: Sun },
              { key: 'creatine' as const, label: 'Κρεατίνη 5g', value: todayEntry.creatine, Icon: Zap },
              { key: 'magnesium' as const, label: 'Μαγνήσιο', value: todayEntry.magnesium, Icon: Pill },
            ].map((item) => (
              <button key={item.key} type="button" aria-pressed={item.value}
                onClick={() => updateTodayEntry({ [item.key]: !item.value } as Partial<typeof todayEntry>)}
                className={`flex aspect-[4/3] flex-col items-center justify-center gap-1.5 rounded-3xl border px-1.5 py-2 text-center active:scale-95 transition-all ${
                  item.value
                    ? 'border-primary-200/80 bg-gradient-to-b from-primary-500/35 to-violet-900/40 shadow-[0_0_16px_rgba(247,37,133,0.5)]'
                    : 'border-primary-300/25 bg-primary-500/[0.07]'}`}>
                <span className={`flex h-8 w-8 items-center justify-center rounded-full border ${item.value ? 'border-primary-200/70 bg-white/15 shadow-[0_0_12px_rgba(255,79,163,0.7)]' : 'border-primary-300/30 bg-primary-500/10'}`}>
                  {item.value ? <Check size={15} className="text-white" strokeWidth={3.5} /> : <item.Icon size={15} className="text-primary-300" />}
                </span>
                <span className="text-[11px] font-bold leading-tight text-white">{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* German + Self-care: small direct boxes, no popup */}
        <div className="card p-3.5">
          {sectionTitle(<BookOpen size={17} className="text-primary-300" />, 'Γερμανικά', `${germanCount}/3`)}
          {smallToggles([
            { key: 'germanNews', label: 'Νέα', value: todayEntry.germanNews, Icon: Radio },
            { key: 'germanApp', label: 'Ασκήσεις app', value: todayEntry.germanApp, Icon: Smartphone },
            { key: 'germanReading', label: 'Ανάγνωση', value: todayEntry.germanReading, Icon: BookOpen },
          ])}
        </div>
        <div className="card p-3.5">
          {sectionTitle(<Flower2 size={17} className="text-primary-300" />, 'Self-care', `${selfCarePct}%`)}
          {smallToggles([
            { key: 'skincareFace', label: 'Προσώπου', value: todayEntry.skincareFace, Icon: Sparkles },
            { key: 'skincareBody', label: 'Σώματος', value: todayEntry.skincareBody, Icon: Droplet },
            { key: 'teeth', label: 'Δόντια', value: todayEntry.teeth, Icon: Sparkles },
          ])}
        </div>

        {/* Wellness: separate small discrete boxes below, no window */}
        <div className="card p-3.5">
          {sectionTitle(<Heart size={17} className="text-primary-300" />, 'Wellness', `${wellnessCount}/5`)}
          <div className="grid grid-cols-6 gap-2.5 min-w-0 [&>*]:min-w-0">
            <div className="col-span-3 min-w-0">{statusBox('Γόνατο', Footprints, kneeStatusOptions, todayEntry.knee, (st) => updateTodayEntry({ knee: st as KneeStatus }))}</div>
            <div className="col-span-3 min-w-0">{statusBox('Πονοκέφαλος', Brain, headacheStatusOptions, todayEntry.headache, (st) => updateTodayEntry({ headache: st as HeadacheStatus }))}</div>
            <div className="col-span-2 min-w-0">{statusBox('Εντέρου', RefreshCw, [{ status: 'yes' as const, labelEl: 'Ναι' }, { status: 'no' as const, labelEl: 'Όχι' }], todayEntry.bowel, (st) => updateTodayEntry({ bowel: st as Exclude<BowelStatus, null> }))}</div>
            <div className="card col-span-2 flex min-w-0 flex-col p-3">
              <p className="mb-2 flex items-center gap-1.5 text-[13px] font-extrabold text-white"><Scale size={15} className="shrink-0 text-primary-300" />Βάρος</p>
              <input type="number" step="0.1" min={30} max={200} inputMode="decimal" placeholder="kg" aria-label="Βάρος σε κιλά"
                value={todayEntry.weight ?? ''}
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  if (!raw) { updateTodayEntry({ weight: null }); return; }
                  const val = parseFloat(raw.replace(',', '.'));
                  if (Number.isFinite(val) && val > 0) updateTodayEntry({ weight: Math.round(val * 10) / 10 });
                }}
                className="neon-input mt-auto !px-2 !py-1.5 text-center tabular-nums" />
            </div>
            <div className="card col-span-2 flex min-w-0 flex-col items-center p-3">
              <p className="mb-1.5 flex items-center gap-1.5 text-[13px] font-extrabold text-white"><Droplet size={15} className="shrink-0 text-primary-300" />Κύκλος</p>
              <div className="mt-auto flex items-center justify-center gap-1">
                <button type="button" aria-label="Μείον ημέρα κύκλου"
                  onClick={() => updateTodayEntry({ cycleDay: Math.max(1, (todayEntry.cycleDay ?? 1) - 1) })}
                  className="neon-stepper !h-7 !w-7 !rounded-full">−</button>
                <span className="neon-cycle-ring !h-[52px] !w-[52px]" aria-label={todayEntry.cycleDay ? `Ημέρα κύκλου ${todayEntry.cycleDay}` : 'Ημέρα κύκλου δεν έχει καταγραφεί'}>
                  <span className="neon-cycle-core">
                    <span className="text-lg font-extrabold leading-none tabular-nums">{todayEntry.cycleDay ?? '–'}</span>
                    <span className="text-[8px] font-extrabold uppercase tracking-[0.14em] text-primary-200">ημέρα</span>
                  </span>
                </span>
                <button type="button" aria-label="Συν ημέρα κύκλου"
                  onClick={() => updateTodayEntry({ cycleDay: Math.min(45, (todayEntry.cycleDay ?? 0) + 1) })}
                  className="neon-stepper !h-7 !w-7 !rounded-full">+</button>
              </div>
            </div>
          </div>
          <p className="mt-2.5 text-center text-[10px] font-semibold text-primary-200/50">Παρατήρηση, όχι ιατρική διάγνωση.</p>
        </div>

        {/* Mood full width, Notes symmetric inline, no arrow */}
        <div className="card p-3.5">
          <h2 className="mb-2 text-base font-extrabold text-white">Πώς νιώθεις;</h2>
          <MoodPicker value={todayEntry.mood} onChange={(mood) => updateTodayEntry({ mood })} />
        </div>
        <div className="card space-y-3 p-3.5">
          {sectionTitle(<Pencil size={16} className="text-primary-300" />, 'Σημειώσεις')}
          <textarea value={todayEntry.notes} onChange={(e) => updateTodayEntry({ notes: e.target.value })}
            placeholder="Σημειώσεις για σήμερα..." rows={3} aria-label="Σημειώσεις για σήμερα"
            className="neon-input resize-none" />
          <textarea value={todayEntry.moodNote} onChange={(e) => updateTodayEntry({ moodNote: e.target.value })}
            placeholder="Σημείωση διάθεσης..." rows={2} aria-label="Σημείωση διάθεσης"
            className="neon-input resize-none" />
        </div>
      </div>

      {workoutPickerOpen && (
        <WorkoutPicker selectedId={todayWorkout?.id ?? null} hasChoice={hasDayWorkoutOverride(todayDate)}
          onPick={(workoutId) => { setDayPlan(todayDate, workoutId); setWorkoutPickerOpen(false); }}
          onReset={() => { resetDayWorkout(todayDate); setWorkoutPickerOpen(false); }}
          onClose={() => setWorkoutPickerOpen(false)} />
      )}
    </div>
  );
}
