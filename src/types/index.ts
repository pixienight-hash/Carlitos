export type MoodLevel = 'exhausted' | 'stressed' | 'neutral' | 'good' | 'happy' | 'fire';

export type NutritionMedal = 'gold' | 'silver' | 'bronze' | 'none';

export type ExerciseMedal = 'gold' | 'silver' | 'bronze' | 'none';

export type KneeStatus = 'good' | 'discomfort' | 'pain' | null;

export type BowelStatus = 'yes' | 'no' | null;

export type HeadacheStatus = 'none' | 'mild' | 'strong' | null;

export type WorkoutType = 'interval' | 'strength-a' | 'strength-b' | 'strength-c' | 'strength-d' | 'strength-e' | 'rest' | 'cardio' | 'custom';

export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

export interface Exercise {
  id: string;
  name: string;
  nameEl: string;
  sets: string;
  reps: string;
  weight?: string;
  rest?: string;
  notes?: string;
  notesEl?: string;
  illustrationType?: ExerciseIllustrationType;
  progressiveOverload?: string;
  progressiveOverloadEl?: string;
}

export type ExerciseIllustrationType =
  | 'terminal-knee-extension'
  | 'goblet-squat'
  | 'bulgarian-split-squat'
  | 'spanish-squat'
  | 'step-down'
  | 'wall-sit'
  | 'pull-ups'
  | 'dips'
  | 'l-sit'
  | 'wall-handstand'
  | 'push-ups'
  | 'hollow-body-hold'
  | 'clamshells'
  | 'romanian-deadlift'
  | 'hip-thrust'
  | 'lateral-band-walks'
  | 'single-leg-calf-raise'
  | 'side-plank-leg-abduction'
  | 'cycling'
  | 'leg-press'
  | 'hip-abduction'
  | 'cable-kickback'
  | 'hanging-knee-raise'
  | 'seated-row'
  | 'overhead-press'
  | 'lateral-raise'
  | 'lat-pulldown'
  | 'face-pull'
  | 'dead-bug'
  | 'deadlift'
  | 'leg-curl'
  | 'back-extension'
  | 'isometric-leg-press'
  | 'pallof-press'
  | 'rear-delt'
  | 'cable-crunch';

export interface Workout {
  id: string;
  day: DayOfWeek;
  dayEl: string;
  type: WorkoutType;
  name: string;
  nameEl: string;
  category: 'cycling' | 'strength' | 'recovery';
  focusEl?: boolean;
  optional?: boolean;
  duration?: string;
  intensity?: string;
  intensityEl?: string;
  exercises?: Exercise[];
  notes?: string;
  notesEl?: string;
}

export interface Phase {
  id: number;
  name: string;
  nameEl: string;
  location: string;
  locationEl: string;
  weeks: string;
  dateRange: string;
  startDate: string;
  endDate: string;
  nutrition?: NutritionPhaseTarget;
}

export interface NutritionPhaseTarget {
  restKcal: number;
  restProtein: number;
  strengthKcal: number;
  strengthProtein: number;
  rideKcal: number;
  rideProtein: number;
  notes?: string[];
  notesEl?: string[];
}

export interface DailyEntry {
  date: string; // YYYY-MM-DD
  mood: MoodLevel | null;
  moodNote: string;
  nutrition: NutritionMedal | null;
  exercise: ExerciseMedal | null;
  protein: boolean;
  magnesium: boolean;
  creatine: boolean;
  water: number; // in liters
  waterGoal: number;
  germanNews: boolean;
  germanApp: boolean;
  germanReading: boolean;
  skincareFace: boolean;
  skincareBody: boolean;
  teeth: boolean;
  knee: KneeStatus;
  cycleDay: number | null;
  bowel: BowelStatus;
  headache: HeadacheStatus;
  weight?: number | null;
  notes: string;
  timestamp: number;
}

export interface Achievement {
  id: string;
  name: string;
  nameEl: string;
  description: string;
  descriptionEl: string;
  icon: string;
  unlocked: boolean;
  progress?: number;
  target?: number;
}

export type ScreenName = 'today' | 'progress' | 'plan' | 'calendar' | 'profile';

export interface Goal {
  id: string;
  name: string;
  nameEl: string;
  current?: string;
  target?: string;
  progress?: number; // 0-100
  category: 'weight' | 'fitness' | 'skill' | 'habit' | 'language';
}

export type MealTemplateId = 'training' | 'rest';

export interface FoodItem {
  id: string;
  name: string;
  kcalPer100: number;
  proteinPer100: number;
}

export interface MealItem {
  foodId: string;
  grams: number;
}

export interface Meal {
  id: string;
  title: string;
  items: MealItem[];
  // Free text Maria wrote for this exact meal slot ("γράφω τι έφαγα").
  // Optional for backward compatibility with older saved meal logs.
  freeText?: string;
}

export interface MealTemplate {
  id: MealTemplateId;
  name: string;
  meals: Meal[];
}

export interface NutritionPlan {
  foods: FoodItem[];
  templates: Record<MealTemplateId, MealTemplate>;
}

export interface SyncedTotals {
  kcal: number;
  protein: number;
}

export interface DayMealLog {
  template?: MealTemplateId;
  meals?: Meal[];
  eaten: Record<string, boolean>;
  synced?: SyncedTotals;
  freeText?: string;
}

export type CardioSessionType = 'static-bike' | 'elliptical' | 'walk' | 'intervals';

export interface CardioSession {
  type: CardioSessionType;
  minutes: number;
  note: string;
}

export interface CardioDay {
  commute: boolean;
  commuteMin?: number;
  sessions: CardioSession[];
  steps?: number;
}

export interface BodyMeasurement {
  waist?: number;
  glutes?: number;
  thigh?: number;
}

export interface BodyScan {
  weight?: number;
  fatPct?: number;
  fatKg?: number;
  muscleKg?: number;
  legR?: number;
  legL?: number;
  waist?: number;
  glutes?: number;
  thigh?: number;
}

export interface GoalsConfig {
  startDate: string;
}

export type GoalStatus = 'on-track' | 'behind' | 'no-data';

export interface ComputedGoal {
  id: string;
  title: string;
  category: 'weight' | 'measurement' | 'exercise' | 'knee' | 'note';
  startLabel: string;
  currentLabel: string;
  target1mLabel: string;
  target3mLabel: string;
  target6mLabel?: string;
  progress: number;
  status: GoalStatus;
  statusLabel: string;
  note?: string;
}
