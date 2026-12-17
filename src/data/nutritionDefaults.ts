import type { FoodItem, Meal, MealTemplate, MealTemplateId } from '@/types';

export const RICE_FLOUR_ID = 'rice-flour';

export const DEFAULT_FOODS: FoodItem[] = [
  { id: 'egg', name: 'Αυγό ολόκληρο', kcalPer100: 143, proteinPer100: 12.6 },
  { id: 'egg-white', name: 'Ασπράδι αυγού', kcalPer100: 52, proteinPer100: 10.9 },
  { id: 'protein-powder', name: 'Πρωτεΐνη σκόνη', kcalPer100: 380, proteinPer100: 80 },
  { id: 'feta', name: 'Φέτα', kcalPer100: 264, proteinPer100: 14 },
  { id: 'bread', name: 'Ψωμί ολικής', kcalPer100: 250, proteinPer100: 9 },
  { id: 'banana', name: 'Μπανάνα', kcalPer100: 89, proteinPer100: 1.1 },
  { id: 'mango', name: 'Μάνγκο', kcalPer100: 60, proteinPer100: 0.8 },
  { id: 'avocado', name: 'Αβοκάντο', kcalPer100: 160, proteinPer100: 2 },
  { id: 'chicken', name: 'Στήθος κοτόπουλο μαγειρεμένο', kcalPer100: 165, proteinPer100: 31 },
  // Maria weighs chicken raw (150 g). Raw kcal/protein are not in her
  // database, so they stay 0 = unknown instead of inventing numbers or
  // misusing cooked values.
  { id: 'chicken-raw', name: 'Στήθος κοτόπουλο ωμό', kcalPer100: 0, proteinPer100: 0 },
  { id: 'salmon', name: 'Σολομός μαγειρεμένος', kcalPer100: 206, proteinPer100: 22 },
  { id: 'sea-bream', name: 'Τσιπούρα μαγειρεμένη', kcalPer100: 125, proteinPer100: 21 },
  { id: 'rice', name: 'Ρύζι μαγειρεμένο', kcalPer100: 130, proteinPer100: 2.7 },
  { id: 'potato', name: 'Πατάτα βραστή', kcalPer100: 87, proteinPer100: 1.9 },
  { id: 'peas', name: 'Αρακάς μαγειρεμένος', kcalPer100: 81, proteinPer100: 5.4 },
  { id: 'green-beans', name: 'Φασολάκια ή λαχανικά', kcalPer100: 30, proteinPer100: 1.8 },
  { id: 'olive-oil', name: 'Ελαιόλαδο', kcalPer100: 884, proteinPer100: 0 },
  { id: 'yogurt', name: 'Γιαούρτι στραγγιστό 2%', kcalPer100: 73, proteinPer100: 10 },
  { id: 'skyr', name: 'Skyr', kcalPer100: 60, proteinPer100: 11 },
  { id: 'honey', name: 'Μέλι', kcalPer100: 304, proteinPer100: 0.3 },
  { id: 'almond', name: 'Αμύγδαλα', kcalPer100: 579, proteinPer100: 21 },
  { id: 'berries', name: 'Μούρα', kcalPer100: 45, proteinPer100: 0.7 },
  { id: RICE_FLOUR_ID, name: 'Ριζάλευρο (ξηρό)', kcalPer100: 360, proteinPer100: 6.5 },
  // Maria's usual options (2026-12-17): milk and Semmel are not in her
  // database, so macros stay 0 = unknown instead of inventing numbers.
  { id: 'milk', name: 'Γάλα', kcalPer100: 0, proteinPer100: 0 },
  { id: 'semmel', name: 'Σεμελ (Semmel)', kcalPer100: 0, proteinPer100: 0 },
];

export const DEFAULT_FOOD_GRAMS: Record<string, number> = {
  egg: 100,
  'egg-white': 150,
  'protein-powder': 30,
  feta: 30,
  bread: 60,
  banana: 100,
  mango: 150,
  avocado: 80,
  chicken: 150,
  'chicken-raw': 150,
  salmon: 150,
  'sea-bream': 150,
  rice: 180,
  potato: 200,
  peas: 200,
  'green-beans': 200,
  'olive-oil': 10,
  yogurt: 200,
  skyr: 200,
  honey: 10,
  almond: 15,
  berries: 100,
  [RICE_FLOUR_ID]: 50,
  // Portions for the new usual-option presets, shown on the cards so Maria
  // can correct them: milk 200 g, Semmel at the existing bread default 60 g.
  milk: 200,
  semmel: 60,
};

