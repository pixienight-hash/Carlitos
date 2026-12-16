import { Bike, Sparkles } from 'lucide-react';
import { getCardioWeekSummary } from '@/services/cardioLogs';

interface CardioWeekCardProps {
  date: string;
}

function getCardioSuggestion(commuteDays: number): { text: string; tone: 'green' | 'amber' | 'primary' } {
  if (commuteDays >= 4) {
    return { text: 'Πρόταση: Δεν χρειάζεται επιπλέον cardio', tone: 'green' };
  }
  if (commuteDays >= 2) {
    return { text: 'Πρόταση: Πρόσθεσε 1 συνεδρία 25–30′', tone: 'primary' };
  }
  return { text: 'Πρόταση: Πρόσθεσε 2 συνεδρίες 25–30′', tone: 'amber' };
}

export default function CardioWeekCard({ date }: CardioWeekCardProps) {
  const { commuteDays, sessionCount } = getCardioWeekSummary(date, 7);
  const suggestion = getCardioSuggestion(commuteDays);

  const toneClasses = {
    green: 'bg-secondary-500/10 border-secondary-500/20 text-secondary-300',
    primary: 'bg-primary-500/10 border-primary-400/20 text-primary-200',
    amber: 'bg-warning-500/10 border-warning-500/20 text-warning-400',
  };

  return (
    <div className="card p-4 space-y-3 animate-slide-up">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-sky-500/15 border border-sky-400/25 flex items-center justify-center">
            <Bike size={14} className="text-sky-300" />
          </div>
          <span className="label-sm">CARDIO ΕΒΔΟΜΑΔΑΣ</span>
        </div>
        <span className="text-[10px] text-gray-400">Τελευταίες 7 ημέρες</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/[0.07] text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <p className="text-2xl font-extrabold tabular-nums text-sky-300">{commuteDays}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">Ημέρες μετακίνησης</p>
        </div>
        <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/[0.07] text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <p className="text-2xl font-extrabold tabular-nums text-primary-300">{sessionCount}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">Συνεδρίες cardio</p>
        </div>
      </div>

      <div className={`flex items-center gap-2 p-3 rounded-2xl border text-xs font-semibold ${toneClasses[suggestion.tone]}`}>
        <Sparkles size={14} className="shrink-0" />
        <span>{suggestion.text}</span>
      </div>
    </div>
  );
}
