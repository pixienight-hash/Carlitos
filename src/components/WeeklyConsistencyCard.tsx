import { useEffect, useMemo, useState } from 'react';
import { Flame, Trophy } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  getWorkoutConsistencyHeatmap,
  type HeatmapIntensity,
  type WorkoutHeatmapDay,
} from '@/services/analytics';
import { formatShortDate, getDateParts, getDayOfWeekIndex } from '@/services/dates';
import { WORKOUT_LOGS_EVENT } from '@/services/workoutLogs';
import { CARDIO_LOGS_EVENT } from '@/services/cardioLogs';

const WEEKDAY_INITIALS = ['Δ', 'Τ', 'Τ', 'Π', 'Π', 'Σ', 'Κ'];
const WEEKDAY_SHORT_SUN0 = ['Κυρ', 'Δευ', 'Τρί', 'Τετ', 'Πέμ', 'Παρ', 'Σάβ'];
const MONTH_SHORT_EL = [
  'Ιαν', 'Φεβ', 'Μαρ', 'Απρ', 'Μαΐ', 'Ιουν',
  'Ιουλ', 'Αυγ', 'Σεπ', 'Οκτ', 'Νοε', 'Δεκ',
];

const LEVEL_STYLES: Record<HeatmapIntensity, string> = {
  0: 'bg-base-500/50 border-white/[0.07] hover:border-white/25',
  1: 'bg-primary-500/25 border-primary-400/30 hover:border-primary-300/60',
  2: 'bg-primary-500/50 border-primary-400/45 hover:border-primary-300/70',
  3: 'bg-primary-500/80 border-primary-300/65 hover:border-primary-200/90',
  4: 'bg-gradient-to-br from-primary-300 to-rose-500 border-primary-200/85 shadow-[0_0_10px_rgba(244,114,160,0.5)] hover:brightness-110',
};

const MEDAL_LABELS: Record<string, string> = {
  gold: '🥇 Τέλεια',
  silver: '🥈 Καλά',
  bronze: '🥉 Αποδεκτή',
  none: '👎 Κακή',
};

function describeDayActivity(day: WorkoutHeatmapDay): string {
  const parts: string[] = [];

  if (day.exerciseMedal && day.exerciseMedal !== 'none') {
    parts.push(MEDAL_LABELS[day.exerciseMedal]);
  }
  if (day.loggedExercises > 0) {
    parts.push(`${day.loggedExercises} ${day.loggedExercises === 1 ? 'άσκηση' : 'ασκήσεις'}`);
  }
  if (day.cardioSessions > 0) {
    const minText = day.cardioMinutes > 0 ? ` (${day.cardioMinutes}′)` : '';
    parts.push(`${day.cardioSessions} cardio${minText}`);
  }
  if (day.commute) {
    parts.push('🚲 Μετακίνηση');
  }

  if (parts.length > 0) return parts.join(' · ');
  if (day.exerciseMedal === 'none') return '👎 Κακή προπόνηση';
  return 'Ξεκούραση / καμία καταγραφή';
}

function formatDayHeader(day: WorkoutHeatmapDay): string {
  const dow = WEEKDAY_SHORT_SUN0[getDayOfWeekIndex(day.date)] ?? '';
  const shortDate = formatShortDate(day.date);
  return day.isToday ? `Σήμερα · ${dow} ${shortDate}` : `${dow} ${shortDate}`;
}

