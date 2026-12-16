import type { Phase } from '@/types';

export function getNutritionPlanForPhase(phase: Phase) {
  return phase.nutrition ?? null;
}

export function getNutritionTargetLabel(type: string): string {
  switch (type) {
    case 'rest': return 'Ημέρα Ανάπαυσης';
    case 'strength': return 'Ημέρα Δύναμης';
    case 'ride': return 'Ημέρα Ποδηλάτου';
    default: return '';
  }
}
