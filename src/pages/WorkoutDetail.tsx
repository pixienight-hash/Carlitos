import { useEffect, useState } from 'react';
import ExerciseCard from '@/components/ExerciseCard';
import { getDayLogs, saveDayLogs, getExerciseHistory, type DayWorkoutLogs, type ExerciseLog } from '@/services/workoutLogs';
import { resolveWorkout } from '@/services/daySchedule';
import { CARDIO_SESSION_OPTIONS, getCardioDay, saveCardioDay } from '@/services/cardioLogs';
import {
  getAllWeekTargets,
  getAutoProgressionEnabled,
  SETTINGS_EVENT,
  WEEK_TARGETS_EVENT,
  type WeekTargetsMap,
} from '@/services/weekTargets';
import { useApp } from '@/context/AppContext';
import { inputClass } from '@/components/sheetStyles';
import type { CardioDay, CardioSessionType } from '@/types';
import { ArrowLeft, Clock, Gauge, Activity, Bike, Dumbbell, Moon, Footprints, Plus, Trash2, Check, Info } from 'lucide-react';

interface WorkoutDetailProps {
  workoutId: string;
  date: string;
  onBack: () => void;
  onSaved?: () => void;
}

const emptyLog: ExerciseLog = { kg: '', sr: '', note: '', done: false };