export default function WeeklyConsistencyCard() {
  const { todayDate, allEntries } = useApp();
  const [logRevision, setLogRevision] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => {
    setSelectedDate(null);
  }, [todayDate]);

  useEffect(() => {
    const bump = () => setLogRevision((r) => r + 1);
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === 'carlito_workout_logs' || e.key === 'carlito_cardio_logs') {
        bump();
      }
    };
    window.addEventListener(WORKOUT_LOGS_EVENT, bump);
    window.addEventListener(CARDIO_LOGS_EVENT, bump);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(WORKOUT_LOGS_EVENT, bump);
      window.removeEventListener(CARDIO_LOGS_EVENT, bump);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const heatmap = useMemo(() => {
    void logRevision;
    return getWorkoutConsistencyHeatmap(todayDate, 8, allEntries);
  }, [todayDate, allEntries, logRevision]);

  const allDays = useMemo(
    () => heatmap.weeks.flatMap((w) => w.days),
    [heatmap],
  );

  const selectedDay = useMemo(() => {
    if (selectedDate) {
      const found = allDays.find((d) => d.date === selectedDate && !d.isFuture);
      if (found) return found;
    }
    return allDays.find((d) => d.isToday) ?? allDays[allDays.length - 1] ?? null;
  }, [allDays, selectedDate]);

  // Determine month labels above columns whenever a week starts a new month (or for the first week)
  const columnLabels = useMemo(() => {
    let lastMonth = -1;
    return heatmap.weeks.map((week, idx) => {
      const isCurrent = idx === heatmap.weeks.length - 1;
      const { month } = getDateParts(week.weekStart);
      if (isCurrent) {
        lastMonth = month;
        return 'Τώρα';
      }
      if (month !== lastMonth) {
        lastMonth = month;
        return MONTH_SHORT_EL[month - 1] ?? '';
      }
      return '';
    });
  }, [heatmap.weeks]);

  return (
    <div className="card p-4 space-y-3.5 animate-slide-up" style={{ animationDelay: '120ms' }}>
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <Flame size={15} className="text-primary-400" />
            <span className="label-sm">ΣΥΝΕΠΕΙΑ ΕΒΔΟΜΑΔΑΣ</span>
          </div>
          <p className="text-[11px] text-gray-500 mt-0.5">
            Χάρτης προπονήσεων · τελευταίες 8 εβδομάδες
          </p>
        </div>

        <div
          className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold tabular-nums border ${
            heatmap.currentStreak > 0
              ? 'bg-gradient-to-r from-amber-500/20 to-primary-500/20 text-amber-200 border-amber-300/35 shadow-[0_4px_14px_rgba(251,191,36,0.16)]'
              : 'bg-white/5 text-gray-400 border-white/10'
          }`}
        >
          <Flame size={13} className={heatmap.currentStreak > 0 ? 'text-amber-300' : 'text-gray-500'} />
          <span>{heatmap.currentStreak}</span>
          <span className="text-[10px] font-medium opacity-80">ημ.</span>
        </div>
      </div>

      {/* Key Streak Metrics */}
      <div className="grid grid-cols-3 gap-2">
        <div className="px-2.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/[0.07] text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <p className="text-lg font-extrabold tabular-nums text-primary-200 leading-tight">
            {heatmap.thisWeekCount}
            <span className="text-xs font-medium text-gray-500">/7</span>
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">Αυτή την εβδ.</p>
        </div>
        <div className="px-2.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/[0.07] text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <p className="text-lg font-extrabold tabular-nums text-amber-200 leading-tight flex items-center justify-center gap-1">
            <Trophy size={13} className="text-warning-400" />
            {heatmap.bestStreak}
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">Ρεκόρ στρικ</p>
        </div>
        <div className="px-2.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/[0.07] text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <p className="text-lg font-extrabold tabular-nums text-secondary-300 leading-tight">
            {heatmap.totalWorkoutsInRange}
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">Προπ. (8 εβδ.)</p>
        </div>
      </div>

      {/* Contribution-Style Heatmap Grid (7 weekday rows × 8 week columns) */}
      <div className="space-y-1.5">
        {/* Month / Week Column Labels */}
        <div className="grid grid-cols-[18px_1fr] gap-2 items-center">
          <span />
          <div className="grid grid-cols-8 gap-1.5">
            {columnLabels.map((label, idx) => (
              <span
                key={heatmap.weeks[idx].weekStart}
                className={`text-[9px] text-center truncate ${
                  idx === heatmap.weeks.length - 1
                    ? 'text-primary-300 font-semibold'
                    : 'text-gray-500'
                }`}
              >
                {label}
              </span>
            ))}
          </div>
        </div>

        {/* Rows: Mon (0) -> Sun (6) */}
        <div className="space-y-1.5">
          {WEEKDAY_INITIALS.map((dayInitial, rowIdx) => (
            <div key={rowIdx} className="grid grid-cols-[18px_1fr] gap-2 items-center">
              <span className="text-[10px] font-medium text-gray-500 text-center select-none">
                {dayInitial}
              </span>
              <div className="grid grid-cols-8 gap-1.5">
                {heatmap.weeks.map((week) => {
                  const day = week.days[rowIdx];
                  const isSelected = selectedDay?.date === day.date && !day.isFuture;

                  if (day.isFuture) {
                    return (
                      <div
                        key={day.date}
                        aria-hidden="true"
                        className="aspect-square w-full rounded-[6px] border border-dashed border-white/[0.08] bg-transparent"
                      />
                    );
                  }

                  return (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => setSelectedDate(day.date)}
                      onMouseEnter={() => setSelectedDate(day.date)}
                      title={`${formatDayHeader(day)} — ${describeDayActivity(day)}`}
                      aria-label={`${formatDayHeader(day)}: ${describeDayActivity(day)}`}
                      aria-pressed={isSelected}
                      className={`aspect-square w-full rounded-[7px] border transition-all duration-150 ease-spring hover:scale-110 focus:outline-none ${
                        LEVEL_STYLES[day.level]
                      } ${
                        day.isToday
                          ? 'ring-2 ring-primary-200/90 ring-offset-1 ring-offset-base-800'
                          : isSelected
                            ? 'ring-1 ring-white/80 scale-[1.08]'
                            : ''
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Selected Day Readout */}
      {selectedDay && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-base-600/45 border border-white/5 text-xs">
          <span className="text-gray-300 font-medium shrink-0 tabular-nums">
            {formatDayHeader(selectedDay)}
          </span>
          <span
            className={`truncate text-right ${
              selectedDay.hasWorkout
                ? 'text-primary-200 font-medium'
                : selectedDay.commute
                  ? 'text-info-400'
                  : 'text-gray-500'
            }`}
          >
            {describeDayActivity(selectedDay)}
          </span>
        </div>
      )}

      {/* Footer: Weekly Streak & Intensity Legend */}
      <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px] text-gray-500">
        <span className="tabular-nums">
          {heatmap.activeWeeksStreak > 0
            ? `Σερί εβδομάδων (3+): ${heatmap.activeWeeksStreak}`
            : 'Στόχος: 3+ προπονήσεις / εβδ.'}
        </span>

        <div className="flex items-center gap-1" aria-label="Κλίμακα έντασης">
          <span>Λιγότερο</span>
          {([0, 1, 2, 3, 4] as HeatmapIntensity[]).map((lvl) => (
            <span
              key={lvl}
              className={`w-2.5 h-2.5 rounded-[3px] border inline-block ${LEVEL_STYLES[lvl]}`}
            />
          ))}
          <span>Περισσότερο</span>
        </div>
      </div>
    </div>
  );
}
