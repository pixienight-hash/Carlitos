import { formatAmount } from '@/services/mealPlan';

interface MacroBarProps {
  label: string;
  unit: string;
  value: number;
  target: number;
  planned?: number;
  colorClass: string;
}

function percentOf(value: number, target: number): number {
  if (!(target > 0)) return 0;
  return Math.min(100, Math.max(0, (value / target) * 100));
}

export default function MacroBar({ label, unit, value, target, planned, colorClass }: MacroBarProps) {
  const reached = target > 0 && value >= target;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <span className="text-xs font-medium text-primary-100/85">{label}</span>
        <span className="text-xs tabular-nums text-primary-100/85">
          <span className={`font-extrabold ${reached ? 'text-primary-200' : 'text-white'}`}>
            {formatAmount(value)}
          </span>{' '}
          / {formatAmount(target)} {unit}
          {reached && <span className="ml-1 text-primary-200">✓</span>}
        </span>
      </div>
      <div className="neon-bar-track relative">
        {planned !== undefined && (
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-primary-400/25 transition-all duration-500"
            style={{ width: `${percentOf(planned, target)}%` }}
          />
        )}
        <div
          className={`absolute inset-y-0 left-0 rounded-full transition-all duration-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] ${colorClass}`}
          style={{ width: `${percentOf(value, target)}%` }}
        />
      </div>
      {planned !== undefined && (
        <p className="text-[10px] text-primary-100/85">Σχεδιασμένο: {formatAmount(planned)} {unit}</p>
      )}
    </div>
  );
}
