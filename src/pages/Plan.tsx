import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { workouts, dayLabels, dayOfDate } from '@/data/workouts';
import { resolveDayWorkout, hasDayWorkoutOverride } from '@/services/daySchedule';
import WorkoutCard from '@/components/WorkoutCard';
import NutritionPlanView from '@/components/NutritionPlanView';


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
  const [tab, setTab] = useState<PlanTab>(() => sessionStorage.getItem('carlito_plan_tab') === 'nutrition' ? 'nutrition' : 'workout');
  const todayDay = dayOfDate(todayDate);
  const todayWorkout = resolveDayWorkout(todayDate);
  const isOverridden = hasDayWorkoutOverride(todayDate);


  return (
    <div className="min-h-screen pb-nav w-full max-w-full min-w-0 overflow-x-clip">
      {/* Header */}
      <div className="safe-top px-5 pt-7 pb-5 space-y-3">
        <div>
          <h1 className="screen-title">Πλάνο</h1>
          <p className="text-xs text-primary-100/85 mt-1">
            {tab === 'workout' ? 'Εβδομαδιαίο πρόγραμμα προπόνησης' : 'Γεύματα και στόχοι διατροφής'}
          </p>
        </div>
        <div className="neon-inner grid grid-cols-2 gap-1.5 p-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-pressed={tab === t.id}
              className={`h-11 rounded-2xl text-sm font-extrabold transition-all duration-200 active:scale-[0.97] ${
                tab === t.id
                  ? 'neon-pill-on'
                  : 'text-primary-100/70'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="screen-shell space-y-5 min-w-0">
        {tab === 'workout' ? (
          <>
            {todayWorkout && (
              <div className="space-y-2 animate-slide-up">
                <span className="neon-section-label">ΣΗΜΕΡΑ</span>
                <WorkoutCard workout={todayWorkout} onClick={() => onOpenWorkout(todayWorkout.id)} highlighted badge="ΣΗΜΕΡΑ" actionLabel="Έναρξη" />
              </div>
            )}

            {/* Weekly plan */}
            <div className="space-y-2">
              {workouts.map((workout) => {
                const isTodayWorkout = todayWorkout?.id === workout.id;
                const isTodayRow = workout.day === todayDay;
                return (
                  <div key={workout.id} className="flex items-center gap-2.5 animate-slide-up min-w-0">
                    <div className="shrink-0 w-11 text-center">
                      <span
                        className={`inline-block text-xs font-bold px-2 py-1 rounded-2xl ${
                          isTodayRow
                            ? 'bg-primary-500/20 text-primary-200 border border-primary-400/35'
                            : 'text-primary-100/85'
                        }`}
                      >
                        {dayLabels[workout.day]}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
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

          </>
        ) : (
          <NutritionPlanView />
        )}
      </div>
    </div>
  );
}
