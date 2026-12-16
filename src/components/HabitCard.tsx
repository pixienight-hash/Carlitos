import { useState, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';

interface HabitCardProps {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  badge?: string;
  badgeColor?: 'green' | 'amber' | 'red' | 'primary' | 'gray';
  completed?: boolean;
  children?: ReactNode;
  defaultOpen?: boolean;
  accentColor?: string;
}

export default function HabitCard({
  icon,
  title,
  subtitle,
  badge,
  badgeColor = 'gray',
  completed,
  children,
  defaultOpen = false,
  accentColor = '#F472A0',
}: HabitCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  const badgeClasses: Record<string, string> = {
    green: 'bg-secondary-500/20 text-secondary-200 border border-secondary-400/30',
    amber: 'bg-warning-500/20 text-warning-300 border border-warning-400/30',
    red: 'bg-danger-500/20 text-danger-300 border border-danger-400/30',
    primary: 'bg-primary-500/20 text-primary-200 border border-primary-400/30',
    gray: 'bg-white/[0.06] text-gray-300 border border-white/10',
  };

  return (
    <div
      className={`card card-hover overflow-hidden transition-all duration-200 ${
        completed
          ? 'border-secondary-400/30 bg-gradient-to-br from-secondary-500/[0.07] via-base-700/85 to-base-800/90'
          : ''
      }`}
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3.5 p-4 text-left tap-target group"
        aria-expanded={open}
      >
        <div
          className="flex items-center justify-center w-11 h-11 rounded-2xl shrink-0 border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-transform duration-200 ease-spring group-hover:scale-105 group-hover:-rotate-6"
          style={{
            background: `radial-gradient(circle at 30% 25%, ${accentColor}35, ${accentColor}14)`,
          }}
        >
          <span className="text-xl leading-none">{icon}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-sm text-gray-100 truncate">{title}</h3>
            {completed && (
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-secondary-500/25 border border-secondary-400/50 text-secondary-300 shrink-0 animate-pop">
                <Check size={10} strokeWidth={3} />
              </span>
            )}
          </div>
          {subtitle && (
            <p className={`text-xs truncate mt-0.5 ${completed ? 'text-secondary-300/85 font-medium' : 'text-gray-400'}`}>
              {subtitle}
            </p>
          )}
        </div>
        {badge && (
          <span className={`chip ${badgeClasses[badgeColor]} shrink-0 py-1 px-2.5`}>
            {badge}
          </span>
        )}
        <ChevronDown
          size={18}
          className={`text-gray-400 shrink-0 transition-transform duration-200 ease-spring ${open ? 'rotate-180 text-primary-300' : ''}`}
        />
      </button>
      {open && children && (
        <div className="px-4 pb-4 pt-1 animate-fade-in">
          {children}
        </div>
      )}
    </div>
  );
}
