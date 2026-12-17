import { useState } from 'react';
import type { Exercise } from '@/types';
import {
  getExerciseProgressionAdvice,
  parseSetCount,
  type ExerciseHistoryEntry,
  type ExerciseLog,
  type ExerciseSetLog,
  type ProgressionAction,
} from '@/services/workoutLogs';
import type { WeekTarget } from '@/services/weekTargets';
import { formatShortDate } from '@/services/dates';
import { parseRestSeconds } from '@/services/restTime';
import { useRestTimer } from '@/context/RestTimerContext';
import ExerciseIllustration from './ExerciseIllustration';
import { exercisePhoto } from '@/data/exerciseImages';
import { ArrowUpRight, Check, ChevronDown, ChevronUp, History, Sparkles, Target, Timer, TrendingUp } from 'lucide-react';

interface ExerciseCardProps {
  exercise: Exercise;
  index: number;
  log: ExerciseLog;
  history: ExerciseHistoryEntry[];
  weekTarget?: WeekTarget | null;
  showAutoProgression?: boolean;
  onChange: (patch: Partial<ExerciseLog>) => void;
}

const inputClass =
  'w-full bg-white/[0.04] border border-white/10 rounded-xl p-2.5 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-primary-300/45 transition-colors';

const setInputClass =
  'w-full bg-base-800/75 border border-white/10 rounded-xl px-2.5 py-2 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-primary-300/50 transition-colors tabular-nums text-center font-medium';

const adviceStyles: Record<ProgressionAction, { box: string; title: string; icon: string }> = {
  increase: {
    box: 'bg-secondary-500/10 border-secondary-500/25',
    title: 'text-secondary-300',
    icon: 'text-secondary-400',
  },
  'build-reps': {
    box: 'bg-primary-500/10 border-primary-400/25',
    title: 'text-primary-200',
    icon: 'text-primary-300',
  },
  hold: {
    box: 'bg-warning-500/10 border-warning-500/25',
    title: 'text-warning-300',
    icon: 'text-warning-400',
  },
  'first-time': {
    box: 'bg-white/[0.03] border-white/10',
    title: 'text-gray-200',
    icon: 'text-gray-400',
  },
};

function safeStr(val: unknown): string {
  if (typeof val !== 'string') return '';
  if (val === 'NaN' || val === 'undefined') return '';
  return val;
}

function formatHistoryLine(entry: ExerciseHistoryEntry): string {
  const parts: string[] = [];
  const rawKg = safeStr(entry.log.kg).trim();
  const rawSr = safeStr(entry.log.sr).trim();
  if (rawKg) {
    parts.push(/kg|^bw$/i.test(rawKg) ? rawKg : `${rawKg} kg`);
  }
  if (rawSr) {
    parts.push(rawSr);
  } else if (entry.log.setsDone && entry.log.setsDone > 0) {
    parts.push(`${entry.log.setsDone} σετ`);
  }
  return parts.join(' · ') || (entry.log.done ? 'Ολοκληρώθηκε' : '–');
}

function legacyRepForSet(sr: string, idx: number): string {
  const clean = safeStr(sr).trim();
  if (!clean) return '';
  if (/[/,]/.test(clean)) {
    const parts = clean.split(/[/,]+/).map((p) => p.trim());
    return parts[idx] ?? '';
  }
  const timesMatch = /^(\d+)\s*[×x*]\s*(.+)$/i.exec(clean);
  if (timesMatch) {
    const count = parseInt(timesMatch[1], 10);
    if (Number.isFinite(count) && idx < count) {
      return timesMatch[2].trim();
    }
    return '';
  }
  return idx === 0 ? clean : '';
}

function summarizeSets(sets: ExerciseSetLog[]): {
  kg: string;
  sr: string;
  setsDone: number;
  done: boolean;
} {
  const kg = sets.map((s) => safeStr(s.kg).trim()).find(Boolean) ?? '';
  const nonEmptyReps = sets.map((s) => safeStr(s.reps).trim()).filter(Boolean);
  const sr = nonEmptyReps.join('/');
  const setsDone = sets.filter((s) => Boolean(s.done)).length;
  const done = sets.length > 0 && setsDone === sets.length;
  return { kg, sr, setsDone, done };
}

