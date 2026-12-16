import { nutritionMedals } from '@/data/constants';
import { useApp } from '@/context/AppContext';
import type { NutritionMedal } from '@/types';

const medalStyles: Record<NutritionMedal, { active: string; text: string }> = {
  gold: {
    active: 'bg-gradient-to-br from-amber-500/25 to-yellow-500/10 border-amber-300/45 shadow-[0_6px_16px_rgba(251,191,36,0.22)]',
    text: 'text-amber-200',
  },
  silver: {
    active: 'bg-gradient-to-br from-slate-300/20 to-slate-400/10 border-slate-300/40 shadow-[0_6px_16px_rgba(203,213,225,0.16)]',
    text: 'text-slate-100',
  },
  bronze: {
    active: 'bg-gradient-to-br from-orange-500/20 to-amber-700/15 border-orange-400/40 shadow-[0_6px_16px_rgba(251,146,60,0.2)]',
    text: 'text-orange-200',
  },
  none: {
    active: 'bg-danger-500/15 border-danger-400/35 shadow-[0_6px_16px_rgba(248,113,113,0.18)]',
    text: 'text-danger-200',
  },
};

export default function MedalPicker() {
  const { todayEntry, updateTodayEntry } = useApp();

  return (
    <div className="grid grid-cols-2 gap-2.5">
      {nutritionMedals.map((item) => {
        const isSelected = todayEntry.nutrition === item.medal;
        const style = medalStyles[item.medal];
        return (
          <button
            key={item.medal}
            onClick={() => updateTodayEntry({ nutrition: item.medal })}
            className={`flex items-center gap-3 p-3 rounded-2xl border transition-all duration-200 ease-spring tap-target ${
              isSelected
                ? `${style.active} scale-[1.03]`
                : 'bg-white/[0.04] border-white/[0.06] hover:bg-white/[0.09] hover:border-white/15 active:scale-95'
            }`}
            aria-label={item.labelEl}
            aria-pressed={isSelected}
          >
            <span className={`text-2xl transition-transform duration-200 ease-spring ${isSelected ? 'scale-125 animate-wiggle-pop' : ''}`}>
              {item.emoji}
            </span>
            <span className={`text-sm font-semibold ${isSelected ? style.text : 'text-gray-300'}`}>
              {item.labelEl}
            </span>
          </button>
        );
      })}
    </div>
  );
}
