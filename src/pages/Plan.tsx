import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { workouts, dayLabels, dayOfDate } from '@/data/workouts';
import { phases, getActivePhase } from '@/data/phases';
import { resolveDayWorkout, hasDayWorkoutOverride } from '@/services/daySchedule';
import WorkoutCard from '@/components/WorkoutCard';
import PhaseTimeline from '@/components/PhaseTimeline';
import NutritionPlanView from '@/components/NutritionPlanView';
import { Bike, Dumbbell, Moon } from 'lucide-react';

interface PlanProps {
  onOpenWorkout: (workoutId: string) => void;
}

type PlanTab = 'workout' | 'nutrition';

const tabs: { id: PlanTab; label: string }[] = [
  { id: 'workout', label: 'Προπόνηση' },
  { id: 'nutrition', label: 'Διατροφή' },
];

export default function Plan({ onOpenWorkout }: PlanProps) {
  const { todayDate } = useApp();
  const [tab, setTab] = useState<PlanTab>('workout');
  const activePhase = getActivePhase(todayDate);
  const todayDay = dayOfDate(todayDate);
  const todayWorkout = resolveDayWorkout(todayDate);
  const isOverridden = hasDayWorkoutOverride(todayDate);
  const todayInWeeklyList = todayWorkout ? workouts.some((w) => w.id === todayWorkout.id) : false;

  const categoryLegend = [
    { icon: Bike, color: 'text-info-400', bg: 'bg-info-500/10', label: 'Ποδήλατο' },
    { icon: Dumbbell, color: 'text-primary-400', bg: 'bg-primary-500/10', label: 'Δύναμη' },
    { icon: Moon, color: 'text-secondary-400', bg: 'bg-secondary-500/10', label: 'Ανάπαυση' },
  ];

  return (
    <div className="min-h-screen pb-nav">
      {/* Header */}
      <div className="safe-top px-5 pt-6 pb-4 space-y-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-wide text-gradient-rose">Πλάνο</h1>
          <p className="text-xs text-gray-300/80 mt-1">
            {tab === 'workout' ? 'Εβδομαδιαίο πρόγραμμα προπόνησης' : 'Γεύματα και στόχοι διατροφής'}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-base-700/80 border border-white/[0.07]">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-pressed={tab === t.id}
              className={`h-10 rounded-xl text-sm font-bold transition-all duration-200 ease-spring active:scale-[0.97] ${
                tab === t.id
                  ? 'bg-gradient-to-r from-primary-500/30 to-rose-500/20 text-primary-100 border border-primary-300/40 shadow-[0_4px_14px_rgba(244,114,160,0.2)]'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 space-y-6">
        {tab === 'workout' ? (
          <>
            {/* Legend */}
            <div className="flex items-center gap-3">
              {categoryLegend.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="flex items-center gap-1.5">
                    <div className={`w-7 h-7 rounded-lg ${item.bg} flex items-center justify-center`}>
                      <Icon size={14} className={item.color} />
                    </div>
                    <span className="text-xs text-gray-400">{item.label}</span>
                  </div>
                );
              })}
            </div>

            {/* Today's override card when not one of the standard weekly entries (e.g. cardio-only or rest override) */}
            {todayWorkout && !todayInWeeklyList && (
              <div className="space-y-2 animate-slide-up">
                <span className="label-sm text-primary-300">ΣΗΜΕΡΑ (ΕΠΙΛΕΓΜΕΝΗ)</span>
                <WorkoutCard
                  workout={todayWorkout}
                  onClick={() => onOpenWorkout(todayWorkout.id)}
                  highlighted
                  badge="ΣΗΜΕΡΑ"
                />
              </div>
            )}

            {/* Weekly plan */}
            <div className="space-y-2">
              {workouts.map((workout) => {
                const isTodayWorkout = todayWorkout?.id === workout.id;
                const isTodayRow = workout.day === todayDay;
                return (
                  <div key={workout.id} className="flex items-center gap-3 animate-slide-up">
                    <div className="shrink-0 w-12 text-center">
                      <span
                        className={`inline-block text-xs font-bold px-2 py-1 rounded-xl ${
                          isTodayRow
                            ? 'bg-primary-500/20 text-primary-200 border border-primary-400/35'
                            : 'text-gray-400'
                        }`}
                      >
                        {dayLabels[workout.day]}
                      </span>
                    </div>
                    <div className="flex-1">
                      <WorkoutCard
                        workout={workout}
                        onClick={() => onOpenWorkout(workout.id)}
                        compact
                        highlighted={isTodayWorkout}
                        badge={isTodayWorkout ? (isOverridden ? 'ΣΗΜΕΡΑ · ΕΠΙΛΟΓΗ' : 'ΣΗΜΕΡΑ') : undefined}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Phase timeline */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="label-sm">ΦΑΣΕΙΣ ΠΡΟΠΟΝΗΣΗΣ</span>
              </div>
              <PhaseTimeline phases={phases} activePhaseId={activePhase.id} />
            </div>
          </>
        ) : (
          <NutritionPlanView />
        )}
      </div>
    </div>
  );
}
