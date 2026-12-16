import { useState } from 'react';
import { ArrowLeftRight, Check, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import type { FoodItem, Meal, MealTemplateId } from '@/types';
import FoodSheet from '@/components/FoodSheet';
import { inputClass, sheetOverlay, sheetPanel } from '@/components/sheetStyles';
import { useApp } from '@/context/AppContext';
import {
  LUNCH_QUICK_OPTIONS,
  MEAL_COMBO_PRESETS,
  RICE_FLOUR_ID,
  applyPresetToMeal,
  formatAmount,
  foodName,
  getDefaultFoodGrams,
  getMealSlotKind,
  itemMacros,
  matchesMealPreset,
  mealMacros,
  newId,
  parseAmount,
  recordFoodUsage,
  sanitizeGrams,
  saveDayMeals,
  saveTemplateMeals,
  sumMacros,
  toggleMealItem,
} from '@/services/mealPlan';

interface MealEditorProps {
  date: string;
  templateId: MealTemplateId;
  initialMeals: Meal[];
  foods: FoodItem[];
  onChanged: () => void;
  onClose: () => void;
}

interface DraftItem {
  foodId: string;
  grams: string;
}

interface DraftMeal {
  id: string;
  title: string;
  items: DraftItem[];
}

interface FoodTarget {
  mealIndex: number;
  itemIndex: number | null;
}

function toDraft(meals: Meal[]): DraftMeal[] {
  return meals.map((m) => ({
    id: m.id,
    title: m.title,
    items: m.items.map((i) => ({ foodId: i.foodId, grams: String(i.grams) })),
  }));
}

function fromDraft(drafts: DraftMeal[]): Meal[] {
  return drafts.map((m) => ({
    id: m.id,
    title: m.title.trim() || 'Γεύμα',
    items: m.items.map((i) => ({ foodId: i.foodId, grams: sanitizeGrams(parseAmount(i.grams)) })),
  }));
}

export default function MealEditor({ date, templateId, initialMeals, foods, onChanged, onClose }: MealEditorProps) {
  const { todayDate } = useApp();
  const [draft, setDraft] = useState<DraftMeal[]>(() => toDraft(initialMeals));
  const [foodTarget, setFoodTarget] = useState<FoodTarget | null>(null);

  const meals = fromDraft(draft);
  const total = sumMacros(meals.map((m) => mealMacros(m, foods)));
  const isToday = date === todayDate;

  const patchItems = (mealIndex: number, change: (items: DraftItem[]) => DraftItem[]) => {
    setDraft((prev) => prev.map((m, i) => (i === mealIndex ? { ...m, items: change(m.items) } : m)));
  };

  const setGrams = (mealIndex: number, itemIndex: number, grams: string) => {
    patchItems(mealIndex, (items) => items.map((it, i) => (i === itemIndex ? { ...it, grams } : it)));
  };

  const removeItem = (mealIndex: number, itemIndex: number) => {
    patchItems(mealIndex, (items) => items.filter((_, i) => i !== itemIndex));
  };

  const applyFood = (foodId: string) => {
    if (!foodTarget) return;
    const { mealIndex, itemIndex } = foodTarget;
    if (itemIndex === null) {
      patchItems(mealIndex, (items) => [...items, { foodId, grams: String(getDefaultFoodGrams(foodId)) }]);
    } else {
      patchItems(mealIndex, (items) => items.map((it, i) => (i === itemIndex ? { ...it, foodId } : it)));
    }
    setFoodTarget(null);
  };

  const swapToRiceFlour = (mealIndex: number, itemIndex: number) => {
    const flour = foods.find((f) => f.id === RICE_FLOUR_ID);
    const item = draft[mealIndex]?.items[itemIndex];
    if (!flour || !item) return;
    const kcal = itemMacros({ foodId: item.foodId, grams: sanitizeGrams(parseAmount(item.grams)) }, foods).kcal;
    const grams = Math.round((kcal / flour.kcalPer100) * 100 * 10) / 10;
    patchItems(mealIndex, (items) =>
      items.map((it, i) => (i === itemIndex ? { foodId: RICE_FLOUR_ID, grams: String(grams) } : it)),
    );
    recordFoodUsage(RICE_FLOUR_ID);
  };

  const replaceMeal = (mealIndex: number) => {
    setDraft((prev) => prev.map((m, i) => (i === mealIndex ? { ...m, title: '', items: [] } : m)));
  };

  const deleteMeal = (mealIndex: number) => {
    setDraft((prev) => prev.filter((_, i) => i !== mealIndex));
  };

  const addMeal = () => {
    setDraft((prev) => [...prev, { id: newId('meal'), title: '', items: [] }]);
  };

  const renameMeal = (mealIndex: number, title: string) => {
    setDraft((prev) => prev.map((m, i) => (i === mealIndex ? { ...m, title } : m)));
  };

  const handleToggleQuickFood = (mealIndex: number, foodId: string, defaultGrams: number) => {
    const meal = meals[mealIndex];
    if (!meal) return;
    const wasActive = meal.items.some((it) => it.foodId === foodId);
    const nextMeals = toggleMealItem(meals, mealIndex, foodId, defaultGrams);
    setDraft(toDraft(nextMeals));
    if (!wasActive) recordFoodUsage(foodId);
  };

  const handleApplySlotPreset = (mealIndex: number, items: { foodId: string; grams: number }[]) => {
    const nextMeals = applyPresetToMeal(meals, mealIndex, items);
    setDraft(toDraft(nextMeals));
    recordFoodUsage(items.map((it) => it.foodId));
  };

  const save = (scope: 'day' | 'template') => {
    if (scope === 'day') saveDayMeals(date, meals);
    else saveTemplateMeals(date, templateId, meals);
    onChanged();
    onClose();
  };

  const renderSlotQuickStrip = (mealIndex: number) => {
    const meal = meals[mealIndex];
    if (!meal) return null;
    const slot = getMealSlotKind(meal);
    const combos = MEAL_COMBO_PRESETS.filter((p) => p.slot === slot);

    if (slot === 'lunch') {
      const itemsMap = new Map<string, number>();
      for (const it of meal.items) {
        itemsMap.set(it.foodId, it.grams);
      }
      return (
        <div className="space-y-1.5 pt-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 block">
            Γρήγορη επιλογή μεσημεριού
          </span>
          <div className="flex flex-wrap gap-1.5">
            {LUNCH_QUICK_OPTIONS.map((opt) => {
              const activeGrams = itemsMap.get(opt.foodId);
              const active = activeGrams !== undefined;
              const shownGrams = active ? activeGrams : opt.defaultGrams;
              return (
                <button
                  key={opt.foodId}
                  type="button"
                  onClick={() => handleToggleQuickFood(mealIndex, opt.foodId, opt.defaultGrams)}
                  aria-pressed={active}
                  className={`h-8 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1 border transition-all ${
                    active
                      ? 'bg-primary-500/20 text-primary-100 border-primary-400/40'
                      : 'bg-white/5 text-gray-300 border-white/5 hover:bg-white/10'
                  }`}
                >
                  {active ? <Check size={12} /> : <Plus size={12} className="text-gray-400" />}
                  <span>{opt.label}</span>
                  <span className={`text-[10px] tabular-nums ${active ? 'text-primary-200' : 'text-gray-500'}`}>
                    {formatAmount(shownGrams)}g
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (combos.length === 0) return null;

    return (
      <div className="space-y-1.5 pt-1">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 block">
          Συνηθισμένες επιλογές
        </span>
        <div className="grid grid-cols-1 gap-1.5">
          {combos.map((preset) => {
            const active = matchesMealPreset(meal, preset.items);
            const gramsSummary = preset.items
              .map((it) => `${foodName(foods, it.foodId).split(' ')[0]} ${formatAmount(it.grams)}g`)
              .join(' · ');
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplySlotPreset(mealIndex, preset.items)}
                aria-pressed={active}
                className={`w-full text-left px-3 py-2 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-primary-500/20 text-primary-100 border-primary-400/40'
                    : 'bg-white/5 text-gray-300 border-white/5 hover:bg-white/10'
                }`}
              >
                <div className="min-w-0">
                  <span className="text-xs font-semibold block">{preset.label}</span>
                  <span className="text-[10px] text-gray-400 block mt-0.5">
                    {preset.hint} · {gramsSummary}
                  </span>
                </div>
                {active && <Check size={14} className="text-primary-300 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <>
      <div className={sheetOverlay} onClick={onClose}>
        <div className={sheetPanel} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Επεξεργασία γευμάτων">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-100">Επεξεργασία γευμάτων</h2>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center"
              aria-label="Κλείσιμο"
            >
              <X size={18} className="text-gray-300" />
            </button>
          </div>

          <div className="p-3 rounded-xl bg-base-600/50 border border-white/5 flex items-center justify-between">
            <span className="text-xs text-gray-400">Σύνολο</span>
            <span className="text-sm font-bold tabular-nums text-gray-100">
              {formatAmount(total.kcal)} kcal · {formatAmount(total.protein)} g πρωτεΐνη
            </span>
          </div>

          {draft.length === 0 && (
            <p className="text-xs text-gray-500 text-center py-4">Δεν υπάρχουν γεύματα. Πρόσθεσε ένα νέο γεύμα παρακάτω.</p>
          )}

          {draft.map((meal, mi) => (
            <div key={meal.id} className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={meal.title}
                  onChange={(e) => renameMeal(mi, e.target.value)}
                  placeholder="Όνομα γεύματος"
                  className={inputClass}
                />
                <button
                  onClick={() => deleteMeal(mi)}
                  className="shrink-0 w-10 h-10 rounded-xl bg-white/5 hover:bg-danger-500/10 flex items-center justify-center transition-colors"
                  aria-label="Διαγραφή γεύματος"
                >
                  <Trash2 size={16} className="text-gray-400" />
                </button>
              </div>

              {renderSlotQuickStrip(mi)}

              {meal.items.length === 0 && <p className="text-xs text-gray-500">Δεν υπάρχουν τρόφιμα σε αυτό το γεύμα.</p>}

              {meal.items.map((item, ii) => {
                const kcal = itemMacros({ foodId: item.foodId, grams: sanitizeGrams(parseAmount(item.grams)) }, foods).kcal;
                return (
                  <div key={ii} className="p-2.5 rounded-xl bg-base-600/40 border border-white/5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm text-gray-200 truncate">{foodName(foods, item.foodId)}</span>
                      <span className="text-[11px] tabular-nums text-gray-500 shrink-0">{formatAmount(kcal)} kcal</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={item.grams}
                          onChange={(e) => setGrams(mi, ii, e.target.value)}
                          aria-label="Γραμμάρια"
                          className="w-20 bg-base-600/50 border border-white/5 rounded-xl p-2 text-sm text-gray-200 text-right tabular-nums focus:outline-none focus:border-primary-400/30"
                        />
                        <span className="text-xs text-gray-500">g</span>
                      </div>
                      <div className="flex-1 flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setFoodTarget({ mealIndex: mi, itemIndex: ii })}
                          className="h-8 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-gray-300 flex items-center gap-1 transition-colors"
                        >
                          <ArrowLeftRight size={12} /> Αλλαγή
                        </button>
                        <button
                          onClick={() => swapToRiceFlour(mi, ii)}
                          className="h-8 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-primary-300 flex items-center gap-1 transition-colors"
                        >
                          <RefreshCw size={12} /> Ριζάλευρο
                        </button>
                        <button
                          onClick={() => removeItem(mi, ii)}
                          className="w-8 h-8 rounded-lg bg-white/5 hover:bg-danger-500/10 flex items-center justify-center transition-colors"
                          aria-label="Διαγραφή τροφής"
                        >
                          <Trash2 size={13} className="text-gray-400" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setFoodTarget({ mealIndex: mi, itemIndex: null })}
                  className="p-2.5 rounded-xl text-xs text-primary-300 bg-white/5 hover:bg-white/10 flex items-center justify-center gap-1.5 transition-all duration-200"
                >
                  <Plus size={14} /> Τρόφιμο
                </button>
                <button
                  onClick={() => replaceMeal(mi)}
                  className="p-2.5 rounded-xl text-xs text-gray-300 bg-white/5 hover:bg-white/10 transition-all duration-200"
                >
                  Αντικατάσταση γεύματος
                </button>
              </div>
            </div>
          ))}

          <button
            onClick={addMeal}
            className="w-full flex items-center justify-center gap-2 p-3 rounded-xl text-sm text-primary-300 bg-white/5 hover:bg-white/10 transition-all duration-200"
          >
            <Plus size={16} /> Νέο γεύμα
          </button>

          <div className="space-y-2 pt-1">
            <p className="text-[10px] text-gray-500 uppercase tracking-wide">Εφαρμογή αλλαγών</p>
            <button
              onClick={() => save('day')}
              className="w-full p-3 rounded-xl text-sm font-semibold text-white bg-primary-500 hover:bg-primary-400 transition-all duration-200"
            >
              {isToday ? 'Μόνο σήμερα' : 'Μόνο αυτή την ημέρα'}
            </button>
            <button
              onClick={() => save('template')}
              className="w-full p-3 rounded-xl text-sm text-gray-200 bg-white/5 hover:bg-white/10 transition-all duration-200"
            >
              Για όλες τις ημέρες
            </button>
          </div>
        </div>
      </div>

      {foodTarget && (
        <FoodSheet
          foods={foods}
          onPick={applyFood}
          onFoodAdded={onChanged}
          onClose={() => setFoodTarget(null)}
        />
      )}
    </>
  );
}
