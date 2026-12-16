import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { calculateDailyScore } from '@/services/analytics';
import { getDateParts } from '@/services/dates';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CalendarProps {
  onSelectDate: (date: string) => void;
}

const greekMonthNames = [
  'Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος',
  'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος',
];

const greekDayShort = ['Δευ', 'Τρι', 'Τετ', 'Πεμ', 'Παρ', 'Σαβ', 'Κυρ'];

function getStatusColor(score: number | null): string {
  if (score === null) return 'bg-base-400/40';
  if (score >= 70) return 'bg-secondary-400';
  if (score >= 40) return 'bg-warning-400';
  return 'bg-danger-400';
}

function getStatusTile(score: number | null): string {
  if (score === null) return 'bg-white/[0.02] border-transparent';
  if (score >= 70) return 'bg-secondary-500/15 border-secondary-400/25';
  if (score >= 40) return 'bg-warning-500/15 border-warning-400/25';
  return 'bg-danger-500/15 border-danger-400/25';
}

function getStatusLabel(score: number | null): string {
  if (score === null) return 'Καμία καταγραφή';
  if (score >= 70) return 'Εξαιρετική';
  if (score >= 40) return 'Μερική';
  return 'Δύσκολη';
}

export default function Calendar({ onSelectDate }: CalendarProps) {
  const { todayDate, allEntries } = useApp();
  const prevTodayRef = useRef(todayDate);
  const [viewMonth, setViewMonth] = useState(() => {
    const { year: y, month: m } = getDateParts(todayDate);
    return { year: y, month: m - 1 };
  });

  useEffect(() => {
    const prevParts = getDateParts(prevTodayRef.current);
    const nextParts = getDateParts(todayDate);
    prevTodayRef.current = todayDate;
    if (prevParts.year !== nextParts.year || prevParts.month !== nextParts.month) {
      setViewMonth((curr) =>
        curr.year === prevParts.year && curr.month === prevParts.month - 1
          ? { year: nextParts.year, month: nextParts.month - 1 }
          : curr,
      );
    }
  }, [todayDate]);

  const todayStr = todayDate;

  const { year, month } = viewMonth;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const firstDayOfMonth = new Date(Date.UTC(year, month, 1));
  const startOffset = (firstDayOfMonth.getUTCDay() + 6) % 7;

  const cells: (number | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const prevMonth = () =>
    setViewMonth((curr) =>
      curr.month === 0 ? { year: curr.year - 1, month: 11 } : { year: curr.year, month: curr.month - 1 },
    );
  const nextMonth = () =>
    setViewMonth((curr) =>
      curr.month === 11 ? { year: curr.year + 1, month: 0 } : { year: curr.year, month: curr.month + 1 },
    );

  const getEntryScore = (day: number): number | null => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const entry = allEntries[dateStr];
    if (!entry) return null;
    const hasData = entry.mood !== null || entry.nutrition !== null || entry.exercise !== null ||
      entry.protein || entry.water > 0 || entry.germanNews || entry.germanApp || entry.germanReading ||
      entry.skincareFace || entry.skincareBody || entry.teeth || entry.knee !== null || entry.headache !== null;
    if (!hasData) return null;
    return calculateDailyScore(entry).total;
  };

  return (
    <div className="min-h-screen pb-nav">
      <div className="safe-top px-5 pt-6 pb-4">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-wide text-gradient-rose">Ημερολόγιο</h1>
      </div>

      <div className="px-5 space-y-4">
        {/* Month navigation */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={prevMonth}
              className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center tap-target transition-all duration-200 active:scale-95"
              aria-label="Προηγούμενος μήνας"
            >
              <ChevronLeft size={20} className="text-gray-300" />
            </button>
            <h2 className="text-lg font-bold text-gray-100">
              {greekMonthNames[month]} {year}
            </h2>
            <button
              onClick={nextMonth}
              className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center tap-target transition-all duration-200 active:scale-95"
              aria-label="Επόμενος μήνας"
            >
              <ChevronRight size={20} className="text-gray-300" />
            </button>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {greekDayShort.map((day) => (
              <div key={day} className="text-center">
                <span className="text-[10px] font-semibold text-gray-500 uppercase">{day}</span>
              </div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, i) => {
              if (day === null) {
                return <div key={i} className="aspect-square" />;
              }
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const score = getEntryScore(day);
              const isToday = dateStr === todayStr;
              const isFuture = dateStr > todayStr;
              const hasHeadache = allEntries[dateStr]?.headache === 'mild' || allEntries[dateStr]?.headache === 'strong';

              return (
                <button
                  key={i}
                  onClick={() => onSelectDate(dateStr)}
                  className={`aspect-square rounded-2xl border flex flex-col items-center justify-center transition-all duration-200 ease-spring tap-target relative ${
                    getStatusTile(score)
                  } ${
                    isToday ? 'ring-2 ring-primary-300/80 bg-primary-500/15' : ''
                  } ${isFuture ? 'opacity-30' : 'hover:scale-105 hover:bg-white/[0.08] active:scale-95'}`}
                  aria-label={`${day} ${greekMonthNames[month]} ${year} — ${getStatusLabel(score)}`}
                >
                  <span className={`text-sm font-semibold tabular-nums ${isToday ? 'text-primary-200 font-bold' : 'text-gray-200'}`}>
                    {day}
                  </span>
                  <div className="flex items-center gap-0.5 mt-0.5">
                    <div className={`w-2 h-2 rounded-full ${getStatusColor(score)}`} />
                    {hasHeadache && <div className="w-1.5 h-1.5 rounded-full bg-warning-300" />}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-3 mt-4 flex-wrap">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-secondary-500/80" />
              <span className="text-[10px] text-gray-500">Εξαιρετική</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-warning-500/80" />
              <span className="text-[10px] text-gray-500">Μερική</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-danger-500/80" />
              <span className="text-[10px] text-gray-500">Δύσκολη</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-base-400/40" />
              <span className="text-[10px] text-gray-500">Καμία</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-warning-400" />
              <span className="text-[10px] text-gray-500">Πονοκέφαλος</span>
            </div>
          </div>
        </div>

        <p className="text-xs text-gray-600 text-center px-4">
          Επίλεξε μια ημέρα για να δεις ή να επεξεργαστείς το ημερολόγιο.
        </p>
      </div>
    </div>
  );
}
