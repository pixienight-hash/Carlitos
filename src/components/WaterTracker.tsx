import { useApp } from '@/context/AppContext';
import { waterQuickAdd, waterTargets } from '@/data/constants';
import { Check, Droplets, Minus, Plus } from 'lucide-react';

interface WaterTrackerProps {
  date?: string;
}

export default function WaterTracker({ date }: WaterTrackerProps) {
  const { todayDate, todayEntry, updateTodayEntry, getEntryForDate, updateEntryForDate } = useApp();
  const isHistorical = date !== undefined && date !== todayDate;

  const entry = isHistorical ? getEntryForDate(date!) : todayEntry;
  const water = entry.water;
  const goal = entry.waterGoal;
  const percentage = goal > 0 ? Math.min(100, Math.round((water / goal) * 100)) : 0;
  const isComplete = goal > 0 && water >= goal;

  const update = isHistorical
    ? (updates: Record<string, unknown>) => updateEntryForDate(date!, updates as Partial<typeof entry>)
    : (updates: Record<string, unknown>) => updateTodayEntry(updates as Partial<typeof todayEntry>);

  const adjustWater = (delta: number) => {
    const newWater = Math.max(0, Math.round((water + delta) * 100) / 100);
    update({ water: newWater });
  };

  const setGoal = (g: number) => {
    update({ waterGoal: g });
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-6">
        {/* Glass liquid bottle/tank */}
        <div
          className={`relative w-20 h-40 rounded-3xl bg-base-500/40 overflow-hidden border transition-all duration-300 shadow-[inset_0_2px_10px_rgba(0,0,0,0.45)] ${
            isComplete
              ? 'border-sky-300/50 shadow-[inset_0_2px_10px_rgba(0,0,0,0.4),0_0_22px_rgba(56,189,248,0.28)]'
              : 'border-white/10'
          }`}
        >
          {/* Rising liquid column */}
          <div
            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-blue-600 via-sky-500 to-cyan-400 transition-all duration-500 ease-out"
            style={{ height: `${percentage}%` }}
          >
            {/* Animated wave crest */}
            {percentage > 3 && percentage < 100 && (
              <div className="absolute -top-2.5 left-0 w-[200%] h-3 overflow-hidden pointer-events-none">
                <svg
                  viewBox="0 0 120 12"
                  preserveAspectRatio="none"
                  className="w-full h-full animate-wave-slide text-cyan-300/80"
                >
                  <path
                    d="M0,6 Q15,0 30,6 T60,6 T90,6 T120,6 L120,12 L0,12 Z"
                    fill="currentColor"
                  />
                </svg>
              </div>
            )}
            {/* Subtle playful bubbles */}
            {percentage > 18 && (
              <>
                <span className="absolute bottom-3 left-3 w-1.5 h-1.5 rounded-full bg-white/35" />
                <span className="absolute bottom-7 right-4 w-2 h-2 rounded-full bg-white/25" />
                <span className="absolute bottom-12 left-7 w-1 h-1 rounded-full bg-white/40" />
              </>
            )}
          </div>

          {/* Glass specular vertical reflection */}
          <div className="absolute top-2 bottom-2 left-1.5 w-1.5 rounded-full bg-gradient-to-b from-white/25 via-white/10 to-transparent pointer-events-none" />

          {/* Percentage overlay */}
          <div className="absolute inset-0 flex flex-col items-center justify-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
            <span className="text-2xl font-extrabold tabular-nums text-white">{percentage}%</span>
          </div>
        </div>

        {/* Liters readout + milestone */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline gap-1">
            <span className="metric-lg text-sky-300">{water.toFixed(2)}</span>
            <span className="text-sm font-semibold text-sky-400/80">L</span>
          </div>
          <span className="text-xs text-gray-400 tabular-nums">Στόχος {goal.toFixed(1)} L</span>
          {isComplete ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-secondary-500/20 text-secondary-300 border border-secondary-400/35 animate-pop w-fit">
              <Check size={12} /> Ολοκληρώθηκε!
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] text-sky-300/75">
              <Droplets size={12} /> Απομένουν {Math.max(0, goal - water).toFixed(2)} L
            </span>
          )}
        </div>
      </div>

      {/* Quick add / subtract chips */}
      <div className="flex items-center gap-2 flex-wrap justify-center">
        {waterQuickAdd.map((item) => (
          <button
            key={item.label}
            onClick={() => adjustWater(item.value)}
            className={`chip tap-target ${
              item.value > 0
                ? 'bg-sky-500/15 text-sky-200 border border-sky-400/35 hover:bg-sky-500/25 shadow-[0_2px_10px_rgba(56,189,248,0.16)]'
                : 'chip-inactive'
            }`}
          >
            {item.value > 0 ? <Plus size={14} /> : <Minus size={14} />}
            {item.label}
          </button>
        ))}
      </div>

      <div className="w-full pt-1 border-t border-white/5">
        <p className="label-sm mb-2">Στόχος</p>
        <div className="flex items-center gap-2 flex-wrap">
          {waterTargets.map((t) => (
            <button
              key={t}
              onClick={() => setGoal(t)}
              className={`chip tap-target ${
                goal === t
                  ? 'bg-sky-500/20 text-sky-100 border border-sky-400/40'
                  : 'chip-inactive'
              }`}
            >
              {t.toFixed(1)} L
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
