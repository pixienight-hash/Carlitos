import { getActivePhase, phases } from '@/data/phases';

export default function PhaseNutritionCards() {
  const activePhase = getActivePhase();

  return (
    <div>
      <span className="label-sm mb-3 block">ΠΛΑΝΟ ΔΙΑΤΡΟΦΗΣ</span>
      <div className="space-y-3">
        {phases.map((phase) => {
          const isActive = phase.id === activePhase.id;
          if (!phase.nutrition) return null;
          return (
            <div key={phase.id} className={`card p-4 ${isActive ? 'border-primary-400/20' : ''}`}>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="label-sm text-primary-400">{phase.nameEl}</span>
                  <h4 className="font-semibold text-sm text-gray-100 mt-0.5">{phase.locationEl}</h4>
                </div>
                {isActive && <span className="chip chip-active text-[10px] py-1">ΕΝΕΡΓΗ</span>}
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3">
                <div className="p-2 rounded-lg bg-base-600/50 text-center">
                  <p className="text-[10px] text-gray-500">Ανάπαυση</p>
                  <p className="text-sm font-bold text-gray-200 mt-0.5">{phase.nutrition.restKcal}</p>
                  <p className="text-[10px] text-gray-500">{phase.nutrition.restProtein}g P</p>
                </div>
                <div className="p-2 rounded-lg bg-base-600/50 text-center">
                  <p className="text-[10px] text-gray-500">Δύναμη</p>
                  <p className="text-sm font-bold text-gray-200 mt-0.5">{phase.nutrition.strengthKcal}</p>
                  <p className="text-[10px] text-gray-500">{phase.nutrition.strengthProtein}g P</p>
                </div>
                <div className="p-2 rounded-lg bg-base-600/50 text-center">
                  <p className="text-[10px] text-gray-500">Ποδήλατο</p>
                  <p className="text-sm font-bold text-gray-200 mt-0.5">{phase.nutrition.rideKcal}</p>
                  <p className="text-[10px] text-gray-500">{phase.nutrition.rideProtein}g P</p>
                </div>
              </div>
              {phase.nutrition.notesEl && (
                <div className="mt-2 space-y-1">
                  {phase.nutrition.notesEl.map((note, i) => (
                    <p key={i} className="text-xs text-gray-500 flex items-start gap-1.5">
                      <span className="text-gray-600">•</span>
                      {note}
                    </p>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
