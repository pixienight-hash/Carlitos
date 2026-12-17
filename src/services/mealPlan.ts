import type { DayMealLog, FoodItem, Meal, MealItem, MealTemplateId, NutritionPlan, SyncedTotals } from '@/types';
import {
  DEFAULT_FOODS,
  buildDefaultTemplates,
  getDefaultFoodGrams,
  isUntouchedLegacyTemplate,
  type MealSlotKind,
} from '@/data/nutritionDefaults';
import { getActivePhase } from '@/data/phases';
import { resolveDayWorkout } from '@/services/daySchedule';
import { getNutritionTargetForToday } from '@/services/workoutPlan';

const PLAN_KEY = 'carlito_nutrition_plan';
const LOG_KEY = 'carlito_meal_log';
const FOOD_USAGE_KEY = 'carlito_food_usage';

export const TEMPLATE_IDS: MealTemplateId[] = ['training', 'rest'];
export {
  RICE_FLOUR_ID,
  LUNCH_QUICK_OPTIONS,
  DINNER_PRESETS,
  MEAL_COMBO_PRESETS,
  SLOT_FALLBACK_FOODS,
  getDefaultFoodGrams,
  type MealSlotKind,
  type MealComboPreset,
} from '@/data/nutritionDefaults';

export interface Macros {
  kcal: number;
  protein: number;
}

const FALLBACK_TARGETS: Record<MealTemplateId, Macros> = {
  training: { kcal: 1750, protein: 145 },
  rest: { kcal: 1400, protein: 140 },
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable or full
  }
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function parseAmount(text: string): number {
  return parseFloat(text.trim().replace(',', '.'));
}

export function sanitizeGrams(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function formatAmount(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return value.toLocaleString('el-GR', { maximumFractionDigits: 1 });
}

export function foodName(foods: FoodItem[], foodId: string): string {
  return foods.find((f) => f.id === foodId)?.name ?? 'Άγνωστο τρόφιμο';
}

export function loadPlan(): NutritionPlan {
  const stored = readJson<Partial<NutritionPlan>>(PLAN_KEY, {});
  const defaults = buildDefaultTemplates();

  // Merge any newly added default foods into existing saved plans without overwriting user foods
  let foods: FoodItem[];
  if (Array.isArray(stored.foods) && stored.foods.length > 0) {
    const existingIds = new Set(stored.foods.map((f) => f.id));
    const missingDefaults = DEFAULT_FOODS.filter((f) => !existingIds.has(f.id));
    foods = missingDefaults.length > 0 ? [...stored.foods, ...missingDefaults] : stored.foods;
  } else {
    foods = DEFAULT_FOODS;
  }

  const trainingTemplate =
    stored.templates?.training && !isUntouchedLegacyTemplate(stored.templates.training, 'training')
      ? stored.templates.training
      : defaults.training;
  const restTemplate =
    stored.templates?.rest && !isUntouchedLegacyTemplate(stored.templates.rest, 'rest')
      ? stored.templates.rest
      : defaults.rest;

  return {
    foods,
    templates: {
      training: trainingTemplate,
      rest: restTemplate,
    },
  };
}

export const FOOD_USAGE_EVENT = 'carlito:food-usage';
export const MEAL_PLAN_EVENT = 'carlito:meal-plan';

function notifyMealPlanChanged(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent(MEAL_PLAN_EVENT));
  }
}

function savePlan(plan: NutritionPlan): void {
  writeJson(PLAN_KEY, plan);
  notifyMealPlanChanged();
}

function loadLog(): Record<string, DayMealLog> {
  return readJson<Record<string, DayMealLog>>(LOG_KEY, {});
}

export function loadAllMealLogs(): Record<string, DayMealLog> {
  return loadLog();
}

function loadStoredFoodUsage(): Record<string, number> | null {
  try {
    const raw = window.localStorage.getItem(FOOD_USAGE_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: Record<string, number> = {};
    for (const [id, val] of Object.entries(parsed)) {
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        clean[id] = Math.floor(val);
      }
    }
    return clean;
  } catch {
    return null;
  }
}

