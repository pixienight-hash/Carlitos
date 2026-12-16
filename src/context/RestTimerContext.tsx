import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

interface RestTimerState {
  label: string;
  endAt: number | null;
  pausedLeftMs: number;
}

interface RestTimerContextValue {
  timer: RestTimerState | null;
  leftMs: number;
  start: (label: string, seconds: number) => void;
  adjust: (deltaSec: number) => void;
  togglePause: () => void;
  stop: () => void;
}

const RestTimerContext = createContext<RestTimerContextValue | null>(null);

function playBeep(ctx: AudioContext | null): void {
  if (!ctx) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.frequency.value = 880;
  gain.gain.value = 0.25;
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + 0.4);
}

function vibrate(): void {
  if ('vibrate' in navigator) navigator.vibrate([200, 100, 200]);
}

export function RestTimerProvider({ children }: { children: ReactNode }) {
  const [timer, setTimer] = useState<RestTimerState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const audioRef = useRef<AudioContext | null>(null);
  const endAt = timer?.endAt ?? null;

  useEffect(() => {
    if (endAt === null) return;
    const tick = () => {
      const current = Date.now();
      if (current >= endAt) {
        playBeep(audioRef.current);
        vibrate();
        setTimer(null);
        return;
      }
      setNow(current);
    };
    tick();
    const id = window.setInterval(tick, 250);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [endAt]);

  const start = useCallback((label: string, seconds: number) => {
    if (!audioRef.current) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        audioRef.current = AudioCtx ? new AudioCtx() : null;
      } catch {
        audioRef.current = null;
      }
    }
    audioRef.current?.resume().catch(() => undefined);
    const current = Date.now();
    setNow(current);
    setTimer({ label, endAt: current + seconds * 1000, pausedLeftMs: 0 });
  }, []);

  const adjust = useCallback((deltaSec: number) => {
    setTimer((t) => {
      if (!t) return t;
      const delta = deltaSec * 1000;
      if (t.endAt === null) return { ...t, pausedLeftMs: Math.max(0, t.pausedLeftMs + delta) };
      return { ...t, endAt: Math.max(t.endAt + delta, Date.now()) };
    });
  }, []);

  const togglePause = useCallback(() => {
    setTimer((t) => {
      if (!t) return t;
      if (t.endAt === null) return { ...t, endAt: Date.now() + t.pausedLeftMs, pausedLeftMs: 0 };
      return { ...t, endAt: null, pausedLeftMs: Math.max(0, t.endAt - Date.now()) };
    });
  }, []);

  const stop = useCallback(() => setTimer(null), []);

  const leftMs = timer === null
    ? 0
    : timer.endAt !== null
      ? Math.max(0, timer.endAt - now)
      : timer.pausedLeftMs;

  const value = useMemo(
    () => ({ timer, leftMs, start, adjust, togglePause, stop }),
    [timer, leftMs, start, adjust, togglePause, stop],
  );

  return <RestTimerContext.Provider value={value}>{children}</RestTimerContext.Provider>;
}

export function useRestTimer(): RestTimerContextValue {
  const ctx = useContext(RestTimerContext);
  if (!ctx) throw new Error('useRestTimer must be used inside RestTimerProvider');
  return ctx;
}
