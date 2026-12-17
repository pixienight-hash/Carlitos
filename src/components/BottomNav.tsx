import type { ScreenName } from '@/types';
import { BarChart3, Calendar, ClipboardCheck, Home, User } from 'lucide-react';

interface BottomNavProps {
  active: ScreenName;
  onChange: (screen: ScreenName) => void;
}

const navItems: { screen: ScreenName; label: string; icon: typeof Calendar }[] = [
  { screen: 'today', label: 'Σήμερα', icon: Home },
  { screen: 'progress', label: 'Πρόοδος', icon: BarChart3 },
  { screen: 'plan', label: 'Πλάνο', icon: ClipboardCheck },
  { screen: 'calendar', label: 'Ημερολόγιο', icon: Calendar },
  { screen: 'profile', label: 'Προφίλ', icon: User },
];

export default function BottomNav({ active, onChange }: BottomNavProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 px-3 pb-2.5 safe-bottom pointer-events-none">
      <nav
        aria-label="Κύρια πλοήγηση"
        className="pointer-events-auto max-w-xl mx-auto glass rounded-[1.35rem] border border-primary-400/25 shadow-[inset_0_1px_0_rgba(255,190,225,0.16),0_0_12px_rgba(247,37,133,0.18),0_10px_24px_rgba(0,0,0,0.45)]"
      >
        <div className="flex min-w-0 items-stretch justify-around px-1 py-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.screen;
            return (
              <button
                key={item.screen}
                onClick={() => onChange(item.screen)}
                className="flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 py-1 transition-all duration-200 ease-spring active:scale-90 group"
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
              >
                <div
                  className={`relative max-w-full px-2.5 py-1.5 rounded-2xl transition-all duration-200 ease-spring ${
                    isActive
                      ? 'bg-gradient-to-br from-primary-400/55 via-primary-500/45 to-primary-700/45 border border-primary-300/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_18px_rgba(247,37,133,0.55)] -translate-y-0.5'
                      : 'border border-transparent group-hover:bg-primary-500/15'
                  }`}
                >
                  <Icon
                    size={22}
                    className={`transition-transform duration-200 ease-spring ${
                      isActive
                        ? 'text-primary-100 scale-110'
                        : 'text-primary-100/60 group-hover:text-primary-50 group-hover:scale-105'
                    }`}
                    strokeWidth={isActive ? 2.4 : 1.9}
                  />
                </div>
                <span
                  className={`max-w-full truncate text-[10px] tracking-tight transition-colors duration-200 ${
                    isActive ? 'font-bold text-primary-200' : 'font-medium text-primary-100/60 group-hover:text-primary-50'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