function seedUsageFromMealHistory(plan?: NutritionPlan): Record<string, number> {
  const counts: Record<string, number> = {};
  const logs = loadLog();
  const logEntries = Object.entries(logs);
  if (logEntries.length === 0) return counts;

  const resolvedPlan = plan ?? loadPlan();
  for (const [date, log] of logEntries) {
    const templateId = log.template ?? autoTemplateId(date);
    const meals = log.meals ?? resolvedPlan.templates[templateId].meals;
    const eaten = log.eaten ?? {};
    for (const meal of meals) {
      if (!eaten[meal.id]) continue;
      for (const item of meal.items) {
        if (!item.foodId) continue;
        counts[item.foodId] = (counts[item.foodId] ?? 0) + 1;
      }
    }
  }
  return counts;
}

function notifyFoodUsageChanged(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent(FOOD_USAGE_EVENT));
  }
}

export function getFoodUsageCounts(plan?: NutritionPlan): Record<string, number> {
  const stored = loadStoredFoodUsage();
  if (stored !== null) return stored;

  const seeded = seedUsageFromMealHistory(plan);
  if (Object.keys(seeded).length > 0) {
    writeJson(FOOD_USAGE_KEY, seeded);
  }
  return seeded;
}

export function recordFoodUsage(foodIds: string | string[]): Record<string, number> {
  const list = Array.isArray(foodIds) ? foodIds : [foodIds];
  const counts = { ...getFoodUsageCounts() };
  let changed = false;
  for (const id of list) {
    if (!id) continue;
    counts[id] = (counts[id] ?? 0) + 1;
    changed = true;
  }
  if (changed) {
    writeJson(FOOD_USAGE_KEY, counts);
    notifyFoodUsageChanged();
  }
  return counts;
}

export function sortFoodsByFrequency(
  foods: FoodItem[],
  counts: Record<string, number>,
): { frequent: FoodItem[]; rest: FoodItem[]; sorted: FoodItem[] } {
  const indexed = foods.map((food, idx) => ({
    food,
    idx,
    count: counts[food.id] ?? 0,
  }));
  indexed.sort((a, b) => (b.count !== a.count ? b.count - a.count : a.idx - b.idx));
  const sorted = indexed.map((entry) => entry.food);
  const frequent = indexed.filter((entry) => entry.count > 0).slice(0, 6).map((entry) => entry.food);
  const frequentIds = new Set(frequent.map((f) => f.id));
  const rest = sorted.filter((f) => !frequentIds.has(f.id));
  return { frequent, rest, sorted };
}

export function getMealSlotKind(meal: Meal): MealSlotKind {
  if (meal.id === 'tr-pre' || meal.id === 'rd-first') return 'pre';
  if (meal.id === 'tr-post' || meal.id === 'rd-main') return 'lunch';
  if (meal.id === 'tr-snack' || meal.id === 'rd-evening') return 'dinner';
  if (meal.id === 'tr-dessert' || meal.id === 'rd-snack') return 'snack';

  const title = meal.title ?? '';
  if (/βραδ/i.test(title)) return 'dinner';
  if (/πριν το γυμναστ|πρώτο|πρωιν|gym/i.test(title)) return 'pre';
  if (/μεσημερ|κύριο|μετά το γυμναστ/i.test(title)) return 'lunch';
  if (/επιδόρπ|ενδιάμεσ|σνακ|snack/i.test(title)) return 'snack';
  return 'custom';
}

export function findLunchMealIndex(meals: Meal[]): number {
  return meals.findIndex((m) => getMealSlotKind(m) === 'lunch');
}

export function findDinnerMealIndex(meals: Meal[]): number {
  return meals.findIndex((m) => getMealSlotKind(m) === 'dinner');
}

export function toggleMealItem(
  meals: Meal[],
  mealIndex: number,
  foodId: string,
  defaultGrams?: number,
): Meal[] {
  const grams = sanitizeGrams(defaultGrams ?? getDefaultFoodGrams(foodId));
  return meals.map((meal, i) => {
    if (i !== mealIndex) return meal;
    const exists = meal.items.some((it) => it.foodId === foodId);
    const items = exists
      ? meal.items.filter((it) => it.foodId !== foodId)
      : [...meal.items, { foodId, grams }];
    return { ...meal, items };
  });
}