export default function WorkoutDetail({ workoutId, date, onBack, onSaved }: WorkoutDetailProps) {
  const workout = resolveWorkout(workoutId, date);
  const { getEntryForDate, updateEntryForDate } = useApp();
  const [dayLogs, setDayLogs] = useState<DayWorkoutLogs>(() => getDayLogs(date));
  const [cardio, setCardio] = useState<CardioDay>(() => getCardioDay(date));
  const [weekTargets, setWeekTargets] = useState<WeekTargetsMap>(() => getAllWeekTargets());
  const [autoProgression, setAutoProgression] = useState<boolean>(() => getAutoProgressionEnabled());
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    setDayLogs(getDayLogs(date));
    setCardio(getCardioDay(date));
    setWeekTargets(getAllWeekTargets());
    setAutoProgression(getAutoProgressionEnabled());
    setSavedFeedback(false);
  }, [date, workoutId]);

  useEffect(() => {
    const syncTargets = () => setWeekTargets(getAllWeekTargets());
    const syncSettings = () => setAutoProgression(getAutoProgressionEnabled());
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === 'carlito_week_targets') syncTargets();
      if (!e.key || e.key === 'carlito_auto_progression') syncSettings();
    };
    window.addEventListener(WEEK_TARGETS_EVENT, syncTargets);
    window.addEventListener(SETTINGS_EVENT, syncSettings);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(WEEK_TARGETS_EVENT, syncTargets);
      window.removeEventListener(SETTINGS_EVENT, syncSettings);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  if (!workout) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Προπόνηση δεν βρέθηκε.</p>
      </div>
    );
  }

  const updateExerciseLog = (exerciseId: string, patch: Partial<ExerciseLog>) => {
    const next = { ...dayLogs, [exerciseId]: { ...emptyLog, ...dayLogs[exerciseId], ...patch } };
    setDayLogs(next);
    saveDayLogs(date, next);
  };

  const persistCardio = (next: CardioDay) => {
    setCardio(next);
    saveCardioDay(date, next);
  };

  const toggleCommute = () => {
    persistCardio({
      ...cardio,
      commute: !cardio.commute,
      commuteMin: !cardio.commute ? cardio.commuteMin ?? 30 : cardio.commuteMin,
    });
  };

  const updateCommuteMin = (val: string) => {
    if (val.trim() === '') {
      persistCardio({ ...cardio, commuteMin: undefined });
      return;
    }
    const parsed = parseInt(val, 10);
    if (Number.isFinite(parsed) && parsed >= 0) {
      persistCardio({ ...cardio, commuteMin: parsed });
    }
  };

  const addCardioSession = (type: CardioSessionType, defaultMinutes: number) => {
    persistCardio({
      ...cardio,
      sessions: [...cardio.sessions, { type, minutes: defaultMinutes, note: '' }],
    });
  };

  const updateSession = (index: number, patch: Partial<{ minutes: number; note: string }>) => {
    persistCardio({
      ...cardio,
      sessions: cardio.sessions.map((s, idx) => (idx === index ? { ...s, ...patch } : s)),
    });
  };

  const removeSession = (index: number) => {
    persistCardio({
      ...cardio,
      sessions: cardio.sessions.filter((_, idx) => idx !== index),
    });
  };

  const updateSteps = (val: string) => {
    if (val.trim() === '') {
      const next = { ...cardio };
      delete next.steps;
      persistCardio(next);
      return;
    }
    const parsed = parseInt(val, 10);
    if (Number.isFinite(parsed) && parsed >= 0) {
      persistCardio({ ...cardio, steps: parsed });
    }
  };

  const handleSave = () => {
    saveDayLogs(date, dayLogs);
    saveCardioDay(date, cardio);
    const existingEntry = getEntryForDate(date);
    updateEntryForDate(date, {
      exercise: existingEntry.exercise && existingEntry.exercise !== 'none' ? existingEntry.exercise : 'gold',
    });
    setSavedFeedback(true);
    window.setTimeout(() => {
      if (onSaved) {
        onSaved();
      } else {
        onBack();
      }
    }, 650);
  };

  const categoryConfig = {
    cycling: { icon: Bike, color: 'text-sky-300', bg: 'bg-gradient-to-br from-sky-400/25 to-blue-600/15 border border-sky-400/30' },
    strength: { icon: Dumbbell, color: 'text-primary-300', bg: 'bg-gradient-to-br from-primary-400/25 to-rose-600/15 border border-primary-400/30' },
    recovery: { icon: Moon, color: 'text-secondary-300', bg: 'bg-gradient-to-br from-secondary-400/25 to-emerald-600/15 border border-secondary-400/30' },
  };

  const config = categoryConfig[workout.category];
  const CategoryIcon = config.icon;
  const exercises = workout.exercises ?? [];
  const totalExercises = exercises.length;
  const completedCount = exercises.filter((e) => dayLogs[e.id]?.done).length;
  const progressPct = totalExercises > 0 ? Math.round((completedCount / totalExercises) * 100) : 0;

  const sessionLabel = (type: CardioSessionType) =>
    CARDIO_SESSION_OPTIONS.find((o) => o.type === type)?.label ?? type;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky header */}
      <div className="safe-top sticky top-0 z-40 glass border-b border-primary-200/10 px-5 pt-4 pb-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-2xl bg-white/[0.06] hover:bg-white/10 border border-white/10 flex items-center justify-center tap-target transition-all duration-200 ease-spring active:scale-90"
            aria-label="Πίσω"
          >
            <ArrowLeft size={20} className="text-gray-200" />
          </button>
          <div className="flex-1 min-w-0">
            <span className="label-sm">{workout.dayEl} · {date}</span>
            <h1 className="text-lg font-bold text-gray-100 truncate">{workout.nameEl}</h1>
          </div>
          <div className={`w-11 h-11 rounded-2xl ${config.bg} flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]`}>
            <CategoryIcon size={20} className={config.color} />
          </div>
        </div>
      </div>

      <div className="flex-1 px-5 py-4 pb-24 space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          {workout.duration && (
            <div className="card card-hover p-3 text-center">
              <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-400/25 flex items-center justify-center mx-auto mb-1.5">
                <Clock size={15} className="text-sky-300" />
              </div>
              <p className="text-[10px] text-gray-400">Διάρκεια</p>
              <p className="text-sm font-bold text-gray-100 mt-0.5">{workout.duration}</p>
            </div>
          )}
          {workout.intensityEl && (
            <div className="card card-hover p-3 text-center">
              <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/25 flex items-center justify-center mx-auto mb-1.5">
                <Gauge size={15} className="text-amber-300" />
              </div>
              <p className="text-[10px] text-gray-400">Ένταση</p>
              <p className="text-sm font-bold text-gray-100 mt-0.5">{workout.intensityEl}</p>
            </div>
          )}
          <div className="card card-hover p-3 text-center">
            <div className="w-8 h-8 rounded-xl bg-primary-500/15 border border-primary-400/25 flex items-center justify-center mx-auto mb-1.5">
              <Activity size={15} className="text-primary-300" />
            </div>
            <p className="text-[10px] text-gray-400">Τύπος</p>
            <p className="text-sm font-bold text-gray-100 mt-0.5 capitalize">
              {workout.category === 'cycling' ? 'Ποδήλατο' : workout.category === 'strength' ? 'Δύναμη' : 'Ανάπαυση'}
            </p>
          </div>
        </div>

        {/* Progress bar */}
        {totalExercises > 0 && (
          <div className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="label-sm">ΠΡΟΟΔΟΣ ΠΡΟΠΟΝΗΣΗΣ</span>
              <span className="text-sm font-extrabold text-primary-200 tabular-nums">
                {completedCount}/{totalExercises}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-base-500/60 overflow-hidden shadow-[inset_0_1px_2px_rgba(0,0,0,0.4)]">
              <div
                className={`h-full rounded-full transition-all duration-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] ${
                  progressPct === 100
                    ? 'bg-gradient-to-r from-secondary-500 to-emerald-300'
                    : 'bg-gradient-to-r from-primary-400 via-rose-400 to-amber-300'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Exercises */}
        {workout.exercises && (
          <div className="space-y-3">
            <span className="label-sm">ΑΣΚΗΣΕΙΣ</span>
            {workout.exercises.map((exercise, i) => (
              <ExerciseCard
                key={exercise.id}
                exercise={exercise}
                index={i}
                log={{ ...emptyLog, ...dayLogs[exercise.id] }}
                history={getExerciseHistory(exercise.id, date, 5)}
                weekTarget={weekTargets[exercise.id] ?? null}
                showAutoProgression={autoProgression}
                onChange={(patch) => updateExerciseLog(exercise.id, patch)}
              />
            ))}
          </div>
        )}

        {/* Notes */}
        {workout.notesEl && (
          <div className="card p-4">
            <span className="label-sm mb-2 block">ΣΗΜΕΙΩΣΕΙΣ</span>
            <p className="text-sm text-gray-400">{workout.notesEl}</p>
          </div>
        )}

        {/* Cardio section (always shown, including rest and cardio-only days) */}
        <div className="card p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="label-sm">CARDIO</span>
            <Bike size={16} className="text-info-400" />
          </div>

          {/* Commute toggle + minutes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 border border-white/5">
              <span className="text-sm font-medium text-gray-200">Ποδήλατο μετακίνησης σήμερα</span>
              <button
                type="button"
                role="switch"
                aria-checked={cardio.commute}
                onClick={toggleCommute}
                className={`toggle-pill shrink-0 ${cardio.commute ? 'toggle-pill-on' : 'toggle-pill-off'}`}
              >
                <span className={`toggle-knob ${cardio.commute ? 'toggle-knob-on' : ''}`} />
              </button>
            </div>
            {cardio.commute && (
              <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-base-600/40 border border-white/5 animate-fade-in">
                <span className="text-xs text-gray-400">Λεπτά μετακίνησης</span>
                <input
                  type="number"
                  min={0}
                  step={5}
                  inputMode="numeric"
                  value={cardio.commuteMin ?? ''}
                  onChange={(e) => updateCommuteMin(e.target.value)}
                  placeholder="30"
                  className="w-24 bg-base-700 border border-white/10 rounded-lg px-2.5 py-1.5 text-right text-sm font-semibold text-gray-100 focus:outline-none focus:border-primary-400/30 tabular-nums"
                />
              </label>
            )}
          </div>

          {/* Add cardio session buttons */}
          <div className="space-y-2">
            <span className="text-[10px] text-gray-500 uppercase tracking-wide block">Προσθήκη συνεδρίας cardio</span>
            <div className="grid grid-cols-1 gap-2">
              {CARDIO_SESSION_OPTIONS.map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => addCardioSession(opt.type, opt.defaultMinutes)}
                  className="w-full flex items-center justify-between gap-2 p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.07] hover:border-primary-300/25 text-left transition-all duration-200 ease-spring active:scale-[0.98]"
                >
                  <span className="text-xs font-semibold text-gray-200">{opt.label}</span>
                  <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-500/15 border border-primary-400/30 text-xs font-bold text-primary-200">
                    <Plus size={13} /> {opt.defaultMinutes}′
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Logged sessions */}
          {cardio.sessions.length > 0 && (
            <div className="space-y-2.5">
              <span className="text-[10px] text-gray-500 uppercase tracking-wide block">Συνεδρίες ημέρας</span>
              {cardio.sessions.map((session, idx) => (
                <div
                  key={`${session.type}-${idx}`}
                  className="p-3 rounded-xl bg-base-600/50 border border-white/10 space-y-2 animate-fade-in"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-gray-100">{sessionLabel(session.type)}</p>
                    <button
                      type="button"
                      onClick={() => removeSession(idx)}
                      aria-label="Διαγραφή συνεδρίας"
                      className="w-7 h-7 rounded-lg bg-white/5 hover:bg-danger-500/20 text-gray-400 hover:text-danger-400 flex items-center justify-center transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1">
                      <span className="text-[10px] text-gray-500 uppercase">Λεπτά</span>
                      <input
                        type="number"
                        min={1}
                        inputMode="numeric"
                        value={session.minutes}
                        onChange={(e) =>
                          updateSession(idx, { minutes: Math.max(0, parseInt(e.target.value, 10) || 0) })
                        }
                        className={`${inputClass} tabular-nums`}
                      />
                    </label>
                    <label className="col-span-2 space-y-1">
                      <span className="text-[10px] text-gray-500 uppercase">Σημείωση</span>
                      <input
                        type="text"
                        value={session.note}
                        onChange={(e) => updateSession(idx, { note: e.target.value })}
                        placeholder="Πώς ένιωσες / ρυθμός..."
                        className={inputClass}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Steps input */}
          <label className="block space-y-1">
            <span className="text-[10px] text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
              <Footprints size={12} className="text-info-400" />
              Βήματα
            </span>
            <input
              type="number"
              min={0}
              step={500}
              inputMode="numeric"
              value={cardio.steps ?? ''}
              onChange={(e) => updateSteps(e.target.value)}
              placeholder="π.χ. 9000"
              className={`${inputClass} tabular-nums`}
            />
          </label>

          {/* Knee & steps hint */}
          <div className="flex items-start gap-2 p-3 rounded-xl bg-info-500/5 border border-info-500/15">
            <Info size={15} className="text-info-400 shrink-0 mt-0.5" />
            <p className="text-xs text-gray-400 leading-relaxed">
              Απόφυγε stair-climber και άλματα λόγω του γόνατος. Στόχος 8.000–10.000 βήματα τις ημέρες χωρίς ποδήλατο.
            </p>
          </div>
        </div>
      </div>

      {/* Sticky Save bar */}
      <div className="sticky bottom-0 z-30 glass border-t border-white/10 px-5 py-3 safe-bottom">
        <button
          type="button"
          onClick={handleSave}
          disabled={savedFeedback}
          className={`w-full font-semibold rounded-xl py-3 px-5 tap-target transition-all duration-200 flex items-center justify-center gap-2 ${
            savedFeedback
              ? 'bg-secondary-500 text-white'
              : 'btn-primary'
          }`}
        >
          {savedFeedback ? (
            <>
              <Check size={18} />
              Αποθηκεύτηκε
            </>
          ) : (
            'Αποθήκευση'
          )}
        </button>
      </div>
    </div>
  );
}
