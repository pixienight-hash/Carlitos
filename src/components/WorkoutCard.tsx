import type { Workout } from '@/types';
import { Bike, ChevronRight, Dumbbell, Moon } from 'lucide-react';

interface WorkoutCardProps {
  workout: Workout;
  onClick?: () => void;
  compact?: boolean;
  highlighted?: boolean;
  badge?: string;
  progressLabel?: string;
  actionLabel?: string;
}

function photoForWorkout(workout: Workout): string {
  const name = workout.nameEl.toUpperCase();
  if (workout.category === 'cycling') return '/images/cardio-bike.jpg';
  if (workout.type === 'rest' || name.includes('ΑΝΑΠΑΥΣΗ')) return '/images/rest-yoga.jpg';
  if (name.includes('ΠΛΑΤΗ')) return '/images/back-workout.jpg';
  if (name.includes('ΓΛΟΥΤ') || name.includes('ΟΠΙΣΘΙ') || name.includes('ΠΟΔΙΑ'))
    return '/images/glutes-legs.jpg';
  return '/images/hero-dumbbells.jpg';
}

export default function WorkoutCard({
  workout,
  onClick,
  compact = false,
  highlighted = false,
  badge,
  progressLabel,
  actionLabel,
}: WorkoutCardProps) {
  const categoryConfig = {
    cycling: { icon: Bike, text: 'text-primary-300' },
    strength: { icon: Dumbbell, text: 'text-primary-300' },
    recovery: { icon: Moon, text: 'text-primary-300' },
  };
  const config = categoryConfig[workout.category];
  const Icon = config.icon;
  const photo = photoForWorkout(workout);

  if (compact) {
    return (
      <button
        onClick={onClick}
        className={`w-full text-left card card-hover overflow-hidden group ${
          highlighted
            ? 'border-primary-300/60 ring-1 ring-primary-400/40 shadow-[0_0_24px_rgba(247,37,133,0.35)]'
            : ''
        }`}
      >
        <div className="flex items-stretch">
          <div className="relative w-24 shrink-0 sm:w-28 overflow-hidden">
            <img
              src={photo}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-fuchsia-900/30 to-base-800/70" />
          </div>
          <div className="flex flex-1 items-center gap-3 p-3.5 min-w-0">
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="label-sm">{workout.dayEl}</span>
                {badge && (
                  <span className="chip chip-active text-[10px] py-0.5 px-2.5 shrink-0">{badge}</span>
                )}
              </div>
              <h3 className="font-extrabold text-base leading-snug text-white mt-0.5">{workout.nameEl}</h3>
              <p className="text-xs font-semibold text-primary-100/80 mt-1">{[workout.duration, workout.intensityEl].filter(Boolean).join(' · ')}</p>
            </div>
            <ChevronRight
              size={18}
              className="text-primary-100/50 group-hover:text-primary-300 group-hover:translate-x-0.5 transition-all duration-200 shrink-0"
            />
          </div>
        </div>
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      className={`relative w-full text-left card card-hover overflow-hidden group min-h-[104px] ${
        highlighted
          ? 'border-primary-300/60 ring-1 ring-primary-400/40 shadow-[0_0_28px_rgba(247,37,133,0.4)]'
          : ''
      }`}
    >
      <img
        src={photo}
        alt=""
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#2b021f]/95 via-fuchsia-950/70 to-fuchsia-900/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#1b0416]/90 via-transparent to-transparent" />
      <div className="relative flex min-h-[104px] min-w-0 flex-col justify-end p-3 sm:p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="label-sm text-primary-200">{workout.dayEl}</span>
          {badge && (
            <span className="chip chip-active text-[10px] py-0.5 px-2.5 shrink-0">{badge}</span>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-xl font-extrabold leading-tight text-white drop-shadow">
              {workout.nameEl}
            </h3>
            <div className="mt-1 flex items-center gap-2 text-sm text-primary-100/90">
              <Icon size={16} className={config.text} strokeWidth={2.1} />
              {workout.duration && <span>{workout.duration}</span>}
              {workout.intensityEl && (
                <>
                  <span className="text-primary-300/60">•</span>
                  <span>{workout.intensityEl}</span>
                </>
              )}
            </div>
          </div>
          {(actionLabel || progressLabel) && (
            <div className="flex items-center gap-2 shrink-0">
              {actionLabel && (
                <span className="rounded-full bg-gradient-to-r from-primary-400 to-fuchsia-500 px-3 py-2 text-sm font-extrabold text-white shadow-[0_0_18px_rgba(247,37,133,0.55)]">
                  {actionLabel} ›
                </span>
              )}
              {progressLabel && (
                <span className="rounded-full border border-white/25 bg-black/40 px-3 py-2 text-sm font-bold text-white backdrop-blur">
                  {progressLabel}
                </span>
              )}
            </div>
          )}
          <ChevronRight
            size={24}
            className="shrink-0 text-primary-200 group-hover:translate-x-0.5 transition-transform duration-200"
          />
        </div>
      </div>
    </button>
  );
}