export function addOrIncrementMealItem(
  meals: Meal[],
  mealIndex: number,
  foodId: string,
  grams?: number,
): Meal[] {
  const addGrams = sanitizeGrams(grams ?? getDefaultFoodGrams(foodId));
  return meals.map((meal, i) => {
    if (i !== mealIndex) return meal;
    const idx = meal.items.findIndex((it) => it.foodId === foodId);
    if (idx === -1) {
      return { ...meal, items: [...meal.items, { foodId, grams: addGrams }] };
    }
    return {
      ...meal,
      items: meal.items.map((it, ii) => (ii === idx ? { ...it, grams: it.grams + addGrams } : it)),
    };
  });
}

export function removeMealItem(meals: Meal[], mealIndex: number, foodId: string): Meal[] {
  return meals.map((meal, i) => {
    if (i !== mealIndex) return meal;
    return { ...meal, items: meal.items.filter((it) => it.foodId !== foodId) };
  });
}

export function applyPresetToMeal(meals: Meal[], mealIndex: number, presetItems: MealItem[]): Meal[] {
  const cloned = presetItems.map((it) => ({ ...it }));
  return meals.map((meal, i) => (i === mealIndex ? { ...meal, items: cloned } : meal));
}

export function matchesMealPreset(meal: Meal, presetItems: MealItem[]): boolean {
  if (meal.items.length !== presetItems.length) return false;
  const targetIds = new Set(meal.items.map((it) => it.foodId));
  return targetIds.size === presetItems.length && presetItems.every((it) => targetIds.has(it.foodId));
}

export function clearMealItems(meals: Meal[], mealIndex: number): Meal[] {
  return meals.map((meal, i) => (i === mealIndex ? { ...meal, items: [] } : meal));
}

export function appendNewMeal(meals: Meal[], title: string): Meal[] {
  const cleanTitle = title.trim() || `Γεύμα ${meals.length + 1}`;
  return [...meals, { id: newId('meal'), title: cleanTitle, items: [] }];
}

export function deleteMealAt(meals: Meal[], mealIndex: number): Meal[] {
  return meals.filter((_, i) => i !== mealIndex);
}

export function toggleLunchQuickItem(meals: Meal[], foodId: string, defaultGrams: number): Meal[] {
  const idx = findLunchMealIndex(meals);
  if (idx === -1) {
    return [
      ...meals,
      {
        id: newId('meal'),
        title: 'Μεσημεριανό',
        items: [{ foodId, grams: defaultGrams }],
      },
    ];
  }
  return toggleMealItem(meals, idx, foodId, defaultGrams);
}

export function updateMealItemGrams(meals: Meal[], mealIndex: number, foodId: string, grams: number): Meal[] {
  const safe = sanitizeGrams(grams);
  return meals.map((meal, i) => {
    if (i !== mealIndex) return meal;
    return {
      ...meal,
      items: meal.items.map((it) => (it.foodId === foodId ? { ...it, grams: safe } : it)),
    };
  });
}

export function applyDinnerPreset(meals: Meal[], presetItems: MealItem[]): Meal[] {
  const cloned = presetItems.map((it) => ({ ...it }));
  const idx = findDinnerMealIndex(meals);
  if (idx === -1) {
    return [
      ...meals,
      {
        id: newId('meal'),
        title: 'Βραδινό',
        items: cloned,
      },
    ];
  }
  return applyPresetToMeal(meals, idx, cloned);
}

export function matchesDinnerPreset(meals: Meal[], presetItems: MealItem[]): boolean {
  const idx = findDinnerMealIndex(meals);
  if (idx === -1) return false;
  return matchesMealPreset(meals[idx], presetItems);
}

export function autoTemplateId(date: string): MealTemplateId {
  return resolveDayWorkout(date)?.type === 'rest' ? 'rest' : 'training';
}

export interface DayMealState {
  templateId: MealTemplateId;
  isManualTemplate: boolean;
  isOverridden: boolean;
  meals: Meal[];
  eaten: Record<string, boolean>;
  synced: SyncedTotals | null;
  freeText: string;
}

export function getDayMealState(date: string, plan: NutritionPlan): DayMealState {
  const log: DayMealLog | undefined = loadLog()[date];
  const templateId = log?.template ?? autoTemplateId(date);
  return {
    templateId,
    isManualTemplate: log?.template !== undefined,
    isOverridden: log?.meals !== undefined,
    meals: log?.meals ?? plan.templates[templateId].meals,
    eaten: log?.eaten ?? {},
    synced: log?.synced ?? null,
    freeText: log?.freeText ?? '',
  };
}

