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
import { ArrowLeft, Clock, Gauge, Activity, Bike, Dumbbell, Moon, Footprints, Plus, Trash2, Check, Info, Droplets, CupSoda } from 'lucide-react';
import { addOrIncrementMealItem, eatenMacros, findLunchMealIndex, getDayMealState, loadPlan, recordFoodUsage, saveDayMeals, setMealEaten, setSyncedTotals } from '@/services/mealPlan';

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
  const [showPostWorkout, setShowPostWorkout] = useState(false);
  const [postFeedback, setPostFeedback] = useState('');

  useEffect(() => {
    setDayLogs(getDayLogs(date));
    setCardio(getCardioDay(date));
    setWeekTargets(getAllWeekTargets());
    setAutoProgression(getAutoProgressionEnabled());
    setSavedFeedback(false);
    setShowPostWorkout(false);
    setPostFeedback('');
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
        <p className="text-primary-200/60">Προπόνηση δεν βρέθηκε.</p>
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
    const doneCount = (workout.exercises ?? []).filter((e) => dayLogs[e.id]?.done).length;
    if (doneCount > 0) {
      setShowPostWorkout(true);
      return;
    }
    window.setTimeout(() => {
      if (onSaved) {
        onSaved();
      } else {
        onBack();
      }
    }, 650);
  };

  const finishPostWorkout = () => {
    if (onSaved) onSaved();
    else onBack();
  };

  const logProteinPostWorkout = () => {
    const plan = loadPlan();
    const state = getDayMealState(date, plan);
    const idx = findLunchMealIndex(state.meals);
    if (idx < 0) { setPostFeedback('Δεν βρέθηκε γεύμα μετά το γυμναστήριο.'); return; }
    const nextMeals = addOrIncrementMealItem(state.meals, idx, 'protein-powder', 30);
    const nextEaten = { ...state.eaten, [nextMeals[idx].id]: true };
    saveDayMeals(date, nextMeals);
    setMealEaten(date, nextMeals[idx].id, true);
    const totals = eatenMacros(nextMeals, nextEaten, plan.foods);
    setSyncedTotals(date, { kcal: Math.round(totals.kcal), protein: Math.round(totals.protein * 10) / 10 });
    recordFoodUsage('protein-powder');
    setPostFeedback('✓ Η πρωτεΐνη σου καταγράφηκε μετά το γυμναστήριο.');
  };

  const addWaterPostWorkout = () => {
    const entry = getEntryForDate(date);
    updateEntryForDate(date, { water: Math.round((entry.water + 0.25) * 100) / 100 });
    setPostFeedback('✓ Προστέθηκαν 250 ml νερό.');
  };

  const categoryConfig = {
    cycling: { icon: Bike, color: 'text-primary-200', bg: 'bg-gradient-to-br from-primary-400/25 to-primary-700/15 border border-primary-400/30' },
    strength: { icon: Dumbbell, color: 'text-primary-300', bg: 'bg-gradient-to-br from-primary-400/25 to-rose-600/15 border border-primary-400/30' },
    recovery: { icon: Moon, color: 'text-primary-200', bg: 'bg-gradient-to-br from-primary-400/25 to-primary-700/15 border border-primary-400/30' },
  };

  const config = categoryConfig[workout.category];
  const CategoryIcon = config.icon;
  const exercises = workout.exercises ?? [];
  const totalExercises = exercises.length;
  const completedCount = exercises.filter((e) => dayLogs[e.id]?.done).length;
  const progressPct = totalExercises > 0 ? Math.round((completedCount / totalExercises) * 100) : 0;

  const heroPhoto = workout.category === 'cycling' ? '/images/cardio-bike.jpg' : workout.category === 'recovery' ? '/images/rest-yoga.jpg' : workout.nameEl.toUpperCase().includes('ΠΛΑΤΗ') ? '/images/back-workout.jpg' : workout.nameEl.toUpperCase().includes('ΓΛΟΥΤ') || workout.nameEl.toUpperCase().includes('ΠΟΔΙΑ') ? '/images/glutes-legs.jpg' : '/images/hero-dumbbells.jpg';
  const sessionLabel = (type: CardioSessionType) =>
    CARDIO_SESSION_OPTIONS.find((o) => o.type === type)?.label ?? type;

  return (
    <div className="min-h-screen flex flex-col w-full max-w-full min-w-0 overflow-x-clip">
      {/* Sticky header */}
      <div className="safe-top sticky top-0 z-40 glass border-b border-primary-300/25 px-4 pt-4 pb-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="neon-stepper"
            aria-label="Πίσω"
          >
            <ArrowLeft size={20} className="text-white" />
          </button>
          <div className="flex-1 min-w-0">
            <span className="label-sm">{workout.dayEl} · {date}</span>
            <h1 className="text-lg font-bold text-white truncate">{workout.nameEl}</h1>
          </div>
          <div className={`w-11 h-11 rounded-2xl ${config.bg} flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]`}>
            <CategoryIcon size={20} className={config.color} />
          </div>
        </div>
      </div>

      <div className="flex-1 px-4 py-4 pb-24 space-y-3 min-w-0">
        <div className="photo-hero min-h-[128px]">
          <img src={heroPhoto} alt="" />
          <div className="photo-hero-shade" />
          <div className="relative flex min-h-[128px] flex-col justify-end p-3.5">
            <span className="label-sm text-primary-200">{workout.dayEl}</span>
            <h2 className="text-2xl font-extrabold leading-tight text-white">{workout.nameEl}</h2>
            {totalExercises > 0 && <p className="mt-1 text-sm font-bold text-primary-100">{completedCount}/{totalExercises} ασκήσεις · {progressPct}%</p>}
          </div>
        </div>
        {/* Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          {workout.duration && (
            <div className="neon-stat !p-3">
              <div className="neon-icon !h-9 !w-9">
                <Clock size={15} className="text-primary-200" />
              </div>
              <p className="text-[10px] text-primary-100/85">Διάρκεια</p>
              <p className="text-sm font-bold text-white mt-0.5">{workout.duration}</p>
            </div>
          )}
          {workout.intensityEl && (
            <div className="neon-stat !p-3">
              <div className="neon-icon !h-9 !w-9">
                <Gauge size={15} className="text-primary-200" />
              </div>
              <p className="text-[10px] text-primary-100/85">Ένταση</p>
              <p className="text-sm font-bold text-white mt-0.5">{workout.intensityEl}</p>
            </div>
          )}
          <div className="neon-stat !p-3">
            <div className="neon-icon !h-9 !w-9">
              <Activity size={15} className="text-primary-300" />
            </div>
            <p className="text-[10px] text-primary-100/85">Τύπος</p>
            <p className="text-sm font-bold text-white mt-0.5 capitalize">
              {workout.category === 'cycling' ? 'Ποδήλατο' : workout.category === 'strength' ? 'Δύναμη' : 'Ανάπαυση'}
            </p>
          </div>
        </div>

        {/* Progress bar */}
        {totalExercises > 0 && (
          <div className="neon-panel p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="label-sm">ΠΡΟΟΔΟΣ ΠΡΟΠΟΝΗΣΗΣ</span>
              <span className="text-sm font-extrabold text-primary-200 tabular-nums">
                {completedCount}/{totalExercises}
              </span>
            </div>
            <div className="neon-bar-track">
              <div
                className="neon-bar-fill"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {showPostWorkout && (
          <section className="photo-hero p-3.5 animate-slide-up" aria-label="Μετά την προπόνηση">
            <img src="/images/meal-shake.jpg" alt="" />
            <div className="photo-hero-shade" />
            <div className="relative space-y-3">
              <span className="label-sm text-primary-200">ΜΕΤΑ ΤΗΝ ΠΡΟΠΟΝΗΣΗ</span>
              <h2 className="text-2xl font-extrabold leading-tight text-white">Μπράβο, Maria. {completedCount}/{totalExercises} ασκήσεις{workout.duration ? ` · ${workout.duration}` : ''}</h2>
              <div className="flex flex-wrap gap-1.5">
                {exercises.filter((e) => dayLogs[e.id]?.done).map((e) => (
                  <span key={e.id} className="inline-flex items-center gap-1 rounded-full border border-primary-300/40 bg-primary-500/20 px-2.5 py-1 text-xs font-bold text-white"><Check size={12} /> {e.nameEl ?? e.name}</span>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2.5 [&>*]:min-w-0">
                <button type="button" onClick={logProteinPostWorkout} className="neon-pill-on flex items-center justify-center gap-2 rounded-2xl px-3 py-3 text-sm font-extrabold active:scale-[0.98]"><CupSoda size={17} /> Πρωτεΐνη 30 g</button>
                <button type="button" onClick={addWaterPostWorkout} className="flex items-center justify-center gap-2 rounded-2xl border border-primary-300/40 bg-primary-500/15 px-3 py-3 text-sm font-extrabold text-white active:scale-[0.98]"><Droplets size={17} /> Νερό +250 ml</button>
              </div>
              {postFeedback && <p className="text-sm font-bold text-primary-100">{postFeedback}</p>}
              <button type="button" onClick={finishPostWorkout} className="btn-primary w-full py-3 text-sm font-extrabold">Τέλος</button>
            </div>
          </section>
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
          <div className="neon-panel p-3">
            <span className="label-sm mb-2 block">ΣΗΜΕΙΩΣΕΙΣ</span>
            <p className="text-sm text-primary-100/85">{workout.notesEl}</p>
          </div>
        )}

        {/* Cardio section (always shown, including rest and cardio-only days) */}
        <div className="neon-panel p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="label-sm">CARDIO</span>
            <Bike size={16} className="text-primary-300" />
          </div>

          {/* Commute toggle + minutes */}
          <div className="space-y-2">
            <div className="neon-inner flex items-center justify-between gap-3 p-3.5">
              <span className="text-sm font-medium text-white">Ποδήλατο μετακίνησης σήμερα</span>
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
              <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-2xl bg-base-600/40 border border-primary-300/15 animate-fade-in">
                <span className="text-xs text-primary-100/85">Λεπτά μετακίνησης</span>
                <input
                  type="number"
                  min={0}
                  step={5}
                  inputMode="numeric"
                  value={cardio.commuteMin ?? ''}
                  onChange={(e) => updateCommuteMin(e.target.value)}
                  placeholder="30"
                  className="w-24 bg-base-700 border border-primary-300/25 rounded-2xl px-2.5 py-1.5 text-right text-sm font-semibold text-white focus:outline-none focus:border-primary-400/30 tabular-nums"
                />
              </label>
            )}
          </div>

          {/* Add cardio session buttons */}
          <div className="space-y-2">
            <span className="text-[10px] text-primary-200/60 uppercase tracking-wide block">Προσθήκη συνεδρίας cardio</span>
            <div className="grid grid-cols-1 gap-2">
              {CARDIO_SESSION_OPTIONS.map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => addCardioSession(opt.type, opt.defaultMinutes)}
                  className="neon-toggle"
                >
                  <span className="text-xs font-semibold text-white">{opt.label}</span>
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
              <span className="text-[10px] text-primary-200/60 uppercase tracking-wide block">Συνεδρίες ημέρας</span>
              {cardio.sessions.map((session, idx) => (
                <div
                  key={`${session.type}-${idx}`}
                  className="neon-inner p-3.5 space-y-2 animate-fade-in"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-white">{sessionLabel(session.type)}</p>
                    <button
                      type="button"
                      onClick={() => removeSession(idx)}
                      aria-label="Διαγραφή συνεδρίας"
                      className="w-7 h-7 rounded-2xl bg-primary-500/10 hover:bg-danger-500/20 text-primary-100/85 hover:text-danger-400 flex items-center justify-center transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1">
                      <span className="text-[10px] text-primary-200/60 uppercase">Λεπτά</span>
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
                      <span className="text-[10px] text-primary-200/60 uppercase">Σημείωση</span>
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
            <span className="text-[10px] text-primary-200/60 uppercase tracking-wide flex items-center gap-1.5">
              <Footprints size={12} className="text-primary-300" />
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
          <div className="neon-inner flex items-start gap-2 p-3.5">
            <Info size={15} className="text-primary-300 shrink-0 mt-0.5" />
            <p className="text-xs text-primary-100/85 leading-relaxed">
              Απόφυγε stair-climber και άλματα λόγω του γόνατος. Στόχος 8.000–10.000 βήματα τις ημέρες χωρίς ποδήλατο.
            </p>
          </div>
        </div>
      </div>

      {/* Sticky Save bar */}
      <div className="sticky bottom-0 z-30 glass border-t border-primary-300/35 px-4 py-3 safe-bottom">
        <button
          type="button"
          onClick={handleSave}
          disabled={savedFeedback}
          className={`w-full font-semibold rounded-2xl py-3 px-4 tap-target transition-all duration-200 flex items-center justify-center gap-2 ${
            savedFeedback
              ? 'bg-primary-500 text-white'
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
