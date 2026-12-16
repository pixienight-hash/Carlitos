export function getNutritionTargetForToday(workoutType: string | undefined, phaseNutrition: { restKcal: number; restProtein: number; strengthKcal: number; strengthProtein: number; rideKcal: number; rideProtein: number }) {
  if (!workoutType || workoutType === 'rest') {
    return { kcal: phaseNutrition.restKcal, protein: phaseNutrition.restProtein, type: 'rest' };
  }
  if (workoutType.startsWith('strength')) {
    return { kcal: phaseNutrition.strengthKcal, protein: phaseNutrition.strengthProtein, type: 'strength' };
  }
  return { kcal: phaseNutrition.rideKcal, protein: phaseNutrition.rideProtein, type: 'ride' };
}