export function itemMacros(item: MealItem, foods: FoodItem[]): Macros {
  const food = foods.find((f) => f.id === item.foodId);
  if (!food) return { kcal: 0, protein: 0 };
  const factor = sanitizeGrams(item.grams) / 100;
  return { kcal: food.kcalPer100 * factor, protein: food.proteinPer100 * factor };
}

export function sumMacros(list: Macros[]): Macros {
  return list.reduce(
    (acc, m) => ({ kcal: acc.kcal + m.kcal, protein: acc.protein + m.protein }),
    { kcal: 0, protein: 0 },
  );
}

export function mealMacros(meal: Meal, foods: FoodItem[]): Macros {
  return sumMacros(meal.items.map((item) => itemMacros(item, foods)));
}

export function eatenMacros(meals: Meal[], eaten: Record<string, boolean>, foods: FoodItem[]): Macros {
  return sumMacros(meals.filter((m) => eaten[m.id]).map((m) => mealMacros(m, foods)));
}

export function getMealTargets(date: string, templateId: MealTemplateId): Macros {
  const nutrition = getActivePhase(date).nutrition;
  if (!nutrition) return FALLBACK_TARGETS[templateId];
  if (templateId === 'rest') return { kcal: nutrition.restKcal, protein: nutrition.restProtein };
  const workoutType = resolveDayWorkout(date)?.type;
  const target = getNutritionTargetForToday(
    workoutType && workoutType !== 'rest' ? workoutType : 'strength-a',
    nutrition,
  );
  return { kcal: target.kcal, protein: target.protein };
}

function updateLog(date: string, change: (prev: DayMealLog) => DayMealLog): void {
  const logs = loadLog();
  logs[date] = change(logs[date] ?? { eaten: {} });
  writeJson(LOG_KEY, logs);
  notifyMealPlanChanged();
}

export function setDayTemplate(date: string, templateId: MealTemplateId): void {
  updateLog(date, (prev) => ({ ...prev, template: templateId, meals: undefined }));
}

export function saveDayMeals(date: string, meals: Meal[]): void {
  updateLog(date, (prev) => ({ ...prev, meals }));
}

export function resetDayMeals(date: string): void {
  updateLog(date, (prev) => ({ ...prev, meals: undefined }));
}

export function saveTemplateMeals(date: string, templateId: MealTemplateId, meals: Meal[]): void {
  const plan = loadPlan();
  plan.templates[templateId] = { ...plan.templates[templateId], meals };
  savePlan(plan);
  if (getDayMealState(date, plan).templateId === templateId) {
    resetDayMeals(date);
  }
}

// Inline template editing from Plan: saves the template only. Unlike
// saveTemplateMeals it never resets today's logged meals, so editing the
// plan cannot wipe what Maria already ate/logged today.
export function saveTemplateMealsOnly(templateId: MealTemplateId, meals: Meal[]): void {
  const plan = loadPlan();
  plan.templates[templateId] = { ...plan.templates[templateId], meals };
  savePlan(plan);
}

export function resetTemplate(templateId: MealTemplateId): void {
  const plan = loadPlan();
  plan.templates[templateId] = buildDefaultTemplates()[templateId];
  savePlan(plan);
}

export function setMealEaten(date: string, mealId: string, eaten: boolean): void {
  updateLog(date, (prev) => ({ ...prev, eaten: { ...prev.eaten, [mealId]: eaten } }));
  if (eaten) {
    const plan = loadPlan();
    const state = getDayMealState(date, plan);
    const meal = state.meals.find((m) => m.id === mealId);
    if (meal) {
      recordFoodUsage(meal.items.map((it) => it.foodId));
    }
  }
}

export function setSyncedTotals(date: string, totals: SyncedTotals): void {
  updateLog(date, (prev) => ({ ...prev, synced: totals }));
}

export function setDayMealFreeText(date: string, freeText: string): void {
  updateLog(date, (prev) => ({ ...prev, freeText }));
}

export function addFood(input: Omit<FoodItem, 'id'>): FoodItem {
  const food: FoodItem = { id: newId('food'), ...input };
  const stored = readJson<Partial<NutritionPlan>>(PLAN_KEY, {});
  const plan = loadPlan();
  const next: Partial<NutritionPlan> = {
    ...stored,
    foods: [...plan.foods, food],
  };
  writeJson(PLAN_KEY, next);
  recordFoodUsage(food.id);
  notifyMealPlanChanged();
  return food;
}
