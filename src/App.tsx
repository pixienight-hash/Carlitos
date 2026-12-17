import { useEffect, useState } from 'react';
import { startAutoSync } from '@/services/sync';
import { AppProvider, useApp } from '@/context/AppContext';
import { RestTimerProvider } from '@/context/RestTimerContext';
import BottomNav from '@/components/BottomNav';
import RestTimerBar from '@/components/RestTimerBar';
import Today from '@/pages/Today';
import Progress from '@/pages/Progress';
import Plan from '@/pages/Plan';
import Calendar from '@/pages/Calendar';
import Profile from '@/pages/Profile';
import WorkoutDetail from '@/pages/WorkoutDetail';
import DailyJournal from '@/pages/DailyJournal';
import type { ScreenName } from '@/types';

type View =
  | { type: 'main' }
  | { type: 'workout'; workoutId: string; date: string; backDate?: string }
  | { type: 'journal'; date: string };

function App() {
  const { todayDate } = useApp();
  const [activeScreen, setActiveScreen] = useState<ScreenName>('today');
  const [view, setView] = useState<View>({ type: 'main' });

  const handleNavigate = (screen: ScreenName) => {
    setActiveScreen(screen);
    setView({ type: 'main' });
  };

  const handleOpenWorkout = (workoutId: string) => {
    setView({ type: 'workout', workoutId, date: todayDate });
  };

  const handleOpenJournal = (date: string) => {
    setView({ type: 'journal', date });
  };

  const handleBack = () => {
    setView({ type: 'main' });
  };

  // Full-screen overlays
  if (view.type === 'workout') {
    return (
      <div className="min-h-screen w-full max-w-full min-w-0 overflow-x-clip bg-base-900">
        <div className="mx-auto w-full min-w-0 max-w-2xl overflow-x-clip">
          <WorkoutDetail
            workoutId={view.workoutId}
            date={view.date}
            onBack={() => setView(view.backDate ? { type: 'journal', date: view.backDate } : { type: 'main' })}
            onSaved={() => {
              setActiveScreen('today');
              setView({ type: 'main' });
            }}
          />
        </div>
      </div>
    );
  }

  if (view.type === 'journal') {
    return (
      <div className="min-h-screen w-full max-w-full min-w-0 overflow-x-clip bg-base-900">
        <div className="mx-auto w-full min-w-0 max-w-2xl overflow-x-clip">
          <DailyJournal
            date={view.date}
            onBack={handleBack}
            onChangeDate={(next) => setView({ type: 'journal', date: next })}
            onOpenWorkout={(workoutId) => setView({ type: 'workout', workoutId, date: view.date, backDate: view.date })}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full max-w-full min-w-0 overflow-x-clip bg-base-900">
      <div key={activeScreen} className="mx-auto w-full min-w-0 max-w-2xl overflow-x-clip animate-fade-in">
        {activeScreen === 'today' && <Today onNavigate={handleNavigate} onOpenWorkout={handleOpenWorkout} />}
        {activeScreen === 'progress' && <Progress />}
        {activeScreen === 'plan' && <Plan onOpenWorkout={handleOpenWorkout} />}
        {activeScreen === 'calendar' && <Calendar onSelectDate={handleOpenJournal} />}
        {activeScreen === 'profile' && <Profile />}
      </div>
      <BottomNav active={activeScreen} onChange={handleNavigate} />
    </div>
  );
}

export default function AppWithProvider() {
  useEffect(() => startAutoSync(() => window.location.reload()), []);

  return (
    <AppProvider>
      <RestTimerProvider>
        <App />
        <RestTimerBar />
      </RestTimerProvider>
    </AppProvider>
  );
}
