import { useRestTimer } from '@/context/RestTimerContext';
import { Pause, Play, SkipForward } from 'lucide-react';

function formatClock(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  return `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, '0')}`;
}

export default function RestTimerBar() {
  const { timer, leftMs, adjust, togglePause, stop } = useRestTimer();
  if (!timer) return null;
  const paused = timer.endAt === null;

  return (
    <div
      className="fixed inset-x-0 z-50 px-4 pointer-events-none"
      style={{ bottom: 'calc(4.75rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="mx-auto w-full min-w-0 max-w-full sm:max-w-md pointer-events-auto card border-primary-400/30 p-3 flex items-center gap-2 animate-slide-up shadow-xl shadow-black/40">
        <div className="flex-1 min-w-0">
          <p className="label-sm">ΔΙΑΛΕΙΜΜΑ · {timer.label}</p>
          <p className="text-xl font-bold tabular-nums text-white">{formatClock(leftMs)}</p>
        </div>
        <button
          onClick={() => adjust(-15)}
          className="h-10 px-2.5 rounded-2xl bg-primary-500/10 hover:bg-primary-500/15 text-xs font-semibold text-primary-100/85 tap-target transition-all duration-200 active:scale-95"
        >
          −15″
        </button>
        <button
          onClick={() => adjust(15)}
          className="h-10 px-2.5 rounded-2xl bg-primary-500/10 hover:bg-primary-500/15 text-xs font-semibold text-primary-100/85 tap-target transition-all duration-200 active:scale-95"
        >
          +15″
        </button>
        <button
          onClick={togglePause}
          aria-label={paused ? 'Συνέχεια' : 'Παύση'}
          className="w-10 h-10 rounded-2xl bg-primary-500/15 hover:bg-primary-500/25 flex items-center justify-center tap-target transition-all duration-200 active:scale-95"
        >
          {paused ? <Play size={18} className="text-primary-300" /> : <Pause size={18} className="text-primary-300" />}
        </button>
        <button
          onClick={stop}
          aria-label="Παράλειψη"
          className="w-10 h-10 rounded-2xl bg-primary-500/10 hover:bg-primary-500/15 flex items-center justify-center tap-target transition-all duration-200 active:scale-95"
        >
          <SkipForward size={18} className="text-primary-100/85" />
        </button>
      </div>
    </div>
  );
}
