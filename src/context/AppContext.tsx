import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import type { DailyEntry } from '@/types';
import {
  getEntry,
  saveEntry,
  createDefaultEntry,
  ensureEntryForDate,
  getAllEntries,
} from '@/services/storage';
import { getTodayDateString, getMsUntilNextMidnightVienna } from '@/services/dates';

interface AppContextValue {
  todayDate: string;
  todayEntry: DailyEntry;
  allEntries: Record<string, DailyEntry>;
  updateTodayEntry: (updates: Partial<DailyEntry>) => void;
  getEntryForDate: (date: string) => DailyEntry;
  updateEntryForDate: (date: string, updates: Partial<DailyEntry>) => void;
  refreshEntries: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [todayDate, setTodayDate] = useState<string>(() => getTodayDateString());
  const todayDateRef = useRef<string>(todayDate);
  const [todayEntry, setTodayEntry] = useState<DailyEntry>(() => ensureEntryForDate(todayDateRef.current));
  const [allEntries, setAllEntries] = useState<Record<string, DailyEntry>>(() => getAllEntries());

  const refreshEntries = useCallback(() => {
    setAllEntries(getAllEntries());
  }, []);

  const syncCurrentDay = useCallback(() => {
    const current = getTodayDateString();
    if (current !== todayDateRef.current) {
      todayDateRef.current = current;
      const freshEntry = ensureEntryForDate(current);
      setTodayDate(current);
      setTodayEntry(freshEntry);
      setAllEntries(getAllEntries());
    }
  }, []);

  // Re-check date on midnight boundary, periodic interval, tab visibility, window focus, pageshow, and storage changes
  useEffect(() => {
    let midnightTimeout: number | null = null;

    const scheduleMidnightCheck = () => {
      midnightTimeout = window.setTimeout(() => {
        syncCurrentDay();
        scheduleMidnightCheck();
      }, getMsUntilNextMidnightVienna());
    };

    scheduleMidnightCheck();

    const intervalId = window.setInterval(syncCurrentDay, 30_000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncCurrentDay();
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (!event.key || event.key === 'carlito_entries') {
        const current = getTodayDateString();
        todayDateRef.current = current;
        setTodayDate(current);
        setTodayEntry(ensureEntryForDate(current));
        setAllEntries(getAllEntries());
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', syncCurrentDay);
    window.addEventListener('pageshow', syncCurrentDay);
    window.addEventListener('online', syncCurrentDay);
    window.addEventListener('storage', handleStorage);

    return () => {
      if (midnightTimeout !== null) {
        window.clearTimeout(midnightTimeout);
      }
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', syncCurrentDay);
      window.removeEventListener('pageshow', syncCurrentDay);
      window.removeEventListener('online', syncCurrentDay);
      window.removeEventListener('storage', handleStorage);
    };
  }, [todayDate, syncCurrentDay]);

  const updateTodayEntry = useCallback((updates: Partial<DailyEntry>) => {
    const current = getTodayDateString();
    if (current !== todayDateRef.current) {
      todayDateRef.current = current;
      setTodayDate(current);
    }

    const base = ensureEntryForDate(current);
    const updated: DailyEntry = { ...base, ...updates, date: current, timestamp: Date.now() };
    saveEntry(current, updated);
    setTodayEntry(updated);
    setAllEntries(getAllEntries());
  }, []);

  const getEntryForDate = useCallback((date: string): DailyEntry => {
    return getEntry(date) ?? createDefaultEntry(date);
  }, []);

  const updateEntryForDate = useCallback((date: string, updates: Partial<DailyEntry>) => {
    const existing = getEntry(date) ?? createDefaultEntry(date);
    const updated: DailyEntry = { ...existing, ...updates, date, timestamp: Date.now() };
    saveEntry(date, updated);
    if (date === todayDateRef.current) {
      setTodayEntry(updated);
    }
    setAllEntries(getAllEntries());
  }, []);

  // Keep allEntries in sync when todayEntry changes
  useEffect(() => {
    setAllEntries(getAllEntries());
  }, [todayEntry]);

  return (
    <AppContext.Provider value={{
      todayDate,
      todayEntry,
      allEntries,
      updateTodayEntry,
      getEntryForDate,
      updateEntryForDate,
      refreshEntries,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