export function getDefaultFoodGrams(foodId: string): number {
  return DEFAULT_FOOD_GRAMS[foodId] ?? 100;
}

export type MealSlotKind = 'pre' | 'lunch' | 'snack' | 'dinner' | 'custom';

export interface QuickFoodOption {
  foodId: string;
  label: string;
  defaultGrams: number;
}

export const LUNCH_QUICK_OPTIONS: QuickFoodOption[] = [
  { foodId: 'salmon', label: 'Σολομός', defaultGrams: 150 },
  { foodId: 'chicken', label: 'Κοτόπουλο', defaultGrams: 150 },
  { foodId: 'potato', label: 'Πατάτες', defaultGrams: 200 },
  { foodId: 'peas', label: 'Αρακάς', defaultGrams: 200 },
  { foodId: 'rice', label: 'Ρύζι', defaultGrams: 180 },
];

export interface DinnerPresetOption {
  id: string;
  label: string;
  hint: string;
  items: { foodId: string; grams: number }[];
}

export const DINNER_PRESETS: DinnerPresetOption[] = [
  {
    id: 'egg-whites-protein',
    label: 'Ασπράδια · Πρωτεΐνη · Φέτα · Μπανάνα',
    hint: 'Με ασπράδια',
    items: [
      { foodId: 'egg-white', grams: 150 },
      { foodId: 'protein-powder', grams: 30 },
      { foodId: 'feta', grams: 30 },
      { foodId: 'banana', grams: 100 },
    ],
  },
  {
    id: 'egg-bread',
    label: 'Αυγό · Ψωμί · Φέτα · Μπανάνα',
    hint: 'Αντί για ασπράδια',
    items: [
      { foodId: 'egg', grams: 100 },
      { foodId: 'bread', grams: 60 },
      { foodId: 'feta', grams: 30 },
      { foodId: 'banana', grams: 100 },
    ],
  },
];

export interface MealComboPreset {
  id: string;
  slot: Exclude<MealSlotKind, 'custom'>;
  label: string;
  hint: string;
  items: { foodId: string; grams: number }[];
}

export const MEAL_COMBO_PRESETS: MealComboPreset[] = [
  {
    id: 'pre-full',
    slot: 'pre',
    label: 'Αυγό · Ασπράδια · Φέτα · Ψωμί · Μπανάνα',
    hint: 'Κλασικό πριν το gym',
    items: [
      { foodId: 'egg', grams: 100 },
      { foodId: 'egg-white', grams: 150 },
      { foodId: 'feta', grams: 30 },
      { foodId: 'bread', grams: 60 },
      { foodId: 'banana', grams: 100 },
    ],
  },
  {
    id: 'pre-light',
    slot: 'pre',
    label: 'Αυγό · Ψωμί · Φέτα · Μπανάνα',
    hint: 'Πιο ελαφρύ',
    items: [
      { foodId: 'egg', grams: 100 },
      { foodId: 'bread', grams: 60 },
      { foodId: 'feta', grams: 30 },
      { foodId: 'banana', grams: 100 },
    ],
  },
  {
    id: 'pre-yogurt',
    slot: 'pre',
    label: 'Γιαούρτι · Μπανάνα · Μέλι',
    hint: 'Γρήγορο',
    items: [
      { foodId: 'yogurt', grams: 200 },
      { foodId: 'banana', grams: 100 },
      { foodId: 'honey', grams: 10 },
    ],
  },
  {
    id: 'snack-yogurt-banana',
    slot: 'snack',
    label: 'Γιαούρτι · Μπανάνα · Μέλι',
    hint: 'Συνηθισμένο επιδόρπιο',
    items: [
      { foodId: 'yogurt', grams: 250 },
      { foodId: 'banana', grams: 100 },
      { foodId: 'honey', grams: 10 },
    ],
  },
  {
    id: 'snack-yogurt-mango',
    slot: 'snack',
    label: 'Γιαούρτι · Μάνγκο · Αμύγδαλα',
    hint: 'Δροσερό σνακ',
    items: [
      { foodId: 'yogurt', grams: 200 },
      { foodId: 'mango', grams: 150 },
      { foodId: 'almond', grams: 15 },
    ],
  },
  {
    id: 'snack-skyr-berries',
    slot: 'snack',
    label: 'Skyr · Μούρα · Αμύγδαλα',
    hint: 'Υψηλή πρωτεΐνη',
    items: [
      { foodId: 'skyr', grams: 200 },
      { foodId: 'berries', grams: 100 },
      { foodId: 'almond', grams: 15 },
    ],
  },
  ...DINNER_PRESETS.map((preset) => ({ ...preset, slot: 'dinner' as const })),
  {
    id: 'dinner-skyr-almond',
    slot: 'dinner',
    label: 'Skyr · Αμύγδαλα',
    hint: 'Ελαφρύ βραδινό',
    items: [
      { foodId: 'skyr', grams: 200 },
      { foodId: 'almond', grams: 15 },
    ],
  },
];

