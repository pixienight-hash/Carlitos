import type { MoodLevel } from '@/types';
import { moodOptions } from '@/data/constants';

interface MoodPickerProps {
  value: MoodLevel | null;
  onChange: (mood: MoodLevel) => void;
}

const moodAuras: Record<MoodLevel, { ring: string; label: string }> = {
  exhausted: {
    ring: 'bg-indigo-500/20 border-indigo-400/45 shadow-[0_6px_18px_rgba(129,140,248,0.28)]',
    label: 'text-indigo-300',
  },
  stressed: {
    ring: 'bg-orange-500/20 border-orange-400/45 shadow-[0_6px_18px_rgba(251,146,60,0.28)]',
    label: 'text-orange-300',
  },
  neutral: {
    ring: 'bg-sky-500/20 border-sky-400/45 shadow-[0_6px_18px_rgba(56,189,248,0.24)]',
    label: 'text-sky-300',
  },
  good: {
    ring: 'bg-secondary-500/20 border-secondary-400/45 shadow-[0_6px_18px_rgba(52,211,153,0.26)]',
    label: 'text-secondary-300',
  },
  happy: {
    ring: 'bg-primary-400/20 border-primary-300/50 shadow-[0_6px_18px_rgba(244,114,160,0.3)]',
    label: 'text-primary-200',
  },
  fire: {
    ring: 'bg-gradient-to-br from-amber-500/25 to-rose-500/25 border-amber-300/50 shadow-[0_6px_20px_rgba(251,191,36,0.32)]',
    label: 'text-amber-300',
  },
};

export default function MoodPicker({ value, onChange }: MoodPickerProps) {
  const selectedOption = moodOptions.find((m) => m.level === value);
  const selectedAura = value ? moodAuras[value] : null;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap">
        {moodOptions.map((option) => {
          const isSelected = value === option.level;
          const aura = moodAuras[option.level];
          return (
            <button
              key={option.level}
              onClick={() => onChange(option.level)}
              className={`flex flex-col items-center justify-center p-2.5 rounded-2xl border transition-all duration-200 ease-spring tap-target ${
                isSelected
                  ? `${aura.ring} scale-110 -translate-y-0.5`
                  : 'border-transparent bg-white/[0.03] hover:bg-white/[0.08] hover:scale-105 active:scale-90'
              }`}
              aria-label={option.labelEl}
              aria-pressed={isSelected}
            >
              <span
                className={`text-3xl sm:text-4xl transition-transform duration-200 ease-spring ${
                  isSelected ? 'scale-110 animate-wiggle-pop' : value ? 'opacity-55 hover:opacity-95' : 'opacity-80 hover:opacity-100'
                }`}
              >
                {option.emoji}
              </span>
            </button>
          );
        })}
      </div>
      {selectedOption && selectedAura && (
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.05] border border-white/10 animate-scale-in">
          <span className="text-sm">{selectedOption.emoji}</span>
          <span className={`text-xs font-bold ${selectedAura.label}`}>
            {selectedOption.labelEl}
          </span>
        </div>
      )}
    </div>
  );
}
