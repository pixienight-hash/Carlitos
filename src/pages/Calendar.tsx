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
  if (score === null) return 'bg-primary-200/25';
  if (score >= 70) return 'bg-primary-400 shadow-[0_0_8px_rgba(247,37,133,0.9)]';
  if (score >= 40) return 'bg-primary-300/70';
  return 'bg-danger-400';
}

function getStatusTile(score: number | null): string {
  if (score === null) return 'bg-primary-500/[0.06] border-primary-300/10';
  if (score >= 70) return 'bg-gradient-to-br from-primary-500/45 to-primary-800/35 border-primary-300/60 shadow-[0_0_14px_rgba(247,37,133,0.35)]';
  if (score >= 40) return 'bg-primary-500/20 border-primary-300/35';
  return 'bg-danger-500/15 border-danger-400/30';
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
    <div className="min-h-screen pb-nav w-full max-w-full min-w-0 overflow-x-clip">
      <div className="safe-top px-5 pt-7 pb-5">
        <div className="photo-hero min-h-[104px]">
          <img src="/images/rest-yoga.jpg" alt="" />
          <div className="photo-hero-shade" />
          <div className="relative flex min-h-[104px] flex-col justify-end p-3.5">
            <span className="label-sm text-primary-200">CARLITO</span>
            <h1 className="screen-title">Ημερολόγιο</h1>
          </div>
        </div>
      </div>

      <div className="screen-shell min-w-0 space-y-5">
        {/* Month navigation */}
        <div className="neon-panel min-w-0 p-3">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={prevMonth}
              className="neon-stepper"
              aria-label="Προηγούμενος μήνας"
            >
              <ChevronLeft size={20} className="text-primary-100/85" />
            </button>
            <h2 className="min-w-0 truncate text-center text-lg font-extrabold text-white sm:text-xl">
              {greekMonthNames[month]} {year}
            </h2>
            <button
              onClick={nextMonth}
              className="neon-stepper"
              aria-label="Επόμενος μήνας"
            >
              <ChevronRight size={20} className="text-primary-100/85" />
            </button>
          </div>

          {/* Day headers */}
          <div className="grid min-w-0 grid-cols-7 gap-1 [&>*]:min-w-0 mb-2">
            {greekDayShort.map((day) => (
              <div key={day} className="text-center">
                <span className="text-[10px] font-semibold text-primary-200/60 uppercase">{day}</span>
              </div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid min-w-0 grid-cols-7 gap-1 [&>*]:min-w-0">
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
                  className={`relative flex aspect-square min-h-0 min-w-0 flex-col items-center justify-center rounded-2xl border transition-all duration-200 ease-spring ${
                    getStatusTile(score)
                  } ${
                    isToday ? 'ring-2 ring-primary-300 shadow-[0_0_18px_rgba(247,37,133,0.65)]' : ''
                  } ${isFuture ? 'opacity-30' : 'hover:scale-105 hover:bg-primary-500/20 active:scale-95'}`}
                  aria-label={`${day} ${greekMonthNames[month]} ${year} — ${getStatusLabel(score)}`}
                >
                  <span className={`text-base font-extrabold tabular-nums ${isToday ? 'text-white' : 'text-primary-50'}`}>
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
              <div className="w-3 h-3 rounded-full bg-primary-400 shadow-[0_0_8px_rgba(247,37,133,0.9)]" />
              <span className="text-[10px] text-primary-200/60">Εξαιρετική</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-primary-300/70" />
              <span className="text-[10px] text-primary-200/60">Μερική</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-danger-500/80" />
              <span className="text-[10px] text-primary-200/60">Δύσκολη</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-primary-200/25" />
              <span className="text-[10px] text-primary-200/60">Καμία</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-warning-400" />
              <span className="text-[10px] text-primary-200/60">Πονοκέφαλος</span>
            </div>
          </div>
        </div>

        <p className="text-xs text-primary-200/60 text-center px-4">
          Επίλεξε μια ημέρα για να δεις ή να επεξεργαστείς το ημερολόγιο.
        </p>
      </div>
    </div>
  );
}