export const SLOT_FALLBACK_FOODS: Record<MealSlotKind, string[]> = {
  pre: ['egg', 'egg-white', 'bread', 'feta', 'banana', 'avocado'],
  lunch: ['salmon', 'chicken', 'potato', 'peas', 'rice', 'avocado'],
  snack: ['yogurt', 'skyr', 'banana', 'mango', 'honey', 'almond'],
  dinner: ['egg-white', 'protein-powder', 'egg', 'bread', 'feta', 'banana'],
  custom: ['chicken', 'salmon', 'egg', 'yogurt', 'banana', 'feta'],
};

type ItemSpec = [foodId: string, grams: number];

function meal(id: string, title: string, items: ItemSpec[] = []): Meal {
  return { id, title, items: items.map(([foodId, grams]) => ({ foodId, grams })) };
}

const LEGACY_DEFAULT_TEMPLATES: Record<MealTemplateId, MealTemplate> = {
  training: {
    id: 'training',
    name: 'Μέρα προπόνησης',
    meals: [
      meal('tr-pre', 'Πριν το γυμναστήριο (2–3 ώρες πριν)', [
        ['egg', 100], ['egg-white', 150], ['feta', 30], ['bread', 60], ['banana', 100],
      ]),
      meal('tr-post', 'Μετά το γυμναστήριο', [
        ['chicken', 150], ['rice', 200], ['green-beans', 200], ['olive-oil', 10],
      ]),
      meal('tr-dessert', 'Επιδόρπιο', [['yogurt', 250], ['banana', 100], ['honey', 10]]),
      meal('tr-snack', 'Βραδινό snack', [['skyr', 200], ['almond', 15]]),
    ],
  },
  rest: {
    id: 'rest',
    name: 'Μέρα ανάπαυσης',
    meals: [
      meal('rd-first', 'Πρώτο γεύμα', [
        ['egg', 100], ['egg-white', 150], ['feta', 30], ['bread', 40],
      ]),
      meal('rd-main', 'Κύριο γεύμα', [
        ['chicken', 150], ['rice', 120], ['green-beans', 200], ['olive-oil', 5],
      ]),
      meal('rd-snack', 'Ενδιάμεσο', [['yogurt', 250], ['banana', 100]]),
      meal('rd-evening', 'Βραδινό snack', [['skyr', 200], ['almond', 15]]),
    ],
  },
};

export function isUntouchedLegacyTemplate(template: MealTemplate | undefined, id: MealTemplateId): boolean {
  if (!template) return false;
  const legacy = LEGACY_DEFAULT_TEMPLATES[id];
  if (template.meals.length !== legacy.meals.length) return false;
  return template.meals.every((m, mi) => {
    const lm = legacy.meals[mi];
    if (m.id !== lm.id || m.title !== lm.title || m.items.length !== lm.items.length) return false;
    return m.items.every((it, ii) => it.foodId === lm.items[ii].foodId && it.grams === lm.items[ii].grams);
  });
}

export function buildDefaultTemplates(): Record<MealTemplateId, MealTemplate> {
  return {
    training: {
      id: 'training',
      name: 'Μέρα προπόνησης',
      meals: [
        meal('tr-pre', 'Πριν το γυμναστήριο (2–3 ώρες πριν)'),
        meal('tr-post', 'Μετά το γυμναστήριο / Μεσημέρι'),
        meal('tr-dessert', 'Επιδόρπιο / Σνακ'),
        meal('tr-snack', 'Βραδινό'),
      ],
    },
    rest: {
      id: 'rest',
      name: 'Μέρα ανάπαυσης',
      meals: [
        meal('rd-first', 'Πρώτο γεύμα'),
        meal('rd-main', 'Μεσημεριανό'),
        meal('rd-snack', 'Ενδιάμεσο / Σνακ'),
        meal('rd-evening', 'Βραδινό'),
      ],
    },
  };
}
