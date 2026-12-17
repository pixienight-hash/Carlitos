import { workouts } from '@/data/workouts';
import { CARDIO_ONLY_ID, CUSTOM_WORKOUT_ID, REST_DAY_ID } from '@/services/daySchedule';
import { Bike, Check, Moon, PencilLine, RotateCcw, X } from 'lucide-react';

interface WorkoutPickerProps {
  selectedId: string | null;
  hasChoice: boolean;
  onPick: (workoutId: string) => void;
  onCreateCustom?: () => void;
  onReset: () => void;
  onClose: () => void;
}

interface OptionRowProps {
  selected: boolean;
  onClick: () => void;
  subtitle?: string;
  title: string;
  icon?: typeof Bike;
}

function OptionRow({ selected, onClick, subtitle, title, icon: Icon }: OptionRowProps) {
  return (
    <button
      onClick={onClick}
      className={`neon-toggle ${selected ? 'neon-toggle-on' : 'text-primary-50/90'}`}
      aria-pressed={selected}
    >
      <div className="flex items-center gap-3 min-w-0">
        {Icon && <Icon size={18} className="text-primary-300 shrink-0" />}
        <div className="min-w-0">
          {subtitle && <p className="text-xs font-semibold text-primary-200/70">{subtitle}</p>}
          <p className="truncate text-sm font-extrabold text-white">{title}</p>
        </div>
      </div>
      {selected && <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-300 to-primary-500 shadow-[0_0_14px_rgba(247,37,133,0.9)]"><Check size={15} className="text-white" strokeWidth={3.5} /></span>}
    </button>
  );
}

export default function WorkoutPicker({ selectedId, hasChoice, onPick, onCreateCustom, onReset, onClose }: WorkoutPickerProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B0416]/75 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div
        className="neon-sheet max-h-[80vh] space-y-3 p-3.5 pb-6 safe-bottom"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Άλλαγή προπόνησης"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-white">Άλλαγή προπόνησης</h2>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-primary-300/40 bg-primary-500/15 shadow-[0_0_12px_rgba(247,37,133,0.35)] active:scale-90"
            aria-label="Κλείσιμο"
          >
            <X size={18} className="text-primary-100" />
          </button>
        </div>

        <div className="space-y-2">
          {workouts.map((workout) => (
            <OptionRow
              key={workout.id}
              selected={workout.id === selectedId}
              onClick={() => onPick(workout.id)}
              subtitle={`${workout.dayEl}${workout.optional ? ' · προαιρετική' : ''}`}
              title={workout.nameEl}
            />
          ))}
          <OptionRow
            selected={selectedId === CARDIO_ONLY_ID}
            onClick={() => onPick(CARDIO_ONLY_ID)}
            subtitle="Χωρίς δύναμη"
            title="Μόνο cardio"
            icon={Bike}
          />
          <OptionRow
            selected={selectedId === REST_DAY_ID}
            onClick={() => onPick(REST_DAY_ID)}
            subtitle="Ημέρα ξεκούρασης"
            title="Ανάπαυση"
            icon={Moon}
          />
        </div>

        {onCreateCustom && (
          <button
            onClick={onCreateCustom}
            className={`neon-toggle ${selectedId === CUSTOM_WORKOUT_ID ? 'neon-toggle-on' : 'border-dashed text-primary-50/90'}`}
          >
            <div className="flex items-center gap-3">
              <PencilLine size={18} className="text-primary-300" />
              <span className="text-sm font-extrabold text-white">Δική μου προπόνηση</span>
            </div>
            {selectedId === CUSTOM_WORKOUT_ID && <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-300 to-primary-500 shadow-[0_0_14px_rgba(247,37,133,0.9)]"><Check size={15} className="text-white" strokeWidth={3.5} /></span>}
          </button>
        )}

        {hasChoice && (
          <button
            onClick={onReset}
            className="neon-inner flex w-full items-center justify-center gap-2 p-3 text-xs font-bold text-primary-100/80 transition-all active:scale-[0.98]"
          >
            <RotateCcw size={14} /> Επαναφορά στο εβδομαδιαίο πρόγραμμα
          </button>
        )}
      </div>
    </div>
  );
}
