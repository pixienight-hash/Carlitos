import type { Phase } from '@/types';
import { Check } from 'lucide-react';

interface PhaseTimelineProps {
  phases: Phase[];
  activePhaseId: number;
}

export default function PhaseTimeline({ phases, activePhaseId }: PhaseTimelineProps) {
  return (
    <div className="flex flex-col gap-2.5">
      {phases.map((phase, index) => {
        const isActive = phase.id === activePhaseId;
        const isPast = phase.id < activePhaseId;

        return (
          <div key={phase.id} className="flex items-stretch gap-3">
            {/* Timeline line + dot */}
            <div className="flex flex-col items-center pt-2">
              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all duration-300 ease-spring ${
                  isActive
                    ? 'bg-gradient-to-br from-primary-300 to-primary-500 border-primary-200 scale-110 ring-4 ring-primary-400/20 shadow-[0_0_14px_rgba(244,114,160,0.45)]'
                    : isPast
                    ? 'bg-secondary-500/25 border-secondary-400/60'
                    : 'bg-base-500 border-base-400'
                }`}
              >
                {isPast && <Check size={11} className="text-secondary-300" strokeWidth={3} />}
                {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </div>
              {index < phases.length - 1 && (
                <div
                  className={`w-0.5 flex-1 mt-1.5 rounded-full ${
                    isPast ? 'bg-gradient-to-b from-secondary-400/50 to-secondary-500/20' : 'bg-white/10'
                  }`}
                  style={{ minHeight: 24 }}
                />
              )}
            </div>

            {/* Content */}
            <div
              className={`flex-1 p-3.5 rounded-2xl transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-br from-primary-500/20 via-primary-500/10 to-transparent border border-primary-300/35 shadow-[0_6px_20px_rgba(244,114,160,0.12)]'
                  : 'bg-white/[0.03] border border-white/[0.06]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="label-sm text-primary-300">{phase.nameEl}</span>
                  <h4 className="font-bold text-sm text-gray-100 mt-0.5">{phase.locationEl}</h4>
                </div>
                {isActive && (
                  <span className="chip chip-active text-[10px] py-1">ΕΝΕΡΓΗ</span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="text-xs text-gray-400">{phase.weeks}</span>
                <span className="text-gray-600 text-xs">•</span>
                <span className="text-xs text-gray-400">{phase.dateRange}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
