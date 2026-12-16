import type { Workout } from '@/types';
import { Bike, ChevronRight, Dumbbell, Moon } from 'lucide-react';

interface WorkoutCardProps {
  workout: Workout;
  onClick?: () => void;
  compact?: boolean;
  highlighted?: boolean;
  badge?: string;
}

export default function WorkoutCard({
  workout,
  onClick,
  compact = false,
  highlighted = false,
  badge,
}: WorkoutCardProps) {
  const categoryConfig = {
    cycling: {
      icon: Bike,
      bg: 'bg-gradient-to-br from-sky-400/25 to-blue-600/15 border border-sky-400/25',
      text: 'text-sky-300',
    },
    strength: {
      icon: Dumbbell,
      bg: 'bg-gradient-to-br from-primary-400/25 to-rose-600/15 border border-primary-400/25',
      text: 'text-primary-300',
    },
    recovery: {
      icon: Moon,
      bg: 'bg-gradient-to-br from-secondary-400/25 to-emerald-600/15 border border-secondary-400/25',
      text: 'text-secondary-300',
    },
  };

  const config = categoryConfig[workout.category];
  const Icon = config.icon;

  return (
    <button
      onClick={onClick}
      className={`w-full text-left card card-hover p-4 group ${
        highlighted
          ? 'border-primary-300/45 ring-1 ring-primary-400/25 bg-gradient-to-br from-primary-500/15 via-base-700/90 to-base-800/90 shadow-[0_8px_24px_rgba(244,114,160,0.16)]'
          : ''
      }`}
    >
      <div className="flex items-center gap-3.5">
        <div
          className={`flex items-center justify-center w-12 h-12 rounded-2xl ${config.bg} shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-transform duration-200 ease-spring group-hover:scale-105 group-hover:-rotate-6`}
        >
          <Icon size={22} className={config.text} strokeWidth={2.1} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="label-sm">{workout.dayEl}</span>
            {badge && (
              <span className="chip chip-active text-[10px] py-0.5 px-2.5 shrink-0">{badge}</span>
            )}
          </div>
          <h3 className="font-bold text-sm text-gray-100 mt-0.5">{workout.nameEl}</h3>
          {!compact && (
            <div className="flex items-center gap-2 mt-1">
              {workout.duration && <span className="text-xs text-gray-400">{workout.duration}</span>}
              {workout.intensityEl && (
                <>
                  <span className="text-primary-300/40 text-xs">•</span>
                  <span className="text-xs text-gray-400">{workout.intensityEl}</span>
                </>
              )}
            </div>
          )}
        </div>
        <ChevronRight
          size={18}
          className="text-gray-500 group-hover:text-primary-300 group-hover:translate-x-0.5 transition-all duration-200 shrink-0"
        />
      </div>
    </button>
  );
}
