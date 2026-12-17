import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { formatGreekDateString, kneeStatusOptions, headacheStatusOptions, nutritionMedalEmojis } from '@/data/constants';
import { calculateDailyScore } from '@/services/analytics';
import { shiftDate } from '@/services/dates';
import { getDayChoice, getDayPlan, resolveDayWorkout, resetDayWorkout, saveDayChoice, setDayPlan } from '@/services/daySchedule';
import WorkoutPicker from '@/components/WorkoutPicker';
import CustomWorkoutEditor from '@/components/CustomWorkoutEditor';
import ProgressRing from '@/components/ProgressRing';
import MoodPicker from '@/components/MoodPicker';
import HabitCard from '@/components/HabitCard';
import WaterTracker from '@/components/WaterTracker';
import DayMealsCard from '@/components/DayMealsCard';
import { ArrowLeft, ArrowLeftRight, ChevronLeft, ChevronRight, Dumbbell } from 'lucide-react';
import type { MoodLevel, KneeStatus, HeadacheStatus, NutritionMedal, ExerciseMedal, BowelStatus } from '@/types';

interface DailyJournalProps {
  date: string;
  onBack: () => void;
  onChangeDate: (date: string) => void;
  onOpenWorkout: (workoutId: string) => void;
}

export default function DailyJournal({ date, onBack, onChangeDate, onOpenWorkout }: DailyJournalProps) {
  const { todayDate, getEntryForDate, updateEntryForDate } = useApp();
  const entry = getEntryForDate(date);
  const [showMoodNote, setShowMoodNote] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);

  const { dayName, dateStr } = formatGreekDateString(date);
  const score = calculateDailyScore(entry);
  const isToday = date === todayDate;

  const dayWorkout = resolveDayWorkout(date);
  const dayChoice = getDayChoice(date);
  const workoutSourceLabel = dayChoice?.custom && !getDayPlan(date)
    ? 'Δική σου προπόνηση'
    : getDayPlan(date)
      ? 'Επιλεγμένη για σήμερα'
      : 'Από το πρόγραμμα';
  const selfCareCount = [entry.skincareFace, entry.skincareBody, entry.teeth].filter(Boolean).length;
  const selfCarePct = Math.round((selfCareCount / 3) * 100);
  const germanCount = [entry.germanNews, entry.germanApp, entry.germanReading].filter(Boolean).length;

  return (
    <div className="min-h-screen pb-nav">
      {/* Sticky header */}
      <div className="safe-top sticky top-0 z-40 glass border-b border-primary-300/25 px-5 pt-4 pb-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-2xl bg-primary-500/10 hover:bg-primary-500/10 border border-primary-300/25 flex items-center justify-center tap-target transition-all duration-200 ease-spring active:scale-90"
            aria-label="Πίσω"
          >
            <ArrowLeft size={20} className="text-white" />
          </button>
          <div className="flex-1 min-w-0">
            <span className="label-sm">{isToday ? 'ΣΗΜΕΡΑ' : 'ΗΜΕΡΟΛΟΓΙΟ'}</span>
            <h1 className="text-lg font-bold text-white">{dayName} — {dateStr}</h1>
          </div>
          <ProgressRing
            value={score.total}
            size={46}
            strokeWidth={4.5}
            color={score.total >= 80 ? '#34D399' : '#F472A0'}
            gradientColors={score.total >= 80 ? ['#6EE7B7', '#34D399'] : ['#FDA4C5', '#F472A0']}
            glow
          >
            <span className="text-xs font-extrabold tabular-nums text-white">{score.total}</span>
          </ProgressRing>
        </div>
        <div className="flex items-center justify-between mt-3">
          <button
            onClick={() => onChangeDate(shiftDate(date, -1))}
            className="flex items-center gap-1 px-3.5 h-9 rounded-2xl bg-primary-500/10 hover:bg-primary-500/10 border border-primary-300/25 text-xs font-semibold text-white transition-all duration-200 ease-spring active:scale-95"
          >
            <ChevronLeft size={16} /> Προηγούμενη
          </button>
          <button
            onClick={() => onChangeDate(shiftDate(date, 1))}
            className="flex items-center gap-1 px-3.5 h-9 rounded-2xl bg-primary-500/10 hover:bg-primary-500/10 border border-primary-300/25 text-xs font-semibold text-white transition-all duration-200 ease-spring active:scale-95"
          >
            Επόμενη <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="px-5 py-4 space-y-4">
        {dayWorkout && (
          <div className="space-y-2">
            <span className="label-sm">ΠΡΟΠΟΝΗΣΗ ΗΜΕΡΑΣ</span>
            <div className="neon-panel p-3.5 flex items-center gap-2">
              <button
                onClick={() => onOpenWorkout(dayWorkout.id)}
                className="flex-1 min-w-0 flex items-center gap-3 p-1 text-left transition-all duration-200 active:scale-[0.99]"
              >
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary-400/25 to-primary-500/10 border border-primary-400/25 flex items-center justify-center shrink-0">
                  <Dumbbell size={20} className="text-primary-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-white truncate">{dayWorkout.nameEl}</p>
                  <p className="text-xs text-primary-100/85 mt-0.5">
                    {workoutSourceLabel}
                    {dayWorkout.exercises ? ` · ${dayWorkout.exercises.length} ασκήσεις` : ` · ${dayWorkout.nameEl}`}
                  </p>
                </div>
                <ChevronRight size={18} className="text-primary-200/60 shrink-0" />
              </button>
            </div>
            <button
              onClick={() => setPickerOpen(true)}
              className="btn-secondary w-full flex items-center justify-center gap-2"
            >
              <ArrowLeftRight size={16} />
              Άλλαγή προπόνησης
            </button>
          </div>
        )}

        <DayMealsCard date={date} />

        {/* Mood */}
        <div className="neon-panel p-4">
          <p className="text-sm text-primary-100/85 mb-3 text-center">Διάθεση</p>
          <MoodPicker
            value={entry.mood}
            onChange={(mood: MoodLevel) => updateEntryForDate(date, { mood })}
          />
          {(entry.mood || showMoodNote) && (
            <button
              onClick={() => setShowMoodNote(!showMoodNote)}
              className="mt-3 text-xs text-primary-400 hover:text-primary-300 transition-colors w-full text-center"
            >
              {showMoodNote ? 'Απόκρυψη σημείωσης' : '+ Σημείωση διάθεσης'}
            </button>
          )}
          {showMoodNote && (
            <textarea
              value={entry.moodNote}
              onChange={(e) => updateEntryForDate(date, { moodNote: e.target.value })}
              placeholder="Σημείωση διάθεσης..."
              className="mt-2 w-full bg-primary-500/10 border border-primary-300/25 rounded-xl p-3 text-sm text-white placeholder-primary-200/40 focus:outline-none focus:border-primary-400/30 resize-none animate-fade-in"
              rows={2}
            />
          )}
        </div>

        {/* Water — now passes date so it edits the correct day */}
        <HabitCard
          icon="🥤"
          title="Ενυδάτωση"
          subtitle={`${entry.water.toFixed(2)} L / ${entry.waterGoal.toFixed(1)} L`}
          badge={entry.water >= entry.waterGoal ? '✓' : undefined}
          badgeColor="green"
          completed={entry.water >= entry.waterGoal}
          accentColor="#3B82F6"
        >
          <WaterTracker date={date} />
        </HabitCard>

        {/* Nutrition */}
        <HabitCard
          icon="🥗"
          title="Διατροφή"
          subtitle={entry.nutrition ? nutritionMedalEmojis[entry.nutrition] : 'Επίλεξε'}
          completed={entry.nutrition !== null && entry.nutrition !== 'none'}
          accentColor="#34D399"
        >
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { medal: 'gold' as NutritionMedal, emoji: '🥇', label: 'Τέλεια', active: 'bg-gradient-to-br from-amber-500/25 to-yellow-500/10 border-amber-300/45 text-amber-200 shadow-[0_6px_16px_rgba(251,191,36,0.2)]' },
              { medal: 'silver' as NutritionMedal, emoji: '🥈', label: 'Καλά', active: 'bg-gradient-to-br from-slate-300/20 to-slate-400/10 border-slate-300/40 text-slate-100' },
              { medal: 'bronze' as NutritionMedal, emoji: '🥉', label: 'Αποδεκτή', active: 'bg-gradient-to-br from-orange-500/20 to-amber-700/15 border-orange-400/40 text-orange-200' },
              { medal: 'none' as NutritionMedal, emoji: '👎', label: 'Κακή', active: 'bg-danger-500/15 border-danger-400/35 text-danger-200' },
            ].map((item) => {
              const isSelected = entry.nutrition === item.medal;
              return (
                <button
                  key={item.medal}
                  onClick={() => updateEntryForDate(date, { nutrition: item.medal })}
                  className={`flex items-center gap-3 min-w-0 overflow-hidden p-2 rounded-2xl border transition-all duration-200 ease-spring ${
                    isSelected
                      ? `${item.active} scale-[1.03]`
                      : 'bg-primary-500/10 border-primary-300/25 text-primary-100/85 hover:bg-primary-500/10 active:scale-95'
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

        {/* Exercise */}
        <HabitCard
          icon="💪"
          title="Άσκηση"
          subtitle={entry.exercise ? 'Καταγραμμένη' : 'Καταγραφή'}
          completed={entry.exercise !== null && entry.exercise !== 'none'}
          accentColor="#F472A0"
        >
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { medal: 'gold' as ExerciseMedal, emoji: '🥇', label: 'Τέλεια', active: 'bg-gradient-to-br from-amber-500/25 to-yellow-500/10 border-amber-300/45 text-amber-200 shadow-[0_6px_16px_rgba(251,191,36,0.2)]' },
              { medal: 'silver' as ExerciseMedal, emoji: '🥈', label: 'Καλά', active: 'bg-gradient-to-br from-slate-300/20 to-slate-400/10 border-slate-300/40 text-slate-100' },
              { medal: 'bronze' as ExerciseMedal, emoji: '🥉', label: 'Αποδεκτή', active: 'bg-gradient-to-br from-orange-500/20 to-amber-700/15 border-orange-400/40 text-orange-200' },
              { medal: 'none' as ExerciseMedal, emoji: '👎', label: 'Κακή', active: 'bg-danger-500/15 border-danger-400/35 text-danger-200' },
            ].map((item) => {
              const isSelected = entry.exercise === item.medal;
              return (
                <button
                  key={item.medal}
                  onClick={() => updateEntryForDate(date, { exercise: item.medal })}
                  className={`flex items-center gap-3 min-w-0 overflow-hidden p-2 rounded-2xl border transition-all duration-200 ease-spring ${
                    isSelected
                      ? `${item.active} scale-[1.03]`
                      : 'bg-primary-500/10 border-primary-300/25 text-primary-100/85 hover:bg-primary-500/10 active:scale-95'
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
          subtitle={`${[entry.protein, entry.magnesium, entry.creatine].filter(Boolean).length}/3`}
          completed={entry.protein && entry.magnesium && entry.creatine}
          accentColor="#F59E0B"
        >
          <div className="space-y-2">
            {[
              { key: 'protein' as const, label: '☀️ Βιταμίνη D3+K2', value: entry.protein },
              { key: 'magnesium' as const, label: '💊 Μαγνήσιο', value: entry.magnesium },
              { key: 'creatine' as const, label: '⚡ Κρεατίνη 5g', value: entry.creatine },
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => updateEntryForDate(date, { [item.key]: !item.value } as Record<string, unknown>)}
                className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all duration-200 ease-spring active:scale-[0.98] tap-target ${
                  item.value
                    ? 'bg-secondary-500/15 border-secondary-400/35 text-secondary-100'
                    : 'bg-primary-500/10 border-primary-300/25 text-primary-100/85 hover:bg-primary-500/10'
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

        {/* Weight */}
        <HabitCard
          icon="⚖️"
          title="Βάρος"
          subtitle={typeof entry.weight === 'number' ? `${entry.weight.toFixed(1)} kg` : 'Καταγραφή'}
          completed={typeof entry.weight === 'number' && entry.weight > 0}
          accentColor="#34D399"
        >
          <label className="flex items-center justify-between gap-3">
            <span className="text-xs text-primary-100/85">Βάρος ημέρας (kg)</span>
            <input
              type="number"
              step="0.1"
              min={30}
              max={200}
              inputMode="decimal"
              placeholder="π.χ. 68.6"
              value={entry.weight ?? ''}
              onChange={(e) => {
                const raw = e.target.value.trim();
                if (!raw) {
                  updateEntryForDate(date, { weight: null });
                  return;
                }
                const val = parseFloat(raw.replace(',', '.'));
                if (Number.isFinite(val) && val > 0) {
                  updateEntryForDate(date, { weight: Math.round(val * 10) / 10 });
                }
              }}
              className="w-28 bg-primary-500/10 border border-primary-300/25 rounded-xl px-3 py-2 text-right text-sm font-semibold text-white placeholder-primary-200/40 focus:outline-none focus:border-primary-400/30 tabular-nums"
            />
          </label>
        </HabitCard>

        {/* Knee */}
        <HabitCard
          icon="🦵"
          title="Γόνατο"
          subtitle={entry.knee ? kneeStatusOptions.find(k => k.status === entry.knee)?.labelEl : 'Καταγραφή'}
          completed={entry.knee !== null}
          accentColor="#EF4444"
        >
          <div className="grid grid-cols-3 gap-2">
            {kneeStatusOptions.map((opt) => {
              const isSelected = entry.knee === opt.status;
              return (
                <button
                  key={opt.status}
                  onClick={() => updateEntryForDate(date, { knee: opt.status as KneeStatus })}
                  className={`flex flex-col items-center gap-1 min-w-0 overflow-hidden p-2 rounded-2xl border transition-all duration-200 ease-spring ${
                    isSelected
                      ? 'bg-primary-500/20 border-primary-300/45 scale-[1.03] shadow-[0_6px_14px_rgba(244,114,160,0.18)]'
                      : 'bg-primary-500/10 border-primary-300/25 hover:bg-primary-500/10 active:scale-95'
                  }`}
                  aria-pressed={isSelected}
                >
                  <span className={`text-2xl ${isSelected ? 'animate-wiggle-pop' : ''}`}>{opt.emoji}</span>
                  <span className={`max-w-full break-words text-center text-[11px] font-medium leading-tight ${isSelected ? 'text-primary-100' : 'text-primary-100/85'}`}>{opt.shortEl ?? opt.labelEl}</span>
                </button>
              );
            })}
          </div>
        </HabitCard>

        {/* Headache */}
        <HabitCard
          icon="🤕"
          title="Πονοκέφαλος"
          subtitle={entry.headache ? headacheStatusOptions.find(h => h.status === entry.headache)?.labelEl : 'Καταγραφή'}
          badge={entry.headache === 'none' ? '✅' : entry.headache === 'mild' ? '🟡' : entry.headache === 'strong' ? '🔴' : undefined}
          badgeColor={entry.headache === 'none' ? 'green' : entry.headache === 'strong' ? 'red' : 'amber'}
          completed={entry.headache !== null}
          accentColor="#F59E0B"
        >
          <div className="grid grid-cols-3 gap-2">
            {headacheStatusOptions.map((opt) => {
              const isSelected = entry.headache === opt.status;
              return (
                <button
                  key={opt.status}
                  onClick={() => updateEntryForDate(date, { headache: opt.status as HeadacheStatus })}
                  className={`flex flex-col items-center gap-1 min-w-0 overflow-hidden p-2 rounded-2xl border transition-all duration-200 ease-spring ${
                    isSelected
                      ? 'bg-primary-500/20 border-primary-300/45 scale-[1.03] shadow-[0_6px_14px_rgba(244,114,160,0.18)]'
                      : 'bg-primary-500/10 border-primary-300/25 hover:bg-primary-500/10 active:scale-95'
                  }`}
                  aria-pressed={isSelected}
                >
                  <span className={`text-2xl ${isSelected ? 'animate-wiggle-pop' : ''}`}>{opt.emoji}</span>
                  <span className={`max-w-full break-words text-center text-[11px] font-medium leading-tight ${isSelected ? 'text-primary-100' : 'text-primary-100/85'}`}>{opt.shortEl ?? opt.labelEl}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[10px] text-primary-200/60 mt-2 text-center">Παρατήρηση, όχι ιατρική διάγνωση.</p>
        </HabitCard>

        {/* Cycle */}
        <HabitCard
          icon="🩸"
          title="Κύκλος"
          subtitle={entry.cycleDay !== null ? `Ημέρα ${entry.cycleDay}` : 'Καταγραφή'}
          completed={entry.cycleDay !== null}
          accentColor="#EC4899"
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => updateEntryForDate(date, { cycleDay: Math.max(1, (entry.cycleDay ?? 1) - 1) })}
              className="w-11 h-11 rounded-2xl bg-primary-500/10 hover:bg-primary-500/10 border border-primary-300/25 flex items-center justify-center tap-target text-white transition-all active:scale-90"
            >−</button>
            <div className="flex-1 text-center">
              <span className="text-2xl font-bold tabular-nums text-white">{entry.cycleDay ?? '–'}</span>
              <p className="text-xs text-primary-100/85">ημέρα κύκλου</p>
            </div>
            <button
              onClick={() => updateEntryForDate(date, { cycleDay: Math.min(45, (entry.cycleDay ?? 0) + 1) })}
              className="w-11 h-11 rounded-2xl bg-primary-500/10 hover:bg-primary-500/10 border border-primary-300/25 flex items-center justify-center tap-target text-white transition-all active:scale-90"
            >+</button>
          </div>
        </HabitCard>

        {/* German */}
        <HabitCard
          icon="🇩🇪"
          title="Γερμανικά"
          subtitle={`${germanCount}/3`}
          completed={germanCount === 3}
          accentColor="#F59E0B"
        >
          <div className="space-y-2">
            {[
              { key: 'germanNews' as const, label: '📻 Γερμανικά νέα', value: entry.germanNews },
              { key: 'germanApp' as const, label: '📱 Ασκήσεις app', value: entry.germanApp },
              { key: 'germanReading' as const, label: '📚 Ανάγνωση', value: entry.germanReading },
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => updateEntryForDate(date, { [item.key]: !item.value } as Record<string, unknown>)}
                className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all duration-200 ease-spring active:scale-[0.98] tap-target ${
                  item.value
                    ? 'bg-secondary-500/15 border-secondary-400/35 text-secondary-100'
                    : 'bg-primary-500/10 border-primary-300/25 text-primary-100/85 hover:bg-primary-500/10'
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

        {/* Self-care */}
        <HabitCard
          icon="✨"
          title="Self-care"
          subtitle={`${selfCarePct}%`}
          completed={selfCarePct === 100}
          accentColor="#EC4899"
        >
          <div className="space-y-2">
            {[
              { key: 'skincareFace' as const, label: '🧴 Προσώπου', value: entry.skincareFace },
              { key: 'skincareBody' as const, label: '🧴 Σώματος', value: entry.skincareBody },
              { key: 'teeth' as const, label: '🦷 Δόντια + πλύσιμο', value: entry.teeth },
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => updateEntryForDate(date, { [item.key]: !item.value } as Record<string, unknown>)}
                className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all duration-200 ease-spring active:scale-[0.98] tap-target ${
                  item.value
                    ? 'bg-secondary-500/15 border-secondary-400/35 text-secondary-100'
                    : 'bg-primary-500/10 border-primary-300/25 text-primary-100/85 hover:bg-primary-500/10'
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
          <div className="neon-bar-track mt-2.5 !h-2.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-secondary-500 to-emerald-300 transition-all duration-500"
              style={{ width: `${selfCarePct}%` }}
            />
          </div>
        </HabitCard>

        {/* Bowel */}
        <HabitCard
          icon="🚶"
          title="Εντέρου"
          subtitle={entry.bowel ? (entry.bowel === 'yes' ? 'Ναι' : 'Όχι') : 'Καταγραφή'}
          completed={entry.bowel !== null}
          accentColor="#34D399"
        >
          <div className="grid grid-cols-2 gap-2">
            {[
              { status: 'yes' as BowelStatus, emoji: '✅', label: 'Ναι' },
              { status: 'no' as BowelStatus, emoji: '❌', label: 'Όχι' },
            ].map((opt) => {
              const isSelected = entry.bowel === opt.status;
              return (
                <button
                  key={opt.status}
                  onClick={() => updateEntryForDate(date, { bowel: opt.status })}
                  className={`flex items-center gap-2 min-w-0 overflow-hidden p-2 rounded-2xl border transition-all duration-200 ease-spring ${
                    isSelected
                      ? 'bg-primary-500/20 border-primary-300/45 scale-[1.02]'
                      : 'bg-primary-500/10 border-primary-300/25 hover:bg-primary-500/10 active:scale-95'
                  }`}
                  aria-pressed={isSelected}
                >
                  <span className={`text-xl ${isSelected ? 'animate-wiggle-pop' : ''}`}>{opt.emoji}</span>
                  <span className="text-sm font-medium text-white">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </HabitCard>

        {/* Notes */}
        <HabitCard
          icon="📝"
          title="Σημειώσεις"
          subtitle={entry.notes ? 'Υπάρχουν σημειώσεις' : 'Προσθήκη'}
          accentColor="#60A5FA"
        >
          <textarea
            value={entry.notes}
            onChange={(e) => updateEntryForDate(date, { notes: e.target.value })}
            placeholder="Σημειώσεις για αυτή την ημέρα..."
            className="w-full bg-primary-500/10 border border-primary-300/25 rounded-xl p-3 text-sm text-white placeholder-primary-200/40 focus:outline-none focus:border-primary-400/30 resize-none"
            rows={3}
          />
        </HabitCard>
      </div>

      {pickerOpen && (
        <WorkoutPicker
          selectedId={dayWorkout?.id ?? null}
          hasChoice={dayChoice !== null || getDayPlan(date) !== null}
          onPick={(workoutId) => {
            setDayPlan(date, workoutId);
            setPickerOpen(false);
          }}
          onCreateCustom={() => {
            setPickerOpen(false);
            setEditorOpen(true);
          }}
          onReset={() => {
            resetDayWorkout(date);
            setPickerOpen(false);
          }}
          onClose={() => setPickerOpen(false)}
        />
      )}

      {editorOpen && (
        <CustomWorkoutEditor
          initial={dayChoice?.custom ?? null}
          onSave={(custom) => {
            saveDayChoice(date, { custom });
            setEditorOpen(false);
          }}
          onCancel={() => setEditorOpen(false)}
        />
      )}
    </div>
  );
}