export default function ExerciseCard({
  exercise,
  index,
  log,
  history,
  weekTarget = null,
  showAutoProgression = false,
  onChange,
}: ExerciseCardProps) {
  const { start } = useRestTimer();
  const [showHistory, setShowHistory] = useState(false);

  const plannedSets = parseSetCount(exercise.sets);
  const setCount = Math.max(plannedSets || 1, weekTarget?.sets.length ?? 0, log.sets?.length ?? 0);
  const legacySetsDone = Math.min(setCount, Math.max(0, log.setsDone ?? (log.done ? setCount : 0)));
  const restSeconds = parseRestSeconds(exercise.rest);
  const previous = history[0] ?? null;

  // Retained for optional toggle in settings (default OFF)
  const advice = showAutoProgression ? getExerciseProgressionAdvice(exercise, history) : null;
  const adviceStyle = advice ? adviceStyles[advice.action] : null;
  const hasSuggestion = Boolean(advice && (advice.suggestedKg || advice.suggestedSr));
  const alreadyMatchesSuggestion = Boolean(
    advice &&
    (!advice.suggestedKg || safeStr(log.kg).trim() === advice.suggestedKg) &&
    (!advice.suggestedSr || safeStr(log.sr).trim() === advice.suggestedSr),
  );

  // Build resolved per-set state (prefilled with target kg when not yet customized by the user)
  const resolvedSets: ExerciseSetLog[] = Array.from({ length: setCount }, (_, idx) => {
    const saved = Array.isArray(log.sets) ? log.sets[idx] : undefined;
    const targetSet = weekTarget?.sets[idx] ?? weekTarget?.sets[weekTarget.sets.length - 1];
    if (saved !== undefined) {
      return {
        kg: safeStr(saved.kg),
        reps: safeStr(saved.reps),
        done: Boolean(saved.done),
      };
    }
    const legacyKg = safeStr(log.kg).trim();
    const targetKg = safeStr(targetSet?.kg);
    return {
      kg: legacyKg || targetKg || '',
      reps: legacyRepForSet(log.sr, idx),
      done: idx < legacySetsDone,
    };
  });

  const commitSets = (nextSets: ExerciseSetLog[]) => {
    const summary = summarizeSets(nextSets);
    onChange({
      sets: nextSets,
      kg: summary.kg,
      sr: summary.sr,
      setsDone: summary.setsDone,
      done: summary.done,
    });
  };

  const handleSetFieldChange = (idx: number, field: 'kg' | 'reps', value: string) => {
    const nextSets = resolvedSets.map((s, i) => (i === idx ? { ...s, [field]: value } : s));
    commitSets(nextSets);
  };

  const handleSetToggle = (idx: number) => {
    const wasDone = resolvedSets[idx]?.done ?? false;
    const nextDone = !wasDone;
    const nextSets = resolvedSets.map((s, i) => (i === idx ? { ...s, done: nextDone } : s));
    commitSets(nextSets);
    if (nextDone && restSeconds && restSeconds > 0) {
      start(exercise.nameEl, restSeconds);
    }
  };

  const handleToggleDone = () => {
    const nextDone = !log.done;
    const nextSets = resolvedSets.map((s) => ({ ...s, done: nextDone }));
    commitSets(nextSets);
  };

  const handleApplySuggestion = () => {
    if (!advice) return;
    const nextSets = resolvedSets.map((s) => ({
      ...s,
      kg: advice.suggestedKg ?? s.kg,
    }));
    const summary = summarizeSets(nextSets);
    onChange({
      sets: nextSets,
      kg: advice.suggestedKg ?? summary.kg,
      sr: advice.suggestedSr ?? summary.sr,
      setsDone: summary.setsDone,
      done: summary.done,
    });
  };

  const hasPreviousOrTarget = Boolean(weekTarget || previous);

  return (
    <div
      className={`card overflow-hidden transition-all duration-200 ${
        log.done
          ? 'border-secondary-400/35 bg-gradient-to-br from-secondary-500/[0.08] via-base-700/90 to-base-800/90 shadow-[0_10px_28px_rgba(52,211,153,0.1)]'
          : ''
      }`}
    >
      {(() => {
        const photo = exercisePhoto(exercise.name, exercise.illustrationType);
        return photo ? (
          <div className="relative h-40 overflow-hidden">
            <img src={photo} alt={exercise.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1b0416]/95 via-fuchsia-950/35 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
              <div className="min-w-0">
                <span className="label-sm text-primary-200">ΑΣΚΗΣΗ {index + 1}</span>
                <h3 className="text-xl font-extrabold leading-tight text-white drop-shadow">{exercise.nameEl}</h3>
                <p className="text-sm font-bold text-primary-200">{exercise.sets} × {exercise.reps}{exercise.weight ? ` · ${exercise.weight}` : ''}</p>
              </div>
              <button type="button" onClick={handleToggleDone} aria-label={log.done ? 'Ολοκληρώθηκε' : 'Σημείωση ολοκλήρωσης'} aria-pressed={log.done}
                className={`shrink-0 w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all active:scale-90 ${log.done ? 'bg-secondary-500 border-secondary-300 shadow-[0_0_16px_rgba(52,211,153,0.55)]' : 'border-white/60 bg-black/35 backdrop-blur'}`}>
                {log.done && <Check size={17} className="text-white" strokeWidth={2.8} />}
              </button>
            </div>
          </div>
        ) : null;
      })()}
      <div className="flex items-stretch gap-3.5 p-4">
        {!exercisePhoto(exercise.name, exercise.illustrationType) && exercise.illustrationType && (
          <div className="shrink-0 w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500/15 via-base-600/60 to-base-800/80 flex items-center justify-center overflow-hidden border border-primary-200/15">
            <ExerciseIllustration type={exercise.illustrationType} />
          </div>
        )}
        <div className="flex-1 min-w-0">
          {!exercisePhoto(exercise.name, exercise.illustrationType) && (
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="label-sm text-primary-300">ΑΣΚΗΣΗ {index + 1}</span>
                <h3 className="font-bold text-sm text-gray-100 mt-0.5 leading-snug">{exercise.nameEl}</h3>
              </div>
              <button type="button" onClick={handleToggleDone} aria-pressed={log.done}
                className={`shrink-0 w-8 h-8 rounded-full border-2 flex items-center justify-center ${log.done ? 'bg-secondary-500 border-secondary-300' : 'border-base-400 bg-white/[0.03]'}`}>
                {log.done && <Check size={15} className="text-white" strokeWidth={2.8} />}
              </button>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-sm font-extrabold text-primary-200">{exercise.sets} × {exercise.reps}</span>
            {exercise.weight && <span className="text-xs text-gray-300">{exercise.weight}</span>}
            {exercise.rest && (
              <span className="text-xs text-gray-400 inline-flex items-center gap-1">
                <Timer size={12} className="text-primary-300/80" /> διάλειμμα {exercise.rest}
              </span>
            )}
          </div>
          {exercise.notesEl && <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">{exercise.notesEl}</p>}
        </div>
      </div>

      {/* Optional Automatic Progression Suggestion Banner (hidden behind setting, default OFF) */}
      {showAutoProgression && advice && adviceStyle && (
        <div className="px-4 pb-3">
          <div className={`p-3 rounded-xl border space-y-2 ${adviceStyle.box}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                {advice.action === 'increase' ? (
                  <TrendingUp size={15} className={`${adviceStyle.icon} shrink-0 mt-0.5`} />
                ) : (
                  <Sparkles size={15} className={`${adviceStyle.icon} shrink-0 mt-0.5`} />
                )}
                <div className="min-w-0">
                  <p className={`text-xs font-bold leading-snug ${adviceStyle.title}`}>{advice.headline}</p>
                  <p className="text-[11px] text-gray-300/90 mt-1 leading-relaxed">{advice.detail}</p>
                </div>
              </div>

              {hasSuggestion && !alreadyMatchesSuggestion && (
                <button
                  type="button"
                  onClick={handleApplySuggestion}
                  className="shrink-0 h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-gray-100 inline-flex items-center gap-1 transition-all active:scale-95"
                >
                  <ArrowUpRight size={12} />
                  Εφαρμογή
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Weekly Target & Previous Performance above per-set inputs */}
      {hasPreviousOrTarget && (
        <div className="px-4 pb-3 space-y-2">
          {weekTarget && (
            <div className="p-3 rounded-2xl bg-gradient-to-r from-primary-500/15 to-amber-500/10 border border-primary-300/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] space-y-1">
              <div className="flex items-start gap-2">
                <Target size={14} className="text-primary-200 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-primary-100 tabular-nums">
                    Στόχος εβδομάδας: {weekTarget.text}
                  </p>
                  {weekTarget.note && (
                    <p className="text-[11px] text-primary-200/85 mt-0.5 leading-snug">
                      {weekTarget.note}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {previous && (
            <div className="px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-gray-400 truncate tabular-nums">
                  Προηγούμενη φορά ({formatShortDate(previous.date)}):{' '}
                  <strong className="text-gray-200">{formatHistoryLine(previous)}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setShowHistory((v) => !v)}
                  aria-expanded={showHistory}
                  className="shrink-0 inline-flex items-center gap-1 text-[11px] font-medium text-primary-300 hover:text-primary-200 transition-colors"
                >
                  <History size={12} />
                  <span>Ιστορικό ({history.length})</span>
                  {showHistory ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
              </div>

              {showHistory && history.length > 0 && (
                <div className="pt-1 space-y-1 animate-fade-in">
                  {history.map((entry, idx) => (
                    <div
                      key={`${entry.date}-${entry.exerciseId}-${idx}`}
                      className="flex items-center justify-between gap-2 text-[11px] px-2.5 py-1.5 rounded-lg bg-base-800/50 text-gray-300"
                    >
                      <span className="text-gray-400 tabular-nums shrink-0">{formatShortDate(entry.date)}</span>
                      <span className="font-medium tabular-nums truncate">{formatHistoryLine(entry)}</span>
                      {safeStr(entry.log.note).trim() && (
                        <span className="text-[10px] text-gray-500 truncate max-w-[110px]" title={entry.log.note}>
                          {entry.log.note.trim()}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Per-Set Inputs */}
      <div className="border-t border-white/5 px-4 py-3 space-y-2">
        <div className="grid grid-cols-[auto_1fr_1fr] gap-2 items-center text-[10px] font-semibold uppercase tracking-wide text-gray-500">
          <span className="w-16">Σετ</span>
          <span>kg</span>
          <span>Επαναλήψεις</span>
        </div>

        {resolvedSets.map((setItem, idx) => {
          const setNum = idx + 1;
          const targetSet = weekTarget?.sets[idx] ?? weekTarget?.sets[weekTarget.sets.length - 1];
          const kgPlaceholder = safeStr(previous?.log.kg).trim() || exercise.weight || 'kg';
          const repsPlaceholder = safeStr(targetSet?.reps) || exercise.reps || 'επ.';

          return (
            <div key={setNum} className="grid grid-cols-[auto_1fr_1fr] gap-2 items-center">
              <button
                type="button"
                onClick={() => handleSetToggle(idx)}
                aria-pressed={setItem.done}
                className={`w-16 h-9 px-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 border transition-all duration-150 ease-spring active:scale-90 ${
                  setItem.done
                    ? 'bg-secondary-500/25 text-secondary-200 border-secondary-400/50 shadow-[0_2px_10px_rgba(52,211,153,0.22)]'
                    : 'bg-white/[0.05] text-gray-200 border-white/10 hover:bg-white/10'
                }`}
              >
                {setItem.done && <Check size={11} strokeWidth={3} className="shrink-0 animate-pop" />}
                <span>Σ{setNum}</span>
              </button>

              <input
                type="text"
                inputMode="decimal"
                value={setItem.kg}
                onChange={(e) => handleSetFieldChange(idx, 'kg', e.target.value)}
                placeholder={kgPlaceholder}
                aria-label={`Σετ ${setNum} kg`}
                className={setInputClass}
              />

              <input
                type="text"
                value={setItem.reps}
                onChange={(e) => handleSetFieldChange(idx, 'reps', e.target.value)}
                placeholder={repsPlaceholder}
                aria-label={`Σετ ${setNum} επαναλήψεις`}
                className={setInputClass}
              />
            </div>
          );
        })}
      </div>

      <div className="border-t border-white/5 px-4 py-3">
        <label className="block space-y-1">
          <span className="text-[10px] text-gray-500 uppercase tracking-wide">Τι άλλαξα</span>
          <input
            type="text"
            value={safeStr(log.note)}
            onChange={(e) => onChange({ note: e.target.value })}
            placeholder="Σημείωση για αυτή την άσκηση..."
            className={inputClass}
          />
        </label>
      </div>
    </div>
  );
}
