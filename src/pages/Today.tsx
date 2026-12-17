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
import { ArrowLeftRight, BookOpen, Brain, Check, ChevronDown, Droplet, Flame, Footprints, Heart, Flower2, Minus, Pencil, Plus, Radio, RefreshCw, Scale, Smartphone, Sparkles, Utensils, Sun, Pill, Zap } from 'lucide-react';
import { useMealPlan } from '@/hooks/useMealPlan';
import { getDayLogs } from '@/services/workoutLogs';

interface TodayProps {
  onNavigate: (screen: ScreenName) => void;
  onOpenWorkout: (workoutId: string) => void;
}

type Panel = 'meals' | 'german' | 'selfcare' | 'wellness' | 'notes' | null;

// Today = the mockup, and the mockup controls ARE the controls.
// No duplicate old cards below, no scroll-to-old-card buttons:
// tapping a card expands its real controls inline.
export default function Today({ onOpenWorkout }: TodayProps) {
  const { todayDate, todayEntry, updateTodayEntry } = useApp();
  const [panel, setPanel] = useState<Panel>(null);
  const [workoutPickerOpen, setWorkoutPickerOpen] = useState(false);
  const { dayName, dateStr } = formatGreekDateString(todayDate);
  const score = calculateDailyScore(todayEntry);
  const streak = getStreak(todayDate);
  const todayWorkout = resolveDayWorkout(todayDate);

  useEffect(() => { setPanel(null); setWorkoutPickerOpen(false); }, [todayDate]);

  const toggle = (p: Exclude<Panel, null>) => setPanel((cur) => (cur === p ? null : p));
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

  const toggleRow = (items: { key: string; label: string; value: boolean; Icon: typeof Radio }[]) => (
    <div className="space-y-2">
      {items.map((item) => (
        <button key={item.key} type="button" aria-pressed={item.value}
          onClick={() => updateTodayEntry({ [item.key]: !item.value } as Partial<typeof todayEntry>)}
          className={`neon-toggle tap-target ${item.value ? 'neon-toggle-on' : 'text-primary-50/90'}`}>
          <span className="flex min-w-0 items-center gap-3">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${item.value ? 'border-primary-200/70 bg-white/15 shadow-[0_0_12px_rgba(255,79,163,0.7)]' : 'border-primary-300/30 bg-primary-500/10'}`}>
              <item.Icon size={17} className={item.value ? 'text-white' : 'text-primary-300'} />
            </span>
            <span className="truncate text-sm font-bold">{item.label}</span>
          </span>
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${item.value ? 'border-primary-200 bg-gradient-to-br from-primary-300 to-primary-500 shadow-[0_0_14px_rgba(247,37,133,0.9)]' : 'border-primary-300/40'}`}>
            {item.value && <Check size={14} className="text-white" strokeWidth={3.5} />}
          </span>
        </button>
      ))}
    </div>
  );

  const statusRow = <T extends string>(options: { status: T; labelEl: string }[], value: T | null, onPick: (s: T) => void) => (
    <div className="grid grid-cols-3 gap-2 min-w-0 [&>*]:min-w-0">
      {options.map((opt) => (
        <button key={opt.status} type="button" aria-pressed={value === opt.status} onClick={() => onPick(opt.status)}
          className={`neon-pill tap-target ${value === opt.status ? 'neon-pill-on' : ''}`}>
          {opt.labelEl}
        </button>
      ))}
    </div>
  );

  const summaryCard = (p: Exclude<Panel, null>, icon: React.ReactNode, title: string, badge: string) => (
    <button type="button" onClick={() => toggle(p)} aria-expanded={panel === p}
      className={`card p-3.5 text-left w-full active:scale-[0.98] ${panel === p ? 'border-primary-300/60 shadow-[0_0_16px_rgba(247,37,133,0.35)]' : ''}`}>
      <div className="flex items-center gap-3">
        {icon}
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-extrabold text-white leading-tight">{title}</h2>
          <span className="mt-1 inline-block rounded-full border border-primary-300/40 bg-primary-500/15 px-2.5 py-0.5 text-xs font-extrabold text-primary-100 shadow-[0_0_10px_rgba(247,37,133,0.3)]">{badge}</span>
        </div>
        <ChevronDown size={16} className={`text-primary-300 transition-transform ${panel === p ? 'rotate-180' : ''}`} />
      </div>
    </button>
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

        {/* Water + Meals: the rings themselves are the controls */}
        <div className="grid grid-cols-2 gap-3 min-w-0 [&>*]:min-w-0">
          <div className="card p-4 flex flex-col items-center">
            <h2 className="text-lg font-extrabold text-white mb-2">Νερό</h2>
            <div className="relative">
              <ProgressRing value={todayEntry.waterGoal > 0 ? Math.min(100, (todayEntry.water / todayEntry.waterGoal) * 100) : 0}
                size={118} strokeWidth={10} color="#FF4FA3" gradientColors={['#FF8FC7', '#F72585']} glow>
                <span className="text-2xl font-extrabold text-white tabular-nums leading-none">
                  {todayEntry.water.toLocaleString('el-GR', { maximumFractionDigits: 2 })} L
                </span>
                <span className="mt-1 text-[11px] font-semibold text-primary-200/70">από {todayEntry.waterGoal.toLocaleString('el-GR')} L</span>
              </ProgressRing>
              <button onClick={() => adjustWater(-0.25)} aria-label="Μείον 250 ml"
                className="absolute left-0 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full border border-primary-300/50 bg-base-700/90 text-white flex items-center justify-center active:scale-90"><Minus size={16} /></button>
              <button onClick={() => adjustWater(0.25)} aria-label="Συν 250 ml"
                className="absolute right-0 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full border border-primary-300/50 bg-base-700/90 text-white flex items-center justify-center active:scale-90"><Plus size={16} /></button>
            </div>
            <span className="mt-2 text-xs font-semibold text-primary-200/70">250 ml</span>
          </div>

          <div className={`card p-4 flex flex-col items-center ${panel === 'meals' ? 'border-primary-300/60' : ''}`}>
            <h2 className="text-lg font-extrabold text-white mb-2">Γεύματα</h2>
            <ProgressRing value={(mealDisplayCount / mealDisplayTotal) * 100} size={118} strokeWidth={10}
              color="#C77DFF" gradientColors={['#E0AAFF', '#9D4EDD']} glow>
              <Utensils size={20} className="text-primary-200 mb-1" />
              <span className="text-3xl font-extrabold text-white tabular-nums leading-none">{mealDisplayCount}/{mealDisplayTotal}</span>
            </ProgressRing>
            <button onClick={() => toggle('meals')} aria-expanded={panel === 'meals'}
              className="mt-2 rounded-full border border-primary-300/40 bg-primary-500/15 px-4 py-1.5 text-xs font-bold text-primary-100 active:scale-95">
              {panel === 'meals' ? 'Κλείσιμο' : 'Καταγραφή'}
            </button>
          </div>
        </div>

        {panel === 'meals' && (
          <div className="animate-slide-up"><DayMealsCard key={todayDate} date={todayDate} water={todayEntry.water} waterGoal={todayEntry.waterGoal} /></div>
        )}

        {/* Supplements (direct toggles) + German (inline expand) */}
        <div className="grid grid-cols-2 gap-3 min-w-0 [&>*]:min-w-0">
          <div className="card p-3.5 bg-gradient-to-br from-primary-500/20 via-base-700/90 to-violet-900/40 border-primary-300/40 shadow-[0_0_22px_rgba(247,37,133,0.25)]">
            <h2 className="text-sm font-extrabold text-white text-center mb-2.5">✨ Συμπληρώματα</h2>
            <div className="flex flex-wrap justify-center gap-1.5">
              {[
                { key: 'protein' as const, label: 'D3+K2', value: todayEntry.protein, Icon: Sun },
                { key: 'creatine' as const, label: 'Κρεατίνη 5g', value: todayEntry.creatine, Icon: Zap },
                { key: 'magnesium' as const, label: 'Mg', value: todayEntry.magnesium, Icon: Pill },
              ].map((item) => (
                <button key={item.key} type="button" aria-pressed={item.value}
                  onClick={() => updateTodayEntry({ [item.key]: !item.value } as Partial<typeof todayEntry>)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-extrabold active:scale-95 transition-all ${
                    item.value ? 'border-primary-300/70 bg-primary-500/25 text-white shadow-[0_0_12px_rgba(247,37,133,0.45)]' : 'border-primary-300/25 bg-primary-500/[0.07] text-primary-50/90'}`}>
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center ${item.value ? 'bg-primary-400' : 'border border-primary-300/40'}`}>
                    {item.value && <Check size={11} className="text-white" strokeWidth={3} />}
                  </span>
                  <item.Icon size={14} className={item.value ? 'text-primary-200' : 'text-primary-300/70'} />
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          {summaryCard('german', <BookOpen size={30} className="text-primary-300 shrink-0" strokeWidth={1.6} />, 'Γερμανικά', `${germanCount}/3`)}
        </div>
        {panel === 'german' && (
          <div className="neon-panel p-4 animate-slide-up">
            {toggleRow([
              { key: 'germanNews', label: 'Γερμανικά νέα', value: todayEntry.germanNews, Icon: Radio },
              { key: 'germanApp', label: 'Ασκήσεις app', value: todayEntry.germanApp, Icon: Smartphone },
              { key: 'germanReading', label: 'Γερμανικά ανάγνωση', value: todayEntry.germanReading, Icon: BookOpen },
            ])}
          </div>
        )}

        {/* Self-care + Wellness (inline expand) */}
        <div className="grid grid-cols-2 gap-3 min-w-0 [&>*]:min-w-0">
          {summaryCard('selfcare', <Flower2 size={30} className="text-primary-300 shrink-0" strokeWidth={1.6} />, 'Self-care', `${selfCarePct}%`)}
          {summaryCard('wellness', <Heart size={30} className="text-primary-300 shrink-0" strokeWidth={1.6} />, 'Wellness', `${wellnessCount}/5`)}
        </div>
        {panel === 'selfcare' && (
          <div className="neon-panel p-4 animate-slide-up">
            {toggleRow([
              { key: 'skincareFace', label: 'Προσώπου', value: todayEntry.skincareFace, Icon: Sparkles },
              { key: 'skincareBody', label: 'Σώματος', value: todayEntry.skincareBody, Icon: Droplet },
              { key: 'teeth', label: 'Δόντια + πλύσιμο', value: todayEntry.teeth, Icon: Sparkles },
            ])}
          </div>
        )}
        {panel === 'wellness' && (
          <div className="neon-panel p-4 space-y-4 animate-slide-up">
            <div>
              <p className="neon-section-label mb-2"><Footprints size={15} /> Γόνατο</p>
              {statusRow(kneeStatusOptions, todayEntry.knee, (s) => updateTodayEntry({ knee: s as KneeStatus }))}
            </div>
            <div>
              <p className="neon-section-label mb-2"><Brain size={15} /> Πονοκέφαλος</p>
              {statusRow(headacheStatusOptions, todayEntry.headache, (s) => updateTodayEntry({ headache: s as HeadacheStatus }))}
            </div>
            <div>
              <p className="neon-section-label mb-2"><RefreshCw size={15} /> Εντέρου</p>
              {statusRow<Exclude<BowelStatus, null>>([{ status: 'yes', labelEl: 'Ναι' }, { status: 'no', labelEl: 'Όχι' }],
                todayEntry.bowel, (s) => updateTodayEntry({ bowel: s }))}
            </div>
            <div className="grid grid-cols-2 gap-3 min-w-0 [&>*]:min-w-0">
              <label className="block">
                <span className="neon-section-label"><Scale size={15} /> Βάρος (kg)</span>
                <input type="number" step="0.1" min={30} max={200} inputMode="decimal" placeholder="π.χ. 68.6"
                  value={todayEntry.weight ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    if (!raw) { updateTodayEntry({ weight: null }); return; }
                    const val = parseFloat(raw.replace(',', '.'));
                    if (Number.isFinite(val) && val > 0) updateTodayEntry({ weight: Math.round(val * 10) / 10 });
                  }}
                  className="neon-input mt-2 tabular-nums" />
              </label>
              <div>
                <span className="neon-section-label justify-center"><Droplet size={15} /> Ημέρα κύκλου</span>
                <div className="mt-2 flex items-center justify-center gap-1.5">
                  <button type="button" aria-label="Μείον ημέρα κύκλου"
                    onClick={() => updateTodayEntry({ cycleDay: Math.max(1, (todayEntry.cycleDay ?? 1) - 1) })}
                    className="neon-stepper !h-8 !w-8 !rounded-full">−</button>
                  <span className="neon-cycle-ring" aria-label={todayEntry.cycleDay ? `Ημέρα κύκλου ${todayEntry.cycleDay}` : 'Ημέρα κύκλου δεν έχει καταγραφεί'}>
                    <span className="neon-cycle-core">
                      <Droplet size={16} className="text-primary-300 drop-shadow-[0_0_6px_rgba(255,79,163,0.9)]" fill="currentColor" />
                      <span className="text-[22px] font-extrabold leading-none tabular-nums">{todayEntry.cycleDay ?? '–'}</span>
                      <span className="mt-0.5 text-[9px] font-extrabold uppercase tracking-[0.18em] text-primary-200">ημέρα</span>
                    </span>
                  </span>
                  <button type="button" aria-label="Συν ημέρα κύκλου"
                    onClick={() => updateTodayEntry({ cycleDay: Math.min(45, (todayEntry.cycleDay ?? 0) + 1) })}
                    className="neon-stepper !h-8 !w-8 !rounded-full">+</button>
                </div>
              </div>
            </div>
            <p className="text-center text-[10px] font-semibold text-primary-200/50">Παρατήρηση, όχι ιατρική διάγνωση.</p>
          </div>
        )}

        {/* Mood + Notes */}
        <div className="grid grid-cols-[1.5fr_1fr] gap-3 min-w-0 [&>*]:min-w-0">
          <div className="card p-3.5">
            <h2 className="text-base font-extrabold text-white mb-2">Πώς νιώθεις;</h2>
            <MoodPicker value={todayEntry.mood} onChange={(mood) => updateTodayEntry({ mood })} />
          </div>
          {summaryCard('notes', <Pencil size={26} className="text-primary-300 shrink-0" strokeWidth={1.6} />, 'Σημειώσεις', todayEntry.notes ? 'Υπάρχουν' : 'Προσθήκη')}
        </div>
        {panel === 'notes' && (
          <div className="neon-panel space-y-3 p-4 animate-slide-up">
            <div>
              <p className="neon-section-label mb-2"><Pencil size={15} /> Σημειώσεις</p>
              <textarea value={todayEntry.notes} onChange={(e) => updateTodayEntry({ notes: e.target.value })}
                placeholder="Σημειώσεις για σήμερα..." rows={3} aria-label="Σημειώσεις για σήμερα"
                className="neon-input resize-none" />
            </div>
            <div>
              <p className="neon-section-label mb-2"><Heart size={15} /> Σημείωση διάθεσης</p>
              <textarea value={todayEntry.moodNote} onChange={(e) => updateTodayEntry({ moodNote: e.target.value })}
                placeholder="Σημείωση διάθεσης..." rows={2} aria-label="Σημείωση διάθεσης"
                className="neon-input resize-none" />
            </div>
          </div>
        )}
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
