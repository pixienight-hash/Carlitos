import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  FileText,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Utensils,
  Wand2,
  X,
} from 'lucide-react';
import FoodSheet from '@/components/FoodSheet';
import MacroBar from '@/components/MacroBar';
import MealEditor from '@/components/MealEditor';
import { useApp } from '@/context/AppContext';
import { useMealPlan } from '@/hooks/useMealPlan';
import type { Meal, MealTemplateId } from '@/types';
import { parseFreeMealTextOffline, type ParsedFoodMatch } from '@/services/mealTextParser';
import {
  FOOD_USAGE_EVENT,
  LUNCH_QUICK_OPTIONS,
  MEAL_COMBO_PRESETS,
  MEAL_PLAN_EVENT,
  SLOT_FALLBACK_FOODS,
  TEMPLATE_IDS,
  addOrIncrementMealItem,
  appendNewMeal,
  applyPresetToMeal,
  clearMealItems,
  deleteMealAt,
  eatenMacros,
  foodName,
  formatAmount,
  getDefaultFoodGrams,
  getFoodUsageCounts,
  getMealSlotKind,
  getMealTargets,
  itemMacros,
  matchesMealPreset,
  mealMacros,
  parseAmount,
  recordFoodUsage,
  removeMealItem,
  resetDayMeals,
  saveDayMeals,
  setDayMealFreeText,
  setDayTemplate,
  setMealEaten,
  setSyncedTotals,
  sortFoodsByFrequency,
  sumMacros,
  toggleMealItem,
  updateMealItemGrams,
} from '@/services/mealPlan';

interface DayMealsCardProps {
  date: string;
}

const NEW_MEAL_SUGGESTIONS = ['Πρωινό', 'Πριν το gym', 'Μεσημεριανό', 'Σνακ', 'Βραδινό'];

// One-tap preset foods Maria actually eats. Tapping logs immediately.
// Quantities are hers: chicken 150 g raw, rice 150 g cooked, potato 150 g
// cooked. Kcal/protein come from her food database; chicken-raw has no
// database values yet, so it is labeled unknown instead of inventing numbers.
const ONE_TAP_PRESETS: {
  id: string; src: string; label: string; detail: string;
  items: { foodId: string; grams: number }[]; slot: string;
}[] = [
  { id: 'protein', src: '/images/meal-shake.jpg', label: 'Η πρωτεΐνη μου', detail: '30 g', items: [{ foodId: 'protein-powder', grams: 30 }], slot: 'snack' },
  { id: 'yogurt', src: '/images/meal-yogurt.jpg', label: 'Το γιαούρτι μου', detail: '200 g', items: [{ foodId: 'yogurt', grams: 200 }], slot: 'snack' },
  { id: 'chicken-raw', src: '/images/meal-chicken.jpg', label: 'Κοτόπουλο ωμό', detail: '150 g · kcal άγνωστα', items: [{ foodId: 'chicken-raw', grams: 150 }], slot: 'lunch' },
  { id: 'rice', src: '/images/meal-chicken.jpg', label: 'Ρύζι βρασμένο', detail: '150 g', items: [{ foodId: 'rice', grams: 150 }], slot: 'lunch' },
  { id: 'potato', src: '/images/meal-salmon.jpg', label: 'Πατάτα βρασμένη', detail: '150 g', items: [{ foodId: 'potato', grams: 150 }], slot: 'lunch' },
  { id: 'salmon', src: '/images/meal-salmon.jpg', label: 'Σολομός', detail: '150 g', items: [{ foodId: 'salmon', grams: 150 }], slot: 'lunch' },
  { id: 'eggs-feta', src: '/images/meal-eggs.jpg', label: 'Ασπράδια & φέτα', detail: '150 g + 40 g', items: [{ foodId: 'egg-white', grams: 150 }, { foodId: 'feta', grams: 40 }], slot: 'dinner' },
];

function shortFoodLabel(name: string): string {
  const clean = name.replace(/\s*\([^)]*\)/g, '').trim();
  const words = clean.split(/\s+/);
  if (words.length <= 2) return clean;
  if (words[0].toLowerCase() === 'στήθος') return words[1];
  return words.slice(0, 2).join(' ');
}

