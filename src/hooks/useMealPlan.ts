import { useCallback, useMemo, useState } from 'react';
import { getDayMealState, loadPlan } from '@/services/mealPlan';

export function useMealPlan(date: string) {
  const [revision, setRevision] = useState(0);
  const plan = useMemo(() => {
    void revision;
    return loadPlan();
  }, [revision]);
  const refresh = useCallback(() => setRevision((r) => r + 1), []);
  return {
    plan,
    dayState: getDayMealState(date, plan),
    refresh,
  };
}
