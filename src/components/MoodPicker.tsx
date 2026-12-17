import type { MoodLevel } from '@/types';
import { moodOptions } from '@/data/constants';

interface MoodPickerProps {
  value: MoodLevel | null;
  onChange: (mood: MoodLevel) => void;
}

// Neon outline faces like Maria's mockup: thin stroke face, selected one
// glowing pink. Direct tap, no old emoji-tile look.
function NeonFace({ level, selected }: { level: MoodLevel; selected: boolean }) {
  const stroke = selected ? '#FF6FB5' : 'rgba(255,214,236,0.55)';
  const mouth: Record<MoodLevel, string> = {
    exhausted: 'M15 29 Q20 25 25 29',
    stressed: 'M15 29 Q20 26 25 29',
    neutral: 'M15 28 L25 28',
    good: 'M15 26 Q20 31 25 26',
    happy: 'M14 25 Q20 32 26 25',
    fire: 'M14 24 Q20 33 26 24',
  };
  return (
    <svg width="34" height="34" className="mx-auto h-auto max-w-full" viewBox="0 0 40 40" fill="none" aria-hidden="true"
      style={selected ? { filter: 'drop-shadow(0 0 7px rgba(247,37,133,0.95))' } : undefined}>
      <circle cx="20" cy="20" r="16" stroke={stroke} strokeWidth={selected ? 2.4 : 1.7} />
      {level === 'happy' || level === 'fire' ? (
        <>
          <path d="M11 17 Q13.5 14.5 16 17" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M24 17 Q26.5 14.5 29 17" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="13.5" cy="16.5" r="1.6" fill={stroke} />
          <circle cx="26.5" cy="16.5" r="1.6" fill={stroke} />
        </>
      )}
      <path d={mouth[level]} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export default function MoodPicker({ value, onChange }: MoodPickerProps) {
  const selectedOption = moodOptions.find((m) => m.level === value);
  return (
    <div>
      <div className="flex min-w-0 items-center justify-between gap-1">
        {moodOptions.map((option) => {
          const isSelected = value === option.level;
          return (
            <button
              key={option.level}
              type="button"
              onClick={() => onChange(option.level)}
              aria-label={option.labelEl}
              aria-pressed={isSelected}
              className={`flex min-h-[44px] min-w-0 flex-1 items-center justify-center rounded-full p-0.5 transition-all duration-200 ease-spring active:scale-90 ${
                isSelected ? 'scale-110 bg-primary-500/15 shadow-[0_0_16px_rgba(247,37,133,0.55)]' : 'opacity-80 hover:opacity-100'
              }`}
            >
              <NeonFace level={option.level} selected={isSelected} />
            </button>
          );
        })}
      </div>
      {selectedOption && (
        <p className="mt-1.5 text-center text-[11px] font-bold text-primary-200">{selectedOption.labelEl}</p>
      )}
    </div>
  );
}