export default function DayMealsCard({ date }: DayMealsCardProps) {
  const { todayDate } = useApp();
  const { plan, dayState, refresh } = useMealPlan(date);
  const [modalOpen, setModalOpen] = useState(false);
  const [focusMealId, setFocusMealId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmSync, setConfirmSync] = useState(false);
  const [gramsDraft, setGramsDraft] = useState<Record<string, string>>({});
  const [pickerMealIndex, setPickerMealIndex] = useState<number | null>(null);
  const [expandedUsual, setExpandedUsual] = useState<Record<string, boolean>>({});
  const [addingMeal, setAddingMeal] = useState(false);
  const [newMealTitle, setNewMealTitle] = useState('');
  const [textOpen, setTextOpen] = useState(false);
  const [inlineTextOpen, setInlineTextOpen] = useState(false);
  const [textTargetMealId, setTextTargetMealId] = useState<string>('auto');
  const [parseFeedback, setParseFeedback] = useState<{
    added: ParsedFoodMatch[];
    unmatched: string[];
  } | null>(null);
  const [lastPreset, setLastPreset] = useState<{ label: string; prevMeals: Meal[]; prevEaten: Record<string, boolean> } | null>(null);
  const [usageCounts, setUsageCounts] = useState<Record<string, number>>(() => getFoodUsageCounts());
  const mealRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const syncUsage = () => setUsageCounts(getFoodUsageCounts());
    const syncMeals = () => refresh();
    const handleStorage = (event: StorageEvent) => {
      if (!event.key || event.key === 'carlito_food_usage' || event.key === 'carlito_meal_log') {
        syncUsage();
        refresh();
      }
    };
    window.addEventListener(FOOD_USAGE_EVENT, syncUsage);
    window.addEventListener(MEAL_PLAN_EVENT, syncMeals);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(FOOD_USAGE_EVENT, syncUsage);
      window.removeEventListener(MEAL_PLAN_EVENT, syncMeals);
      window.removeEventListener('storage', handleStorage);
    };
  }, [refresh]);

  useEffect(() => {
    setGramsDraft({});
    setExpandedUsual({});
    setAddingMeal(false);
    setNewMealTitle('');
    setConfirmSync(false);
    setInlineTextOpen(false);
    setParseFeedback(null);
  }, [date]);

  useEffect(() => {
    if (!modalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && pickerMealIndex === null && !editing) {
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen, pickerMealIndex, editing]);

  useEffect(() => {
    if (!modalOpen || !focusMealId) return;
    const target = mealRefs.current[focusMealId];
    if (target) {
      window.requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
    setFocusMealId(null);
  }, [modalOpen, focusMealId]);

  const { frequent: topFrequentFoods } = useMemo(
    () => sortFoodsByFrequency(plan.foods, usageCounts),
    [plan.foods, usageCounts],
  );

  const isToday = date === todayDate;
  const { meals, eaten, templateId, synced, freeText } = dayState;
  const targets = getMealTargets(date, templateId);
  const planned = sumMacros(meals.map((m) => mealMacros(m, plan.foods)));
  const eatenTotal = eatenMacros(meals, eaten, plan.foods);
  const eatenCount = meals.filter((m) => eaten[m.id]).length;
  const hasFreeText = freeText.trim().length > 0;
  // A quick text meal is a real logged meal even before optional conversion.
  // Count it once when no structured meal is marked eaten yet (conversion marks
  // structured meals eaten, so this never double-counts). Kcal/protein stay
  // unknown for text-only entries instead of showing a misleading 0.
  const textMealCounted = hasFreeText && eatenCount === 0;
  const displayMealCount = eatenCount + (textMealCounted ? 1 : 0);
  const displayMealTotal = Math.max(meals.length, displayMealCount);

  const openModal = (mealId?: string) => {
    if (mealId) {
      setFocusMealId(mealId);
    }
    setModalOpen(true);
  };

  const isUsualOpen = (meal: Meal): boolean => {
    if (meal.id in expandedUsual) return expandedUsual[meal.id];
    return meal.items.length === 0;
  };

  const toggleUsualOpen = (meal: Meal) => {
    const currentlyOpen = isUsualOpen(meal);
    setExpandedUsual((prev) => ({ ...prev, [meal.id]: !currentlyOpen }));
  };

  const handleSync = () => {
    setSyncedTotals(date, {
      kcal: Math.round(eatenTotal.kcal),
      protein: Math.round(eatenTotal.protein * 10) / 10,
    });
    setConfirmSync(false);
    refresh();
  };

  const toggleEaten = (mealId: string) => {
    setMealEaten(date, mealId, !eaten[mealId]);
    refresh();
  };

  const handleOneTapPreset = (preset: (typeof ONE_TAP_PRESETS)[number]) => {
    if (meals.length === 0) return;
    let idx = meals.findIndex((m) => getMealSlotKind(m) === preset.slot && !eaten[m.id]);
    if (idx === -1) idx = meals.findIndex((m) => !eaten[m.id]);
    if (idx === -1) idx = meals.findIndex((m) => getMealSlotKind(m) === preset.slot);
    if (idx === -1) idx = 0;
    let nextMeals = meals;
    for (const it of preset.items) {
      nextMeals = addOrIncrementMealItem(nextMeals, idx, it.foodId, it.grams);
    }
    setLastPreset({ label: preset.label, prevMeals: meals, prevEaten: { ...eaten } });
    saveDayMeals(date, nextMeals);
    if (!eaten[meals[idx].id]) setMealEaten(date, meals[idx].id, true);
    recordFoodUsage(preset.items.map((it) => it.foodId));
    refresh();
  };

  const undoLastPreset = () => {
    if (!lastPreset) return;
    saveDayMeals(date, lastPreset.prevMeals);
    for (const m of meals) {
      const was = !!lastPreset.prevEaten[m.id];
      if (!!eaten[m.id] !== was) setMealEaten(date, m.id, was);
    }
    setLastPreset(null);
    refresh();
  };

  const renderOneTapPresets = () => (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wider text-primary-200 mb-2">
        Τα δικά μου · 1 πάτημα = καταγραφή
      </p>
      <div className="grid grid-cols-4 gap-2">
        {ONE_TAP_PRESETS.map((preset) => {
          const macros = preset.items.reduce(
            (acc, it) => {
              const m = itemMacros(it, plan.foods);
              return { kcal: acc.kcal + m.kcal, protein: acc.protein + m.protein };
            },
            { kcal: 0, protein: 0 },
          );
          return (
            <button key={preset.id} type="button" onClick={() => handleOneTapPreset(preset)}
              className="relative overflow-hidden rounded-2xl border border-primary-300/30 text-left active:scale-95 transition-transform shadow-[0_0_14px_rgba(247,37,133,0.22)]"
              aria-label={`Καταγραφή ${preset.label} ${preset.detail}`}>
              <img src={preset.src} alt="" loading="lazy" className="h-20 w-full object-cover" />
              <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary-500 text-white shadow-[0_0_10px_rgba(247,37,133,0.8)]">
                <Plus size={14} strokeWidth={3} />
              </span>
              <span className="block bg-gradient-to-b from-[#3a0530] to-[#24021d] px-2 py-1.5">
                <span className="block text-[11px] font-bold leading-tight text-white">{preset.label}</span>
                <span className="block text-[10px] text-primary-200/90">{preset.detail}</span>
                <span className="block text-[10px] text-gray-400 tabular-nums">
                  {macros.kcal > 0 ? `${Math.round(macros.kcal)} kcal · ${Math.round(macros.protein)}g πρωτ.` : 'kcal/πρωτ. άγνωστα'}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {lastPreset && (
        <div className="mt-2 flex items-center justify-between rounded-2xl border border-primary-400/40 bg-primary-500/15 px-3 py-2">
          <span className="text-xs font-bold text-primary-100">✓ Καταχωρήθηκε: {lastPreset.label}</span>
          <button type="button" onClick={undoLastPreset} className="text-xs font-bold text-white underline underline-offset-2 active:scale-95">
            Αναίρεση
          </button>
        </div>
      )}
    </div>
  );

  const switchTemplate = (id: MealTemplateId) => {
    setDayTemplate(date, id);
    setExpandedUsual({});
    refresh();
  };

  const restoreTemplate = () => {
    resetDayMeals(date);
    setExpandedUsual({});
    refresh();
  };

  const handleToggleQuickFood = (mealIndex: number, foodId: string, defaultGrams?: number) => {
    const meal = meals[mealIndex];
    if (!meal) return;
    const wasActive = meal.items.some((it) => it.foodId === foodId);
    const nextMeals = toggleMealItem(meals, mealIndex, foodId, defaultGrams);
    saveDayMeals(date, nextMeals);
    if (!wasActive) {
      recordFoodUsage(foodId);
      setExpandedUsual((prev) => ({ ...prev, [meal.id]: true }));
    } else if (nextMeals[mealIndex].items.length === 0 && eaten[meal.id]) {
      setMealEaten(date, meal.id, false);
    }
    refresh();
  };

  const handlePickFoodForMeal = (foodId: string) => {
    if (pickerMealIndex === null) return;
    const meal = meals[pickerMealIndex];
    if (!meal) return;
    const nextMeals = addOrIncrementMealItem(meals, pickerMealIndex, foodId);
    saveDayMeals(date, nextMeals);
    setPickerMealIndex(null);
    refresh();
  };

  const handleChangeItemGrams = (
    mealIndex: number,
    mealId: string,
    foodId: string,
    nextGrams: number,
    clearDraft = true,
  ) => {
    const clamped = Math.max(5, Math.round(nextGrams));
    const nextMeals = updateMealItemGrams(meals, mealIndex, foodId, clamped);
    saveDayMeals(date, nextMeals);
    if (clearDraft) {
      const draftKey = `${mealId}:${foodId}`;
      setGramsDraft((prev) => {
        if (!(draftKey in prev)) return prev;
        const copy = { ...prev };
        delete copy[draftKey];
        return copy;
      });
    }
    refresh();
  };

  const handleRemoveItem = (mealIndex: number, mealId: string, foodId: string) => {
    const nextMeals = removeMealItem(meals, mealIndex, foodId);
    saveDayMeals(date, nextMeals);
    if (nextMeals[mealIndex]?.items.length === 0 && eaten[mealId]) {
      setMealEaten(date, mealId, false);
    }
    refresh();
  };

  const handleApplyCombo = (mealIndex: number, mealId: string, items: { foodId: string; grams: number }[]) => {
    const nextMeals = applyPresetToMeal(meals, mealIndex, items);
    saveDayMeals(date, nextMeals);
    recordFoodUsage(items.map((it) => it.foodId));
    setExpandedUsual((prev) => ({ ...prev, [mealId]: false }));
    refresh();
  };

  const handleClearMeal = (mealIndex: number, mealId: string) => {
    const nextMeals = clearMealItems(meals, mealIndex);
    saveDayMeals(date, nextMeals);
    if (eaten[mealId]) {
      setMealEaten(date, mealId, false);
    }
    setExpandedUsual((prev) => ({ ...prev, [mealId]: true }));
    refresh();
  };

  const handleDeleteCustomMeal = (mealIndex: number, mealId: string) => {
    const nextMeals = deleteMealAt(meals, mealIndex);
    saveDayMeals(date, nextMeals);
    if (eaten[mealId]) {
      setMealEaten(date, mealId, false);
    }
    refresh();
  };

  const handleCreateNewMeal = (titleOverride?: string) => {
    const title = (titleOverride ?? newMealTitle).trim() || `Γεύμα ${meals.length + 1}`;
    const nextMeals = appendNewMeal(meals, title);
    const created = nextMeals[nextMeals.length - 1];
    saveDayMeals(date, nextMeals);
    setExpandedUsual((prev) => ({ ...prev, [created.id]: true }));
    setNewMealTitle('');
    setAddingMeal(false);
    refresh();
  };

  const handleFreeTextChange = (value: string) => {
    setDayMealFreeText(date, value);
    setParseFeedback(null);
    refresh();
  };

  const handleConvertFreeTextOffline = () => {
    if (!freeText.trim()) return;
    const { matched, unmatched } = parseFreeMealTextOffline(freeText, plan.foods);

    if (matched.length > 0) {
      let nextMeals = [...meals];
      const touchedMealIds = new Set<string>();

      for (const m of matched) {
        let targetIndex = -1;
        if (textTargetMealId !== 'auto') {
          targetIndex = nextMeals.findIndex((meal) => meal.id === textTargetMealId);
        }
        if (targetIndex === -1 && m.slot) {
          targetIndex = nextMeals.findIndex((meal) => getMealSlotKind(meal) === m.slot);
        }
        if (targetIndex === -1) {
          targetIndex = nextMeals.findIndex((meal) => getMealSlotKind(meal) === 'lunch');
        }
        if (targetIndex === -1 && nextMeals.length > 0) {
          targetIndex = 0;
        }
        if (targetIndex === -1) {
          nextMeals = appendNewMeal(nextMeals, 'Γεύμα από κείμενο');
          targetIndex = nextMeals.length - 1;
        }

        const targetMeal = nextMeals[targetIndex];
        touchedMealIds.add(targetMeal.id);
        nextMeals = addOrIncrementMealItem(nextMeals, targetIndex, m.foodId, m.grams);
      }

      saveDayMeals(date, nextMeals);
      recordFoodUsage(matched.map((m) => m.foodId));
      for (const mealId of touchedMealIds) {
        if (!eaten[mealId]) {
          setMealEaten(date, mealId, true);
        }
      }
      refresh();
    }

    setParseFeedback({ added: matched, unmatched });
  };

  const getQuickFoodChipsForSlot = (meal: Meal) => {
    const slot = getMealSlotKind(meal);
    const foodById = new Map(plan.foods.map((f) => [f.id, f]));
    const chips: { foodId: string; label: string; defaultGrams: number }[] = [];
    const seen = new Set<string>();

    const pushFood = (foodId: string, labelOverride?: string, gramsOverride?: number) => {
      if (seen.has(foodId)) return;
      const f = foodById.get(foodId);
      if (!f) return;
      seen.add(foodId);
      chips.push({
        foodId,
        label: labelOverride ?? shortFoodLabel(f.name),
        defaultGrams: gramsOverride ?? getDefaultFoodGrams(foodId),
      });
    };

    if (slot === 'lunch') {
      for (const opt of LUNCH_QUICK_OPTIONS) {
        pushFood(opt.foodId, opt.label, opt.defaultGrams);
      }
      for (const f of topFrequentFoods) {
        if (chips.length >= 8) break;
        pushFood(f.id);
      }
      for (const id of SLOT_FALLBACK_FOODS.lunch) {
        if (chips.length >= 7) break;
        pushFood(id);
      }
      return chips;
    }

    for (const f of topFrequentFoods) {
      if (chips.length >= 4) break;
      pushFood(f.id);
    }
    for (const id of SLOT_FALLBACK_FOODS[slot]) {
      if (chips.length >= 7) break;
      pushFood(id);
    }
    return chips;
  };

  const renderUsualPanel = (meal: Meal, mealIndex: number) => {
    const slot = getMealSlotKind(meal);
    const combos = MEAL_COMBO_PRESETS.filter((p) => p.slot === slot);
    const quickChips = getQuickFoodChipsForSlot(meal);
    const itemsMap = new Map<string, number>();
    for (const it of meal.items) {
      itemsMap.set(it.foodId, it.grams);
    }

    return (
      <div className="mt-3 pt-2.5 border-t border-white/5 space-y-3 animate-fade-in">
        {combos.length > 0 && (
          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 block">
              Συνηθισμένοι συνδυασμοί (1 πάτημα)
            </span>
            <div className="grid grid-cols-1 gap-1.5">
              {combos.map((preset) => {
                const active = matchesMealPreset(meal, preset.items);
                const gramsSummary = preset.items
                  .map((it) => `${shortFoodLabel(foodName(plan.foods, it.foodId))} ${formatAmount(it.grams)}g`)
                  .join(' · ');
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyCombo(mealIndex, meal.id, preset.items)}
                    aria-pressed={active}
                    className={`w-full text-left px-3 py-2 rounded-xl border transition-all duration-200 active:scale-[0.99] flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-primary-500/20 text-primary-100 border-primary-400/40'
                        : 'bg-white/[0.04] text-gray-200 border-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-semibold block">{preset.label}</span>
                      <span className="text-[10px] text-gray-400 block mt-0.5 leading-snug">
                        {preset.hint} · {gramsSummary}
                      </span>
                    </div>
                    {active ? (
                      <Check size={14} className="text-primary-300 shrink-0" />
                    ) : (
                      <Plus size={14} className="text-gray-500 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 block">
            {slot === 'lunch'
              ? 'Πρότυπες & συχνές επιλογές (πάτα για προσθήκη/αφαίρεση)'
              : 'Συχνά τρόφιμα (πάτα για προσθήκη/αφαίρεση)'}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {quickChips.map((chip) => {
              const activeGrams = itemsMap.get(chip.foodId);
              const active = activeGrams !== undefined;
              const shownGrams = active ? activeGrams : chip.defaultGrams;
              return (
                <button
                  key={chip.foodId}
                  type="button"
                  onClick={() => handleToggleQuickFood(mealIndex, chip.foodId, chip.defaultGrams)}
                  aria-pressed={active}
                  className={`h-8 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1 border transition-all duration-200 active:scale-95 ${
                    active
                      ? 'bg-primary-500/20 text-primary-100 border-primary-400/40'
                      : 'bg-white/5 text-gray-300 border-white/5 hover:bg-white/10'
                  }`}
                >
                  {active ? <Check size={12} /> : <Plus size={12} className="text-gray-400" />}
                  <span>{chip.label}</span>
                  <span className={`text-[10px] tabular-nums ${active ? 'text-primary-200' : 'text-gray-500'}`}>
                    {formatAmount(shownGrams)}g
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const modalContent = modalOpen ? (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4 animate-fade-in"
      onClick={() => setModalOpen(false)}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-gradient-to-b from-base-700/95 to-base-800 border border-primary-200/15 shadow-[inset_0_1px_0_rgba(255,232,242,0.12),0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden animate-scale-in"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={isToday ? 'Καταγραφή γευμάτων σήμερα' : 'Καταγραφή γευμάτων ημέρας'}
      >
        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mt-2.5 sm:hidden shrink-0" />
        {/* Sticky Modal Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-white/[0.07] bg-base-800/80 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary-400/25 to-rose-500/15 border border-primary-300/30 flex items-center justify-center shrink-0">
              <Utensils size={18} className="text-primary-200" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-gray-100 leading-tight">
                {isToday ? 'Γεύματα & Τρόφιμα' : 'Γεύματα ημέρας'}
              </h2>
              <p className="text-[11px] text-gray-400 mt-0.5 tabular-nums truncate">
                {displayMealCount}/{displayMealTotal} γεύματα · {textMealCounted ? 'κείμενο αποθηκευμένο · kcal/πρωτεΐνη άγνωστα' : `${formatAmount(eatenTotal.kcal)} kcal · ${formatAmount(eatenTotal.protein)} g πρωτ.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            className="w-9 h-9 rounded-2xl bg-white/[0.06] hover:bg-white/10 border border-white/10 flex items-center justify-center shrink-0 transition-all active:scale-90"
            aria-label="Κλείσιμο"
          >
            <X size={18} className="text-gray-200" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {renderOneTapPresets()}
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/5">
              {TEMPLATE_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => switchTemplate(id)}
                  aria-pressed={templateId === id}
                  className={`h-9 rounded-lg text-xs font-semibold transition-all duration-200 ${
                    templateId === id
                      ? 'bg-primary-500/20 text-primary-200 border border-primary-400/30'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {plan.templates[id].name}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-gray-500">
              {dayState.isManualTemplate ? 'Επιλογή για αυτή την ημέρα' : 'Αυτόματα από το πρόγραμμα της ημέρας'}
            </p>
          </div>

          <div className="space-y-3 p-3 rounded-xl bg-base-600/40 border border-white/5">
            <MacroBar
              label="Θερμίδες"
              unit="kcal"
              value={eatenTotal.kcal}
              target={targets.kcal}
              planned={planned.kcal}
              colorClass="bg-primary-400"
            />
            <MacroBar
              label="Πρωτεΐνη"
              unit="g"
              value={eatenTotal.protein}
              target={targets.protein}
              planned={planned.protein}
              colorClass="bg-info-400"
            />
          </div>

          {/* Hybrid Free-Text Food Logger (persisted + instant offline converter) */}
          <div className="rounded-xl bg-white/[0.04] border border-white/10 overflow-hidden">
            <button
              type="button"
              onClick={() => setTextOpen((v) => !v)}
              aria-expanded={textOpen || hasFreeText}
              className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.03] transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileText size={14} className="text-primary-300 shrink-0" />
                <span className="text-xs font-semibold text-gray-200 truncate">
                  Γρήγορη καταγραφή σε κείμενο
                </span>
                {hasFreeText && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary-500/15 text-secondary-300 border border-secondary-500/25 shrink-0">
                    Αποθηκευμένο
                  </span>
                )}
              </div>
              {textOpen ? (
                <ChevronUp size={14} className="text-gray-400 shrink-0" />
              ) : (
                <ChevronDown size={14} className="text-gray-400 shrink-0" />
              )}
            </button>

            {(textOpen || hasFreeText) && (
              <div className="px-3.5 pb-3.5 pt-1 space-y-2.5 border-t border-white/5 animate-fade-in">
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  Γράψε ό,τι έφαγες (μένει στην ημέρα &amp; εξάγεται). Πάτα μετατροπή αν θες άμεσο υπολογισμό θερμίδων offline.
                </p>
                <textarea
                  value={freeText}
                  onChange={(e) => handleFreeTextChange(e.target.value)}
                  placeholder={'π.χ.\nΠρωί: 2 αυγά, φέτα 30γρ, μπανάνα\nΜεσημέρι: σολομός 150, πατάτες 200, αρακάς'}
                  rows={3}
                  className="w-full bg-base-700/70 border border-white/10 rounded-xl p-2.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:border-primary-400/40 resize-y"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={textTargetMealId}
                    onChange={(e) => setTextTargetMealId(e.target.value)}
                    aria-label="Προορισμός γεύματος"
                    className="h-9 px-2.5 rounded-xl bg-base-700/70 border border-white/10 text-xs text-gray-200 focus:outline-none focus:border-primary-400/40 flex-1 min-w-[140px]"
                  >
                    <option value="auto">Αυτόματα στα γεύματα</option>
                    {meals.map((m) => (
                      <option key={m.id} value={m.id}>
                        Στο: {m.title}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={handleConvertFreeTextOffline}
                    disabled={!hasFreeText}
                    className="h-9 px-3 rounded-xl text-xs font-semibold text-white bg-primary-500 hover:bg-primary-400 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 transition-all active:scale-95 shrink-0"
                  >
                    <Wand2 size={13} />
                    Μετατροπή σε γεύμα
                  </button>

                  {hasFreeText && (
                    <button
                      type="button"
                      onClick={() => handleFreeTextChange('')}
                      aria-label="Καθαρισμός κειμένου"
                      className="h-9 px-2.5 rounded-xl text-[11px] text-gray-400 hover:text-gray-200 bg-white/5 hover:bg-white/10 transition-colors"
                    >
                      Καθαρισμός
                    </button>
                  )}
                </div>

                {parseFeedback && (
                  <div className="p-2.5 rounded-xl bg-base-700/70 border border-white/10 space-y-1.5 text-[11px] animate-fade-in">
                    {parseFeedback.added.length > 0 ? (
                      <p className="text-secondary-300 font-medium">
                        ✓ Προστέθηκαν: {parseFeedback.added.map((m) => `${shortFoodLabel(m.foodName)} ${formatAmount(m.grams)}g`).join(', ')}
                      </p>
                    ) : (
                      <p className="text-warning-300 font-medium">
                        Δεν αναγνωρίστηκε κάποιο τρόφιμο της λίστας — το κείμενο παραμένει αποθηκευμένο για εξαγωγή.
                      </p>
                    )}
                    {parseFeedback.unmatched.length > 0 && (
                      <p className="text-gray-400">
                        Μένουν μόνο στο κείμενο για εξαγωγή: <span className="text-gray-200">{parseFeedback.unmatched.join(', ')}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {meals.length === 0 ? (
            <div className="p-4 rounded-xl bg-white/5 border border-white/5 text-center space-y-2">
              <Utensils size={20} className="mx-auto text-gray-500" />
              <p className="text-xs text-gray-400">Δεν υπάρχουν γεύματα για αυτή την ημέρα.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {meals.map((meal, mi) => {
                const macros = mealMacros(meal, plan.foods);
                const isEaten = !!eaten[meal.id];
                const usualOpen = isUsualOpen(meal);
                const hasItems = meal.items.length > 0;
                const isCustomAdded = meal.id.startsWith('meal-');

                return (
                  <div
                    key={meal.id}
                    ref={(el) => {
                      mealRefs.current[meal.id] = el;
                    }}
                    className={`p-3 rounded-xl border transition-colors duration-200 ${
                      isEaten ? 'bg-secondary-500/10 border-secondary-500/20' : 'bg-white/5 border-white/5'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-gray-100">{meal.title}</p>
                        <p className="text-xs text-gray-500 tabular-nums mt-0.5">
                          {hasItems
                            ? `${formatAmount(macros.kcal)} kcal · ${formatAmount(macros.protein)} g πρωτεΐνη`
                            : 'Επίλεξε από τα συνηθισμένα ή βάλε τρόφιμο'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isCustomAdded && !hasItems && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomMeal(mi, meal.id)}
                            aria-label={`Διαγραφή ${meal.title}`}
                            className="w-8 h-9 rounded-xl bg-white/5 hover:bg-danger-500/15 text-gray-400 hover:text-danger-300 flex items-center justify-center transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleEaten(meal.id)}
                          disabled={!hasItems}
                          aria-pressed={isEaten}
                          className={`shrink-0 h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed ${
                            isEaten ? 'bg-secondary-500 text-white' : 'bg-white/5 text-gray-300 hover:bg-white/10'
                          }`}
                        >
                          {isEaten && <Check size={14} />}
                          Έφαγα
                        </button>
                      </div>
                    </div>

                    {hasItems && (
                      <div className="mt-2.5 space-y-1.5">
                        {meal.items.map((item, ii) => {
                          const draftKey = `${meal.id}:${item.foodId}`;
                          const itemKcal = itemMacros(item, plan.foods).kcal;
                          const label = foodName(plan.foods, item.foodId);
                          return (
                            <div
                              key={`${item.foodId}-${ii}`}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-base-600/50 border border-white/5"
                            >
                              <div className="min-w-0 flex-1">
                                <span className="text-xs text-gray-200 font-medium block truncate">{label}</span>
                                <span className="text-[10px] text-gray-500 tabular-nums">{formatAmount(itemKcal)} kcal</span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleChangeItemGrams(mi, meal.id, item.foodId, item.grams - 10)}
                                  aria-label={`Μείωση ${label}`}
                                  className="w-7 h-7 rounded-md bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-300 active:scale-95"
                                >
                                  <Minus size={12} />
                                </button>
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={gramsDraft[draftKey] ?? String(item.grams)}
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    setGramsDraft((prev) => ({ ...prev, [draftKey]: raw }));
                                    const v = parseAmount(raw);
                                    if (Number.isFinite(v) && v >= 5) {
                                      handleChangeItemGrams(mi, meal.id, item.foodId, v, false);
                                    }
                                  }}
                                  onBlur={() => {
                                    setGramsDraft((prev) => {
                                      if (!(draftKey in prev)) return prev;
                                      const copy = { ...prev };
                                      delete copy[draftKey];
                                      return copy;
                                    });
                                  }}
                                  aria-label={`Γραμμάρια ${label}`}
                                  className="w-12 h-7 bg-base-700/60 border border-white/10 rounded-md text-xs text-gray-100 text-center tabular-nums focus:outline-none focus:border-primary-400/40"
                                />
                                <span className="text-[10px] text-gray-500">g</span>
                                <button
                                  type="button"
                                  onClick={() => handleChangeItemGrams(mi, meal.id, item.foodId, item.grams + 10)}
                                  aria-label={`Αύξηση ${label}`}
                                  className="w-7 h-7 rounded-md bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-300 active:scale-95"
                                >
                                  <Plus size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveItem(mi, meal.id, item.foodId)}
                                  aria-label={`Αφαίρεση ${label}`}
                                  className="w-7 h-7 rounded-md bg-white/5 hover:bg-danger-500/15 flex items-center justify-center text-gray-400 hover:text-danger-300 active:scale-95 ml-0.5"
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPickerMealIndex(mi)}
                        className="h-8 px-2.5 rounded-lg text-xs font-semibold text-primary-200 bg-primary-500/15 hover:bg-primary-500/25 border border-primary-400/25 flex items-center gap-1 transition-all active:scale-95"
                      >
                        <Plus size={13} /> Τρόφιμο
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleUsualOpen(meal)}
                        aria-expanded={usualOpen}
                        className={`h-8 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1 border transition-all active:scale-95 ${
                          usualOpen
                            ? 'bg-white/10 text-gray-100 border-white/15'
                            : 'bg-white/5 text-gray-300 border-white/5 hover:bg-white/10'
                        }`}
                      >
                        <Sparkles size={12} className="text-primary-300" />
                        <span>Συνηθισμένα</span>
                        {usualOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </button>
                      {hasItems && (
                        <button
                          type="button"
                          onClick={() => handleClearMeal(mi, meal.id)}
                          className="h-8 px-2 rounded-lg text-[11px] text-gray-400 hover:text-gray-200 bg-white/[0.04] hover:bg-white/10 flex items-center gap-1 ml-auto transition-colors"
                        >
                          <RotateCcw size={11} /> Καθαρισμός
                        </button>
                      )}
                    </div>

                    {usualOpen && renderUsualPanel(meal, mi)}
                  </div>
                );
              })}
            </div>
          )}

          {addingMeal ? (
            <div className="p-3 rounded-xl bg-base-600/50 border border-primary-400/25 space-y-2.5 animate-fade-in">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-primary-300 block">
                ΝΕΟ ΓΕΥΜΑ
              </span>
              <input
                type="text"
                value={newMealTitle}
                onChange={(e) => setNewMealTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateNewMeal();
                }}
                placeholder="π.χ. Πρωινό, Μετά το gym, Σνακ..."
                autoFocus
                className="w-full bg-base-700/60 border border-white/10 rounded-xl px-3 py-2 text-sm text-gray-100 placeholder:text-gray-500 focus:outline-none focus:border-primary-400/40"
              />
              <div className="flex flex-wrap gap-1.5">
                {NEW_MEAL_SUGGESTIONS.map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => handleCreateNewMeal(label)}
                    className="h-7 px-2.5 rounded-lg text-[11px] font-medium text-gray-300 bg-white/5 hover:bg-primary-500/20 hover:text-primary-100 border border-white/5 transition-all"
                  >
                    + {label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAddingMeal(false);
                    setNewMealTitle('');
                  }}
                  className="p-2 rounded-xl text-xs text-gray-300 bg-white/5 hover:bg-white/10 transition-colors"
                >
                  Άκυρο
                </button>
                <button
                  type="button"
                  onClick={() => handleCreateNewMeal()}
                  className="p-2 rounded-xl text-xs font-semibold text-white bg-primary-500 hover:bg-primary-400 transition-colors"
                >
                  Προσθήκη γεύματος
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAddingMeal(true)}
              className="w-full h-10 rounded-xl text-xs font-semibold text-primary-200 bg-primary-500/10 hover:bg-primary-500/20 border border-primary-400/20 flex items-center justify-center gap-1.5 transition-all active:scale-[0.99]"
            >
              <Plus size={15} /> Νέο γεύμα
            </button>
          )}

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="btn-secondary w-full"
            >
              Επεξεργασία γευμάτων
            </button>
            {dayState.isOverridden && (
              <button
                type="button"
                onClick={restoreTemplate}
                className="w-full flex items-center justify-center gap-1.5 p-2 text-xs text-gray-400 hover:text-gray-200 transition-colors"
              >
                <RefreshCw size={12} /> Επαναφορά στο πρότυπο
              </button>
            )}
          </div>

          <div className="space-y-2 pt-3 border-t border-white/5 pb-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500">Καταχώρηση στην ημέρα</span>
              {synced ? (
                <span className="text-gray-300 tabular-nums">
                  {formatAmount(synced.kcal)} kcal · {formatAmount(synced.protein)} g
                </span>
              ) : (
                <span className="text-gray-600">Δεν έχει καταχωρηθεί</span>
              )}
            </div>
            {confirmSync ? (
              <div className="p-3 rounded-xl bg-warning-500/10 border border-warning-500/20 space-y-2 animate-fade-in">
                <p className="text-xs text-gray-200">
                  Η ημέρα έχει ήδη καταχωρημένα {formatAmount(synced?.kcal ?? 0)} kcal και {formatAmount(synced?.protein ?? 0)} g πρωτεΐνη. Να αντικατασταθούν;
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmSync(false)}
                    className="p-2.5 rounded-xl text-xs text-gray-300 bg-white/5 hover:bg-white/10 transition-all duration-200"
                  >
                    Άκυρο
                  </button>
                  <button
                    type="button"
                    onClick={handleSync}
                    className="p-2.5 rounded-xl text-xs font-semibold text-white bg-primary-500 hover:bg-primary-400 transition-all duration-200"
                  >
                    Αντικατάσταση
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => (synced ? setConfirmSync(true) : handleSync())}
                disabled={eatenTotal.kcal <= 0}
                className="btn-primary w-full disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Καταχώρηση στην ημέρα
              </button>
            )}
            {eatenTotal.kcal <= 0 && !confirmSync && (
              <p className="text-[10px] text-gray-600 text-center">Σημείωσε πρώτα τα γεύματα που έφαγες.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  ) : null;

  const nestedSheets = (
    <>
      {pickerMealIndex !== null && (
        <FoodSheet
          foods={plan.foods}
          onPick={handlePickFoodForMeal}
          onFoodAdded={refresh}
          onClose={() => setPickerMealIndex(null)}
        />
      )}

      {editing && (
        <MealEditor
          date={date}
          templateId={templateId}
          initialMeals={meals}
          foods={plan.foods}
          onChanged={refresh}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  );

  return (
    <>
      {/* Compact Inline Summary Card */}
      <div className="card p-4 space-y-3 animate-slide-up">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-primary-500/15 border border-primary-400/25 flex items-center justify-center shrink-0">
              <Utensils size={14} className="text-primary-300" />
            </div>
            <span className="label-sm truncate">{isToday ? 'ΓΕΥΜΑΤΑ ΣΗΜΕΡΑ' : 'ΓΕΥΜΑΤΑ ΗΜΕΡΑΣ'}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white/[0.06] text-gray-300 border border-white/10">
              {plan.templates[templateId].name}
            </span>
            {meals.length > 0 && (
              <span className="text-xs font-bold text-primary-200 tabular-nums">
                {displayMealCount}/{displayMealTotal}
              </span>
            )}
          </div>
        </div>

        {renderOneTapPresets()}

        {/* Compact Macros Progress */}
        <div className="space-y-2.5 p-3 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
          <MacroBar
            label="Θερμίδες"
            unit="kcal"
            value={eatenTotal.kcal}
            target={targets.kcal}
            planned={planned.kcal}
            colorClass="bg-primary-400"
          />
          <MacroBar
            label="Πρωτεΐνη"
            unit="g"
            value={eatenTotal.protein}
            target={targets.protein}
            planned={planned.protein}
            colorClass="bg-info-400"
          />
        </div>

        {textMealCounted && (
          <p className="text-xs font-semibold text-primary-100 bg-primary-500/15 border border-primary-400/35 rounded-2xl px-3 py-2">
            ✓ 1 γεύμα σε κείμενο καταχωρήθηκε · θερμίδες/πρωτεΐνη άγνωστα, δεν μαντεύουμε αριθμούς
          </p>
        )}

        {/* Quick Meal Status Pills (tap any to open directly at that meal) */}
        {meals.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {meals.map((meal) => {
              const isEaten = !!eaten[meal.id];
              const hasItems = meal.items.length > 0;
              return (
                <button
                  key={meal.id}
                  type="button"
                  onClick={() => openModal(meal.id)}
                  className={`h-8 px-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 border transition-all duration-150 ease-spring active:scale-95 ${
                    isEaten
                      ? 'bg-secondary-500/15 text-secondary-200 border-secondary-400/35'
                      : hasItems
                        ? 'bg-primary-500/15 text-primary-100 border-primary-400/30'
                        : 'bg-white/[0.04] text-gray-300 border-white/[0.07] hover:bg-white/10'
                  }`}
                >
                  {isEaten && <Check size={11} className="shrink-0" />}
                  <span className="truncate max-w-[120px]">{meal.title}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Open Overlay Modal CTA */}
        <button
          type="button"
          onClick={() => openModal()}
          className="w-full h-11 px-4 rounded-2xl bg-gradient-to-r from-primary-500/20 to-rose-500/15 hover:from-primary-500/30 hover:to-rose-500/25 border border-primary-300/35 text-primary-100 text-xs font-bold flex items-center justify-between transition-all duration-200 ease-spring active:scale-[0.98] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
        >
          <span className="flex items-center gap-2">
            <Plus size={15} className="text-primary-200" />
            Καταγραφή γευμάτων &amp; τροφίμων
          </span>
          <ChevronRight size={15} className="text-primary-200" />
        </button>

        {/* Inline Free-Text Food Note (no meal splitting or food searching required) */}
        <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] overflow-hidden">
          <button
            type="button"
            onClick={() => setInlineTextOpen((v) => !v)}
            aria-expanded={inlineTextOpen}
            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.04] transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <FileText size={14} className="text-primary-300 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-gray-200 truncate">
                    Γρήγορο κείμενο φαγητού
                  </span>
                  {hasFreeText && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary-500/15 text-secondary-300 border border-secondary-500/25 shrink-0">
                      Αποθηκευμένο
                    </span>
                  )}
                </div>
                {hasFreeText && !inlineTextOpen && (
                  <p className="text-[10px] text-gray-400 truncate mt-0.5">
                    {freeText.trim().replace(/\s+/g, ' ')}
                  </p>
                )}
              </div>
            </div>
            {inlineTextOpen ? (
              <ChevronUp size={14} className="text-gray-400 shrink-0" />
            ) : (
              <ChevronDown size={14} className="text-gray-400 shrink-0" />
            )}
          </button>

          {inlineTextOpen && (
            <div className="px-3.5 pb-3.5 pt-2 space-y-2 border-t border-white/[0.06] animate-fade-in">
              <p className="text-[11px] text-gray-400 leading-snug">
                Γράψε ελεύθερα ό,τι έφαγες χωρίς να χωρίζεις γεύματα ή να ψάχνεις τρόφιμα. Αποθηκεύεται αυτόματα &amp; μπαίνει στην εξαγωγή.
              </p>
              <textarea
                value={freeText}
                onChange={(e) => handleFreeTextChange(e.target.value)}
                placeholder={'π.χ. Τοστ με γαλοπούλα και τυρί, μπανάνα, κοτόπουλο με ρύζι...'}
                aria-label="Γρήγορο κείμενο φαγητού"
                rows={3}
                className="w-full bg-base-700/70 border border-white/10 rounded-xl p-2.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:border-primary-400/40 resize-y"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleConvertFreeTextOffline}
                  disabled={!hasFreeText}
                  className="h-8 px-2.5 rounded-xl text-[11px] font-semibold text-primary-200 bg-primary-500/15 hover:bg-primary-500/25 border border-primary-400/25 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 transition-all active:scale-95"
                >
                  <Wand2 size={12} />
                  Προαιρετική μετατροπή (offline)
                </button>
                {hasFreeText && (
                  <button
                    type="button"
                    onClick={() => handleFreeTextChange('')}
                    className="h-8 px-2.5 rounded-xl text-[11px] text-gray-400 hover:text-gray-200 bg-white/5 hover:bg-white/10 transition-colors"
                  >
                    Καθαρισμός
                  </button>
                )}
              </div>
              {parseFeedback && (
                <div className="p-2.5 rounded-xl bg-base-700/70 border border-white/10 space-y-1 text-[11px] animate-fade-in">
                  {parseFeedback.added.length > 0 ? (
                    <p className="text-secondary-300 font-medium">
                      ✓ Προστέθηκαν: {parseFeedback.added.map((m) => `${shortFoodLabel(m.foodName)} ${formatAmount(m.grams)}g`).join(', ')}
                    </p>
                  ) : (
                    <p className="text-warning-300 font-medium">
                      Το κείμενο παραμένει αποθηκευμένο για εξαγωγή.
                    </p>
                  )}
                  {parseFeedback.unmatched.length > 0 && (
                    <p className="text-gray-400">
                      Μένουν ως κείμενο: <span className="text-gray-200">{parseFeedback.unmatched.join(', ')}</span>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {synced && (
          <p className="text-[10px] text-gray-500 text-center tabular-nums">
            Καταχωρημένο στην ημέρα: {formatAmount(synced.kcal)} kcal · {formatAmount(synced.protein)} g πρωτεΐνη
          </p>
        )}
      </div>

      {typeof document !== 'undefined' ? (
        <>
          {modalContent && createPortal(modalContent, document.body)}
          {(pickerMealIndex !== null || editing) && createPortal(nestedSheets, document.body)}
        </>
      ) : (
        <>
          {modalContent}
          {nestedSheets}
        </>
      )}
    </>
  );
}
