import { useEffect, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { formatGreekDateString, kneeStatusOptions, headacheStatusOptions, nutritionMedalEmojis } from '@/data/constants';
import { calculateDailyScore, getStreak } from '@/services/analytics';
import { getNutritionTargetForToday } from '@/services/workoutPlan';
import { hasDayWorkoutOverride, resetDayWorkout, resolveDayWorkout, setDayPlan } from '@/services/daySchedule';
import { getActivePhase } from '@/data/phases';
import { getNutritionTargetLabel } from '@/services/nutritionPlan';
import ProgressRing from '@/components/ProgressRing';
import MoodPicker from '@/components/MoodPicker';
import HabitCard from '@/components/HabitCard';
import WaterTracker from '@/components/WaterTracker';
import MedalPicker from '@/components/MedalPicker';
import WorkoutCard from '@/components/WorkoutCard';
import WorkoutPicker from '@/components/WorkoutPicker';
import DayMealsCard from '@/components/DayMealsCard';
import CardioWeekCard from '@/components/CardioWeekCard';
import WeeklyConsistencyCard from '@/components/WeeklyConsistencyCard';
import type { ScreenName, KneeStatus, HeadacheStatus, ExerciseMedal, BowelStatus } from '@/types';
import { ArrowLeftRight, BookOpen, Check, Flame, Heart, Flower2, Minus, Pencil, Plus, Utensils } from 'lucide-react';
import { useMealPlan } from '@/hooks/useMealPlan';
import { getDayLogs } from '@/services/workoutLogs';

interface TodayProps {
  onNavigate: (screen: ScreenName) => void;
  onOpenWorkout: (workoutId: string) => void;
}

export default function Today({ onOpenWorkout }: TodayProps) {
  const { todayDate, todayEntry, updateTodayEntry } = useApp();
  const [showMoodNote, setShowMoodNote] = useState(false);
  const { dayName, dateStr } = formatGreekDateString(todayDate);
  const score = calculateDailyScore(todayEntry);
  const streak = getStreak(todayDate);
  const [workoutPickerOpen, setWorkoutPickerOpen] = useState(false);
  const todayWorkout = resolveDayWorkout(todayDate);
  const activePhase = getActivePhase(todayDate);

  useEffect(() => {
    setShowMoodNote(false);
    setWorkoutPickerOpen(false);
  }, [todayDate]);

  const nutritionTarget = activePhase.nutrition
    ? getNutritionTargetForToday(todayWorkout?.type, activePhase.nutrition)
    : null;


  const selfCareCount = [todayEntry.skincareFace, todayEntry.skincareBody, todayEntry.teeth].filter(Boolean).length;
  const selfCarePct = Math.round((selfCareCount / 3) * 100);
  const germanCount = [todayEntry.germanNews, todayEntry.germanApp, todayEntry.germanReading].filter(Boolean).length;
  const { dayState: mealDayState } = useMealPlan(todayDate);
  const mealEatenCount = mealDayState.meals.filter((m) => mealDayState.eaten[m.id]).length;
  const mealDisplayCount = mealEatenCount + (mealDayState.freeText.trim() && mealEatenCount === 0 ? 1 : 0);
  const mealDisplayTotal = Math.max(mealDayState.meals.length, mealDisplayCount, 1);
  const dayLogs = getDayLogs(todayDate);
  const workoutDoneCount = todayWorkout
    ? (todayWorkout.exercises ?? []).filter((ex) => dayLogs[ex.id]?.done).length
    : 0;
  const wellnessCount = [
    todayEntry.knee !== null,
    todayEntry.headache !== null,
    todayEntry.cycleDay !== null,
    todayEntry.bowel !== null,
    typeof todayEntry.weight === 'number' && todayEntry.weight > 0,
  ].filter(Boolean).length;
  const scrollToId = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const adjustWater250 = (delta: number) =>
    updateTodayEntry({ water: Math.max(0, Math.round((todayEntry.water + delta) * 100) / 100) });


  return (
    <div className="min-h-screen pb-nav">
      {/* Header — mockup: Carlito. + date + real daily score ring */}
      <div className="safe-top px-5 pt-6 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white">
              Carlito<span className="text-primary-400">.</span>
            </h1>
            <p className="text-sm text-gray-300/90 mt-1">
              {dayName} {dateStr}
              {streak > 0 && (
                <span className="ml-2 inline-flex items-center gap-1 text-amber-300 font-bold">
                  <Flame size={14} /> {streak}
                </span>
              )}
            </p>
          </div>
          <ProgressRing
            value={score.total}
            size={76}
            strokeWidth={7}
            color="#FF4FA3"
            gradientColors={['#FF8FC7', '#F72585']}
            glow
          >
            <span className="text-lg font-extrabold text-white tabular-nums leading-none">
              {score.total}
              <span className="text-[10px] text-primary-200/80">/100</span>
            </span>
          </ProgressRing>
        </div>
      </div>

      <div className="px-4 space-y-3">
        {/* Workout photo hero */}
        {todayWorkout && (
          <div className="animate-slide-up">
            <WorkoutCard
              workout={todayWorkout}
              onClick={() => onOpenWorkout(todayWorkout.id)}
              actionLabel={todayWorkout.type === 'rest' ? 'Προβολή' : workoutDoneCount > 0 ? 'Συνέχεια' : 'Έναρξη'}
              progressLabel={`${workoutDoneCount}/${(todayWorkout.exercises ?? []).length}`}
            />
            <button
              onClick={() => setWorkoutPickerOpen(true)}
              className="mt-2 w-full text-center text-xs font-semibold text-primary-300/90 inline-flex items-center justify-center gap-1.5 py-1"
            >
              <ArrowLeftRight size={13} /> Άλλαγή προπόνησης
            </button>
          </div>
        )}

        {/* Water + Meals rings */}
        <div className="grid grid-cols-2 gap-3">
          <div className="card p-4 flex flex-col items-center">
            <h2 className="text-lg font-extrabold text-white mb-2">Νερό</h2>
            <div className="relative">
              <ProgressRing
                value={todayEntry.waterGoal > 0 ? Math.min(100, (todayEntry.water / todayEntry.waterGoal) * 100) : 0}
                size={118}
                strokeWidth={10}
                color="#FF4FA3"
                gradientColors={['#FF8FC7', '#F72585']}
                glow
              >
                <span className="text-2xl font-extrabold text-white tabular-nums leading-none">
                  {todayEntry.water.toLocaleString('el-GR', { maximumFractionDigits: 2 })} L
                </span>
                <span className="text-[11px] text-gray-400 mt-1">από {todayEntry.waterGoal.toLocaleString('el-GR')} L</span>
              </ProgressRing>
              <button onClick={() => adjustWater250(-0.25)} aria-label="Μείον 250 ml"
                className="absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full border border-primary-300/50 bg-base-700/90 text-white flex items-center justify-center active:scale-90">
                <Minus size={16} />
              </button>
              <button onClick={() => adjustWater250(0.25)} aria-label="Συν 250 ml"
                className="absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full border border-primary-300/50 bg-base-700/90 text-white flex items-center justify-center active:scale-90">
                <Plus size={16} />
              </button>
            </div>
            <span className="text-xs text-gray-400 mt-2">250 ml</span>
          </div>

          <div className="card p-4 flex flex-col items-center">
            <h2 className="text-lg font-extrabold text-white mb-2">Γεύματα</h2>
            <ProgressRing
              value={(mealDisplayCount / mealDisplayTotal) * 100}
              size={118}
              strokeWidth={10}
              color="#C77DFF"
              gradientColors={['#E0AAFF', '#9D4EDD']}
              glow
            >
              <Utensils size={20} className="text-primary-200 mb-1" />
              <span className="text-3xl font-extrabold text-white tabular-nums leading-none">
                {mealDisplayCount}/{mealDisplayTotal}
              </span>
            </ProgressRing>
            <button onClick={() => scrollToId('today-meals')}
              className="mt-2 rounded-full border border-primary-300/40 bg-primary-500/15 px-4 py-1.5 text-xs font-bold text-primary-100 active:scale-95">
              Καταγραφή
            </button>
          </div>
        </div>

        {/* Supplements + German */}
        <div className="grid grid-cols-2 gap-3">
          <div className="card p-3.5">
            <h2 className="text-sm font-extrabold text-white text-center mb-2.5">Συμπληρώματα</h2>
            <div className="flex flex-wrap justify-center gap-1.5">
              {[
                { key: 'protein' as const, label: 'D3+K2', value: todayEntry.protein },
                { key: 'creatine' as const, label: 'Κρεατίνη 5g', value: todayEntry.creatine },
                { key: 'magnesium' as const, label: 'Mg', value: todayEntry.magnesium },
              ].map((item) => (
                <button key={item.key}
                  onClick={() => updateTodayEntry({ [item.key]: !item.value } as Partial<typeof todayEntry>)}
                  aria-pressed={item.value}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-bold active:scale-95 ${
                    item.value
                      ? 'border-primary-300/70 bg-primary-500/25 text-white shadow-[0_0_12px_rgba(247,37,133,0.45)]'
                      : 'border-white/15 bg-white/[0.04] text-gray-300'
                  }`}>
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center ${item.value ? 'bg-primary-400' : 'border border-gray-500'}`}>
                    {item.value && <Check size={11} className="text-white" strokeWidth={3} />}
                  </span>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <button onClick={() => scrollToId('today-german')} className="card p-3.5 text-left active:scale-[0.98]">
            <div className="flex items-center gap-3">
              <BookOpen size={30} className="text-primary-300 shrink-0" strokeWidth={1.6} />
              <div>
                <h2 className="text-base font-extrabold text-white leading-tight">Γερμανικά</h2>
                <span className="mt-1 inline-block rounded-full bg-white/[0.06] border border-white/10 px-2.5 py-0.5 text-xs font-bold text-gray-200">
                  {germanCount}/3
                </span>
              </div>
            </div>
          </button>
        </div>

        {/* Self-care + Wellness */}
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => scrollToId('today-selfcare')} className="card p-3.5 text-left active:scale-[0.98]">
            <div className="flex items-center gap-3">
              <Flower2 size={30} className="text-primary-300 shrink-0" strokeWidth={1.6} />
              <div>
                <h2 className="text-base font-extrabold text-white leading-tight">Self-care</h2>
                <span className="mt-1 inline-block rounded-full bg-white/[0.06] border border-white/10 px-2.5 py-0.5 text-xs font-bold text-gray-200">
                  {selfCarePct}%
                </span>
              </div>
            </div>
          </button>
          <button onClick={() => scrollToId('today-wellness')} className="card p-3.5 text-left active:scale-[0.98]">
            <div className="flex items-center gap-3">
              <Heart size={30} className="text-primary-300 shrink-0" strokeWidth={1.6} />
              <div>
                <h2 className="text-base font-extrabold text-white leading-tight">Wellness</h2>
                <span className="mt-1 inline-block rounded-full bg-white/[0.06] border border-white/10 px-2.5 py-0.5 text-xs font-bold text-gray-200">
                  {wellnessCount}/5
                </span>
              </div>
            </div>
          </button>
        </div>

        {/* Mood + Notes */}
        <div className="grid grid-cols-[1.5fr_1fr] gap-3">
          <div className="card p-3.5">
            <h2 className="text-base font-extrabold text-white mb-2">Πώς νιώθεις;</h2>
            <MoodPicker value={todayEntry.mood} onChange={(mood) => updateTodayEntry({ mood })} />
            {todayEntry.mood && (
              <button onClick={() => setShowMoodNote(!showMoodNote)} className="mt-2 text-xs text-primary-300">
                {showMoodNote ? 'Απόκρυψη σημείωσης' : '+ Σημείωση διάθεσης'}
              </button>
            )}
            {showMoodNote && todayEntry.mood && (
              <textarea value={todayEntry.moodNote}
                onChange={(e) => updateTodayEntry({ moodNote: e.target.value })}
                placeholder="Πώς νιώθεις..."
                className="mt-2 w-full bg-base-600/50 border border-white/5 rounded-xl p-3 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-primary-400/30 resize-none"
                rows={2} />
            )}
          </div>
          <button onClick={() => scrollToId('today-notes')} className="card p-3.5 active:scale-[0.98]">
            <span className="flex items-center justify-center gap-2 text-base font-extrabold text-white">
              <Pencil size={18} className="text-primary-300" /> Σημειώσεις
            </span>
            {todayEntry.notes && <span className="mt-1 block text-[11px] text-gray-400">Υπάρχουν σημειώσεις</span>}
          </button>
        </div>

        <WeeklyConsistencyCard />

        {/* Meals */}
        <div id="today-meals" className="animate-slide-up scroll-mt-4" style={{ animationDelay: '75ms' }}>
          <DayMealsCard key={todayDate} date={todayDate} />
        </div>

        <CardioWeekCard date={todayDate} />

        {/* Water Tracker */}
        <HabitCard
          icon="🥤"
          title="Ενυδάτωση"
          subtitle={`${todayEntry.water.toFixed(2)} L / ${todayEntry.waterGoal.toFixed(1)} L`}
          badge={todayEntry.water >= todayEntry.waterGoal ? '✓' : undefined}
          badgeColor="green"
          completed={todayEntry.water >= todayEntry.waterGoal}
          accentColor="#3B82F6"
        >
          <WaterTracker />
        </HabitCard>

        {/* Nutrition */}
        <HabitCard
          icon="🥗"
          title="Διατροφή"
          subtitle={todayEntry.nutrition ? nutritionMedalEmojis[todayEntry.nutrition] : 'Επίλεξε μετάλλιο'}
          badge={todayEntry.nutrition ? nutritionMedalEmojis[todayEntry.nutrition] : undefined}
          badgeColor={todayEntry.nutrition === 'gold' ? 'amber' : 'gray'}
          completed={todayEntry.nutrition !== null && todayEntry.nutrition !== 'none'}
          accentColor="#34D399"
        >
          <div className="space-y-3">
            <MedalPicker />
            {nutritionTarget && (
              <div className="p-3 rounded-xl bg-base-600/50 border border-white/5">
                <p className="label-sm mb-1">ΣΤΟΧΟΣ ΣΗΜΕΡΑ</p>
                <p className="text-sm text-gray-300">{getNutritionTargetLabel(nutritionTarget.type)}</p>
                <div className="flex items-center gap-4 mt-2">
                  <div>
                    <span className="text-lg font-bold text-secondary-400 tabular-nums">{nutritionTarget.kcal}</span>
                    <span className="text-xs text-gray-500 ml-1">kcal</span>
                  </div>
                  <div>
                    <span className="text-lg font-bold text-info-400 tabular-nums">{nutritionTarget.protein}g</span>
                    <span className="text-xs text-gray-500 ml-1">πρωτεΐνη</span>
                  </div>
                </div>
                {activePhase.nutrition?.notesEl && (
                  <div className="mt-2 space-y-1">
                    {activePhase.nutrition.notesEl.map((note, i) => (
                      <p key={i} className="text-xs text-gray-500 flex items-start gap-1.5">
                        <span className="text-gray-600">•</span>
                        {note}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </HabitCard>

        {/* Exercise medal */}
        <HabitCard
          icon="💪"
          title="Άσκηση"
          subtitle={todayEntry.exercise ? 'Καταγραμμένη' : 'Καταγραφή'}
          completed={todayEntry.exercise !== null && todayEntry.exercise !== 'none'}
          accentColor="#F472A0"
        >
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { medal: 'gold' as ExerciseMedal, emoji: '🥇', label: 'Τέλεια', active: 'bg-gradient-to-br from-amber-500/25 to-yellow-500/10 border-amber-300/45 text-amber-200 shadow-[0_6px_16px_rgba(251,191,36,0.2)]' },
              { medal: 'silver' as ExerciseMedal, emoji: '🥈', label: 'Καλά', active: 'bg-gradient-to-br from-slate-300/20 to-slate-400/10 border-slate-300/40 text-slate-100' },
              { medal: 'bronze' as ExerciseMedal, emoji: '🥉', label: 'Αποδεκτή', active: 'bg-gradient-to-br from-orange-500/20 to-amber-700/15 border-orange-400/40 text-orange-200' },
              { medal: 'none' as ExerciseMedal, emoji: '👎', label: 'Κακή', active: 'bg-danger-500/15 border-danger-400/35 text-danger-200' },
            ].map((item) => {
              const isSelected = todayEntry.exercise === item.medal;
              return (
                <button
                  key={item.medal}
                  onClick={() => updateTodayEntry({ exercise: item.medal })}
                  className={`flex items-center gap-3 p-3 rounded-2xl border transition-all duration-200 ease-spring tap-target ${
                    isSelected
                      ? `${item.active} scale-[1.03]`
                      : 'bg-white/[0.04] border-white/[0.06] text-gray-300 hover:bg-white/[0.09] active:scale-95'
                  }`}
                  aria-pressed={isSelected}
                >
                  <span className={`text-2xl transition-transform duration-200 ease-spring ${isSelected ? 'scale-125 animate-wiggle-pop' : ''}`}>
                    {item.emoji}
                  </span>
                  <span className="text-sm font-semibold">{item.label}</span>
                </button>
              );
            })}
          </div>
        </HabitCard>

        {/* Supplements */}
        <HabitCard
          icon="💊"
          title="Συμπληρώματα"
          subtitle={`${[todayEntry.protein, todayEntry.magnesium, todayEntry.creatine].filter(Boolean).length}/3`}
          completed={todayEntry.protein && todayEntry.magnesium && todayEntry.creatine}
          accentColor="#F59E0B"
        >
          <div className="space-y-2">
            {[
              { key: 'protein' as const, label: '☀️ Βιταμίνη D3+K2', value: todayEntry.protein },
              { key: 'magnesium' as const, label: '💊 Μαγνήσιο', value: todayEntry.magnesium },
              { key: 'creatine' as const, label: '⚡ Κρεατίνη 5g', value: todayEntry.creatine },
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => updateTodayEntry({ [item.key]: !item.value } as Partial<typeof todayEntry>)}
                className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all duration-200 ease-spring active:scale-[0.98] tap-target ${
                  item.value
                    ? 'bg-secondary-500/15 border-secondary-400/35 text-secondary-100'
                    : 'bg-white/[0.04] border-white/[0.06] text-gray-300 hover:bg-white/[0.08]'
                }`}
              >
                <span className="text-sm font-medium">{item.label}</span>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-200 ease-spring ${
                  item.value ? 'bg-secondary-500 border-secondary-400 animate-pop shadow-[0_0_10px_rgba(52,211,153,0.45)]' : 'border-base-400'
                }`}>
                  {item.value && <span className="text-white text-xs font-bold">✓</span>}
                </div>
              </button>
            ))}
          </div>
        </HabitCard>

        {/* Wellness tracking section */}
        <div id="today-wellness" className="space-y-2 scroll-mt-4">
          <span className="label-sm px-1">WELLNESS</span>

          {/* Weight */}
          <HabitCard
            icon="⚖️"
            title="Βάρος"
            subtitle={typeof todayEntry.weight === 'number' ? `${todayEntry.weight.toFixed(1)} kg` : 'Καταγραφή βάρους'}
            completed={typeof todayEntry.weight === 'number' && todayEntry.weight > 0}
            accentColor="#34D399"
          >
            <label className="flex items-center justify-between gap-3">
              <span className="text-xs text-gray-400">Σημερινό βάρος (kg)</span>
              <input
                type="number"
                step="0.1"
                min={30}
                max={200}
                inputMode="decimal"
                placeholder="π.χ. 68.6"
                value={todayEntry.weight ?? ''}
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  if (!raw) {
                    updateTodayEntry({ weight: null });
                    return;
                  }
                  const val = parseFloat(raw.replace(',', '.'));
                  if (Number.isFinite(val) && val > 0) {
                    updateTodayEntry({ weight: Math.round(val * 10) / 10 });
                  }
                }}
                className="w-28 bg-base-600/50 border border-white/10 rounded-xl px-3 py-2 text-right text-sm font-semibold text-gray-100 placeholder-gray-600 focus:outline-none focus:border-primary-400/30 tabular-nums"
              />
            </label>
          </HabitCard>

          {/* Knee tracker */}
          <HabitCard
            icon="🦵"
            title="Γόνατο"
            subtitle={todayEntry.knee ? kneeStatusOptions.find(k => k.status === todayEntry.knee)?.labelEl : 'Πώς είναι το γόνατο;'}
            badge={todayEntry.knee === 'good' ? '✅' : todayEntry.knee === 'discomfort' ? '🟡' : todayEntry.knee === 'pain' ? '🔴' : undefined}
            badgeColor={todayEntry.knee === 'good' ? 'green' : todayEntry.knee === 'pain' ? 'red' : 'amber'}
            completed={todayEntry.knee !== null}
            accentColor="#EF4444"
          >
            <div className="grid grid-cols-3 gap-2">
              {kneeStatusOptions.map((opt) => {
                const isSelected = todayEntry.knee === opt.status;
                return (
                  <button
                    key={opt.status}
                    onClick={() => updateTodayEntry({ knee: opt.status as KneeStatus })}
                    className={`flex flex-col items-center gap-1 p-3 rounded-2xl border transition-all duration-200 ease-spring tap-target ${
                      isSelected
                        ? 'bg-primary-500/20 border-primary-300/45 scale-[1.03] shadow-[0_6px_14px_rgba(244,114,160,0.18)]'
                        : 'bg-white/[0.04] border-white/[0.06] hover:bg-white/[0.08] active:scale-95'
                    }`}
                    aria-pressed={isSelected}
                  >
                    <span className={`text-2xl ${isSelected ? 'animate-wiggle-pop' : ''}`}>{opt.emoji}</span>
                    <span className={`text-xs font-medium ${isSelected ? 'text-primary-100' : 'text-gray-400'}`}>{opt.labelEl}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-gray-500 mt-2 text-center">Παρατήρηση, όχι ιατρική διάγνωση.</p>
          </HabitCard>

          {/* Headache tracker */}
          <HabitCard
            icon="🤕"
            title="Πονοκέφαλος"
            subtitle={todayEntry.headache ? headacheStatusOptions.find(h => h.status === todayEntry.headache)?.labelEl : 'Πώς είναι ο πονοκέφαλος;'}
            badge={todayEntry.headache === 'none' ? '✅' : todayEntry.headache === 'mild' ? '🟡' : todayEntry.headache === 'strong' ? '🔴' : undefined}
            badgeColor={todayEntry.headache === 'none' ? 'green' : todayEntry.headache === 'strong' ? 'red' : 'amber'}
            completed={todayEntry.headache !== null}
            accentColor="#F59E0B"
          >
            <div className="grid grid-cols-3 gap-2">
              {headacheStatusOptions.map((opt) => {
                const isSelected = todayEntry.headache === opt.status;
                return (
                  <button
                    key={opt.status}
                    onClick={() => updateTodayEntry({ headache: opt.status as HeadacheStatus })}
                    className={`flex flex-col items-center gap-1 p-3 rounded-2xl border transition-all duration-200 ease-spring tap-target ${
                      isSelected
                        ? 'bg-primary-500/20 border-primary-300/45 scale-[1.03] shadow-[0_6px_14px_rgba(244,114,160,0.18)]'
                        : 'bg-white/[0.04] border-white/[0.06] hover:bg-white/[0.08] active:scale-95'
                    }`}
                    aria-pressed={isSelected}
                  >
                    <span className={`text-2xl ${isSelected ? 'animate-wiggle-pop' : ''}`}>{opt.emoji}</span>
                    <span className={`text-xs font-medium ${isSelected ? 'text-primary-100' : 'text-gray-400'}`}>{opt.labelEl}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-gray-500 mt-2 text-center">Παρατήρηση, όχι ιατρική διάγνωση.</p>
          </HabitCard>

          {/* Cycle */}
          <HabitCard
            icon="🩸"
            title="Κύκλος"
            subtitle={todayEntry.cycleDay !== null ? `Ημέρα ${todayEntry.cycleDay}` : 'Καταχώρηση ημέρας'}
            completed={todayEntry.cycleDay !== null}
            accentColor="#EC4899"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => updateTodayEntry({ cycleDay: Math.max(1, (todayEntry.cycleDay ?? 1) - 1) })}
                  className="w-11 h-11 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center tap-target text-gray-200 transition-all active:scale-90"
                >
                  −
                </button>
                <div className="flex-1 text-center">
                  <span className="text-2xl font-bold tabular-nums text-gray-100">{todayEntry.cycleDay ?? '–'}</span>
                  <p className="text-xs text-gray-400">ημέρα κύκλου</p>
                </div>
                <button
                  onClick={() => updateTodayEntry({ cycleDay: Math.min(45, (todayEntry.cycleDay ?? 0) + 1) })}
                  className="w-11 h-11 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center tap-target text-gray-200 transition-all active:scale-90"
                >
                  +
                </button>
              </div>
              {todayEntry.cycleDay !== null && todayEntry.cycleDay > 0 && (
                <div className="p-3 rounded-2xl bg-base-600/50 border border-white/5">
                  <p className="text-xs text-gray-300">
                    {todayEntry.cycleDay <= 5 && 'Εμμηνορυσία — φάση χαμηλής ενέργειας.'}
                    {todayEntry.cycleDay > 5 && todayEntry.cycleDay <= 14 && 'Φαλλική φάση — αυξανόμενη ενέργεια.'}
                    {todayEntry.cycleDay > 14 && todayEntry.cycleDay <= 21 && 'Ωορρηξία — κορυφαία ενέργεια.'}
                    {todayEntry.cycleDay > 21 && 'Λουτεινική φάση — σταθερή ενέργεια.'}
                  </p>
                  <p className="text-[10px] text-gray-500 mt-1">Παρατήρηση, όχι ιατρικό συμπέρασμα.</p>
                </div>
              )}
            </div>
          </HabitCard>

          {/* Bowel */}
          <HabitCard
            icon="🚶"
            title="Εντέρου"
            subtitle={todayEntry.bowel ? (todayEntry.bowel === 'yes' ? 'Ναι' : 'Όχι') : 'Καταγραφή'}
            completed={todayEntry.bowel !== null}
            accentColor="#34D399"
          >
            <div className="grid grid-cols-2 gap-2">
              {[
                { status: 'yes' as BowelStatus, emoji: '✅', label: 'Ναι' },
                { status: 'no' as BowelStatus, emoji: '❌', label: 'Όχι' },
              ].map((opt) => {
                const isSelected = todayEntry.bowel === opt.status;
                return (
                  <button
                    key={opt.status}
                    onClick={() => updateTodayEntry({ bowel: opt.status })}
                    className={`flex items-center gap-2 p-3 rounded-2xl border transition-all duration-200 ease-spring tap-target ${
                      isSelected
                        ? 'bg-primary-500/20 border-primary-300/45 scale-[1.02]'
                        : 'bg-white/[0.04] border-white/[0.06] hover:bg-white/[0.08] active:scale-95'
                    }`}
                    aria-pressed={isSelected}
                  >
                    <span className={`text-xl ${isSelected ? 'animate-wiggle-pop' : ''}`}>{opt.emoji}</span>
                    <span className="text-sm font-medium text-gray-200">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </HabitCard>

          <div id="today-selfcare" className="scroll-mt-4">
          {/* Self-care */}
          <HabitCard
            icon="✨"
            title="Self-care"
            subtitle={`${selfCarePct}%`}
            badge={selfCarePct === 100 ? '✓' : undefined}
            badgeColor="green"
            completed={selfCarePct === 100}
            accentColor="#EC4899"
          >
            <div className="space-y-2">
              {[
                { key: 'skincareFace' as const, label: '🧴 Προσώπου', value: todayEntry.skincareFace },
                { key: 'skincareBody' as const, label: '🧴 Σώματος', value: todayEntry.skincareBody },
                { key: 'teeth' as const, label: '🦷 Δόντια + πλύσιμο', value: todayEntry.teeth },
              ].map((item) => (
                <button
                  key={item.key}
                  onClick={() => updateTodayEntry({ [item.key]: !item.value } as Partial<typeof todayEntry>)}
                  className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all duration-200 ease-spring active:scale-[0.98] tap-target ${
                    item.value
                      ? 'bg-secondary-500/15 border-secondary-400/35 text-secondary-100'
                      : 'bg-white/[0.04] border-white/[0.06] text-gray-300 hover:bg-white/[0.08]'
                  }`}
                >
                  <span className="text-sm font-medium">{item.label}</span>
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-200 ease-spring ${
                    item.value ? 'bg-secondary-500 border-secondary-400 animate-pop shadow-[0_0_10px_rgba(52,211,153,0.45)]' : 'border-base-400'
                  }`}>
                    {item.value && <span className="text-white text-xs font-bold">✓</span>}
                  </div>
                </button>
              ))}
            </div>
            <div className="mt-2.5 h-2 rounded-full bg-base-500/60 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-secondary-500 to-emerald-300 transition-all duration-500"
                style={{ width: `${selfCarePct}%` }}
              />
            </div>
          </HabitCard>

          </div>
          <div id="today-german" className="scroll-mt-4">
          {/* German */}
          <HabitCard
            icon="🇩🇪"
            title="Γερμανικά"
            subtitle={`${germanCount}/3 — ${germanCount === 3 ? 'ολοκληρώθηκε' : 'σε εξέλιξη'}`}
            completed={germanCount === 3}
            accentColor="#F59E0B"
          >
            <div className="space-y-2">
              {[
                { key: 'germanNews' as const, label: '📻 Γερμανικά νέα', value: todayEntry.germanNews },
                { key: 'germanApp' as const, label: '📱 Ασκήσεις app', value: todayEntry.germanApp },
                { key: 'germanReading' as const, label: '📚 Γερμανικά ανάγνωση', value: todayEntry.germanReading },
              ].map((item) => (
                <button
                  key={item.key}
                  onClick={() => updateTodayEntry({ [item.key]: !item.value } as Partial<typeof todayEntry>)}
                  className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all duration-200 ease-spring active:scale-[0.98] tap-target ${
                    item.value
                      ? 'bg-secondary-500/15 border-secondary-400/35 text-secondary-100'
                      : 'bg-white/[0.04] border-white/[0.06] text-gray-300 hover:bg-white/[0.08]'
                  }`}
                >
                  <span className="text-sm font-medium">{item.label}</span>
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-200 ease-spring ${
                    item.value ? 'bg-secondary-500 border-secondary-400 animate-pop shadow-[0_0_10px_rgba(52,211,153,0.45)]' : 'border-base-400'
                  }`}>
                    {item.value && <span className="text-white text-xs font-bold">✓</span>}
                  </div>
                </button>
              ))}
            </div>
          </HabitCard>
        </div>

        </div>
        <div id="today-notes" className="scroll-mt-4">
        {/* Notes */}
        <HabitCard
          icon="📝"
          title="Σημειώσεις"
          subtitle={todayEntry.notes ? 'Υπάρχουν σημειώσεις' : 'Προσθήκη σημείωσης'}
          accentColor="#60A5FA"
        >
          <textarea
            value={todayEntry.notes}
            onChange={(e) => updateTodayEntry({ notes: e.target.value })}
            placeholder="Σημειώσεις για σήμερα..."
            className="w-full bg-base-600/50 border border-white/5 rounded-xl p-3 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-primary-400/30 resize-none"
            rows={3}
          />
        </HabitCard>
        </div>
      </div>

      {workoutPickerOpen && (
        <WorkoutPicker
          selectedId={todayWorkout?.id ?? null}
          hasChoice={hasDayWorkoutOverride(todayDate)}
          onPick={(workoutId) => {
            setDayPlan(todayDate, workoutId);
            setWorkoutPickerOpen(false);
          }}
          onReset={() => {
            resetDayWorkout(todayDate);
            setWorkoutPickerOpen(false);
          }}
          onClose={() => setWorkoutPickerOpen(false)}
        />
      )}
    </div>
  );
}
