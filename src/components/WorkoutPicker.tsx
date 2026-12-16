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
      className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl text-left transition-all duration-200 ${
        selected ? 'bg-primary-500/15 border border-primary-400/30' : 'bg-white/5 border border-white/5 hover:bg-white/10'
      }`}
      aria-pressed={selected}
    >
      <div className="flex items-center gap-3 min-w-0">
        {Icon && <Icon size={18} className="text-primary-300 shrink-0" />}
        <div className="min-w-0">
          {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
          <p className="text-sm font-semibold text-gray-100 truncate">{title}</p>
        </div>
      </div>
      {selected && <Check size={18} className="text-primary-300 shrink-0" />}
    </button>
  );
}

export default function WorkoutPicker({ selectedId, hasChoice, onPick, onCreateCustom, onReset, onClose }: WorkoutPickerProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 animate-fade-in" onClick={onClose}>
      <div
        className="w-full max-w-md max-h-[80vh] overflow-y-auto rounded-t-2xl bg-base-800 border-t border-white/10 p-5 pb-6 safe-bottom space-y-3"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Άλλαγή προπόνησης"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-gray-100">Άλλαγή προπόνησης</h2>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center"
            aria-label="Κλείσιμο"
          >
            <X size={18} className="text-gray-300" />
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
            className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl text-left transition-all duration-200 ${
              selectedId === CUSTOM_WORKOUT_ID ? 'bg-primary-500/15 border border-primary-400/30' : 'bg-white/5 border border-dashed border-white/15 hover:bg-white/10'
            }`}
          >
            <div className="flex items-center gap-3">
              <PencilLine size={18} className="text-primary-300" />
              <span className="text-sm font-semibold text-gray-100">Δική μου προπόνηση</span>
            </div>
            {selectedId === CUSTOM_WORKOUT_ID && <Check size={18} className="text-primary-300 shrink-0" />}
          </button>
        )}

        {hasChoice && (
          <button
            onClick={onReset}
            className="w-full flex items-center justify-center gap-2 p-3 rounded-xl text-xs text-gray-400 hover:text-gray-200 hover:bg-white/5 transition-all duration-200"
          >
            <RotateCcw size={14} /> Επαναφορά στο εβδομαδιαίο πρόγραμμα
          </button>
        )}
      </div>
    </div>
  );
}
