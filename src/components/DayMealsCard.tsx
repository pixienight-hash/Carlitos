import { useEffect, useState } from 'react';
import {
  Beef,
  Check,
  ChevronDown,
  Cookie,
  Droplets,
  Dumbbell,
  Flame,
  Moon,
  PencilLine,
  Plus,
  Undo2,
  Utensils,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useMealPlan } from '@/hooks/useMealPlan';
import type { Meal } from '@/types';
import { parseFreeMealTextOffline } from '@/services/mealTextParser';
import {
  FOOD_USAGE_EVENT,
  MEAL_PLAN_EVENT,
  addOrIncrementMealItem,
  eatenMacros,
  foodName,
  formatAmount,
  getMealSlotKind,
  getMealTargets,
  itemMacros,
  mealMacros,
  recordFoodUsage,
  removeMealItem,
  saveDayMeals,
  setDayMealFreeText,
  setMealEaten,
  setSyncedTotals,
} from '@/services/mealPlan';

interface DayMealsCardProps {
  date: string;
  water?: number;
  waterGoal?: number;
}

// Maria's own foods, one tap = logged into the meal slot she opened.
// Quantities are hers: chicken 150 g raw, rice 150 g cooked, potato 150 g
// cooked. Kcal/protein come from her food database; chicken-raw has no
// database values yet, so it is labeled unknown instead of inventing numbers.
const ONE_TAP_PRESETS: {
  id: string; src: string; label: string; detail: string;
  items: { foodId: string; grams: number }[]; slots: string[];
  // True when part of the preset (milk, Semmel) has no database macros:
  // the card shows the known part plus «+ άγνωστα», never a fake total.
  hasUnknown?: boolean;
}[] = [
  // Maria's usual options (2026-12-17), first in pre/post-gym slots.
  // Quantities are existing database defaults: egg 100 g, egg white 150 g,
  // feta 30 g, rice flour 50 g. Milk 200 g and Semmel 60 g (bread default)
  // are shown on the cards for her to correct; their macros are unknown.
  { id: 'eggs', src: '/images/meal-eggs.jpg', label: 'Αυγά', detail: '100 g', items: [{ foodId: 'egg', grams: 100 }], slots: ['pre', 'dinner'] },
  { id: 'egg-whites', src: '/images/meal-eggs.jpg', label: 'Ασπράδια', detail: '150 g', items: [{ foodId: 'egg-white', grams: 150 }], slots: ['pre', 'dinner'] },
  { id: 'feta', src: '/images/meal-eggs.jpg', label: 'Φέτα', detail: '30 g', items: [{ foodId: 'feta', grams: 30 }], slots: ['pre', 'dinner'] },
  { id: 'rice-flour-milk', src: '/images/meal-yogurt.jpg', label: 'Ρυζάλευρο με γάλα', detail: '50 g + 200 g γάλα', items: [{ foodId: 'rice-flour', grams: 50 }, { foodId: 'milk', grams: 200 }], slots: ['lunch', 'pre'], hasUnknown: true },
  { id: 'semmel-egg', src: '/images/meal-eggs.jpg', label: 'Σεμελ με αυγό', detail: '1 σεμελ + 1 αυγό', items: [{ foodId: 'semmel', grams: 60 }, { foodId: 'egg', grams: 55 }], slots: ['pre'], hasUnknown: true },
  { id: 'protein', src: '/images/meal-shake.jpg', label: 'Η πρωτεΐνη μου', detail: '30 g', items: [{ foodId: 'protein-powder', grams: 30 }], slots: ['snack'] },
  { id: 'yogurt', src: '/images/meal-yogurt.jpg', label: 'Το γιαούρτι μου', detail: '200 g', items: [{ foodId: 'yogurt', grams: 200 }], slots: ['snack'] },
  { id: 'chicken-raw', src: '/images/meal-chicken.jpg', label: 'Κοτόπουλο ωμό', detail: '150 g', items: [{ foodId: 'chicken-raw', grams: 150 }], slots: ['lunch'] },
  { id: 'rice', src: '/images/meal-chicken.jpg', label: 'Ρύζι βρασμένο', detail: '150 g', items: [{ foodId: 'rice', grams: 150 }], slots: ['lunch'] },
  { id: 'potato', src: '/images/meal-salmon.jpg', label: 'Πατάτα βρασμένη', detail: '150 g', items: [{ foodId: 'potato', grams: 150 }], slots: ['lunch'] },
  { id: 'salmon', src: '/images/meal-salmon.jpg', label: 'Σολομός', detail: '150 g', items: [{ foodId: 'salmon', grams: 150 }], slots: ['lunch', 'dinner'] },
  { id: 'chicken-rice', src: '/images/meal-chicken.jpg', label: 'Κοτόπουλο + ρύζι', detail: '150 g ωμό + 150 g βρασμένο', items: [{ foodId: 'chicken-raw', grams: 150 }, { foodId: 'rice', grams: 150 }], slots: ['dinner'], hasUnknown: true },
  { id: 'chicken-potato', src: '/images/meal-chicken.jpg', label: 'Κοτόπουλο + πατάτα', detail: '150 g ωμό + 150 g βρασμένη', items: [{ foodId: 'chicken-raw', grams: 150 }, { foodId: 'potato', grams: 150 }], slots: ['dinner'], hasUnknown: true },
  { id: 'eggs-feta', src: '/images/meal-eggs.jpg', label: 'Ασπράδια & φέτα', detail: '150 g + 40 g', items: [{ foodId: 'egg-white', grams: 150 }, { foodId: 'feta', grams: 40 }], slots: ['dinner', 'pre'] },
];

function slotIcon(meal: Meal) {
  switch (getMealSlotKind(meal)) {
    case 'pre': return <Dumbbell size={17} />;
    case 'lunch': return <Utensils size={17} />;
    case 'snack': return <Cookie size={17} />;
    case 'dinner': return <Moon size={17} />;
    default: return <Utensils size={17} />;
  }
}

export default function DayMealsCard({ date, water, waterGoal }: DayMealsCardProps) {
  const { todayDate } = useApp();
  const { plan, dayState, refresh } = useMealPlan(date);
  const [openSlotId, setOpenSlotId] = useState<string | null>(null);
  const [slotFeedback, setSlotFeedback] = useState<Record<string, string>>({});
  const [lastPreset, setLastPreset] = useState<{
    label: string; mealId: string; mealTitle: string;
    prevMeals: Meal[]; prevEaten: Record<string, boolean>;
  } | null>(null);

  useEffect(() => {
    const sync = () => refresh();
    window.addEventListener(FOOD_USAGE_EVENT, sync);
    window.addEventListener(MEAL_PLAN_EVENT, sync);
    return () => {
      window.removeEventListener(FOOD_USAGE_EVENT, sync);
      window.removeEventListener(MEAL_PLAN_EVENT, sync);
    };
  }, [refresh]);

  useEffect(() => {
    setLastPreset(null);
    setSlotFeedback({});
    setOpenSlotId(null);
  }, [date]);

  const isToday = date === todayDate;
  const { meals, eaten, templateId, freeText } = dayState;
  const targets = getMealTargets(date, templateId);
  const eatenTotal = eatenMacros(meals, eaten, plan.foods);
  const eatenCount = meals.filter((m) => eaten[m.id]).length;
  const hasLegacyFreeText = freeText.trim().length > 0;
  const hasSlotFreeText = meals.some((m) => eaten[m.id] && (m.freeText ?? '').trim().length > 0);
  const hasUnknownText = hasLegacyFreeText || hasSlotFreeText;
  // Legacy day-level text (saved before per-slot text existed) still counts
  // as one meal when nothing structured is marked eaten.
  const legacyTextCounted = hasLegacyFreeText && eatenCount === 0;
  const displayMealCount = eatenCount + (legacyTextCounted ? 1 : 0);
  const displayMealTotal = Math.max(meals.length, displayMealCount, 1);
  const hasStructuredMacros = eatenTotal.kcal > 0 || eatenTotal.protein > 0;

  // Keep the day's stored totals in step automatically: logging food is
  // enough, Maria never has to press a separate "sync totals" button.
  const syncTotals = (nextMeals: Meal[], nextEaten: Record<string, boolean>) => {
    const totals = eatenMacros(nextMeals, nextEaten, plan.foods);
    setSyncedTotals(date, {
      kcal: Math.round(totals.kcal),
      protein: Math.round(totals.protein * 10) / 10,
    });
  };

  const commitMeals = (nextMeals: Meal[], nextEaten: Record<string, boolean>) => {
    saveDayMeals(date, nextMeals);
    for (const meal of nextMeals) {
      if (!!nextEaten[meal.id] !== !!eaten[meal.id]) {
        setMealEaten(date, meal.id, !!nextEaten[meal.id]);
      }
    }
    syncTotals(nextMeals, nextEaten);
    refresh();
  };

  const handlePresetInSlot = (
    preset: (typeof ONE_TAP_PRESETS)[number],
    mealIndex: number,
  ) => {
    const meal = meals[mealIndex];
    if (!meal) return;
    let nextMeals = meals;
    for (const it of preset.items) {
      nextMeals = addOrIncrementMealItem(nextMeals, mealIndex, it.foodId, it.grams);
    }
    const nextEaten = { ...eaten, [meal.id]: true };
    setLastPreset({
      label: preset.label,
      mealId: meal.id,
      mealTitle: meal.title,
      prevMeals: meals,
      prevEaten: { ...eaten },
    });
    commitMeals(nextMeals, nextEaten);
    recordFoodUsage(preset.items.map((it) => it.foodId));
  };

  const undoLastPreset = () => {
    if (!lastPreset) return;
    commitMeals(lastPreset.prevMeals, lastPreset.prevEaten);
    setLastPreset(null);
  };

  const removeItem = (mealIndex: number, foodId: string) => {
    const meal = meals[mealIndex];
    if (!meal) return;
    const nextMeals = removeMealItem(meals, mealIndex, foodId);
    const nextEaten = { ...eaten };
    const stillHasContent =
      nextMeals[mealIndex].items.length > 0 ||
      (nextMeals[mealIndex].freeText ?? '').trim().length > 0;
    if (!stillHasContent) nextEaten[meal.id] = false;
    commitMeals(nextMeals, nextEaten);
  };

  const handleSlotTextChange = (mealIndex: number, value: string) => {
    const meal = meals[mealIndex];
    if (!meal) return;
    const nextMeals = meals.map((m, i) => (i === mealIndex ? { ...m, freeText: value } : m));
    const nextEaten = { ...eaten };
    // Writing what she ate in a slot marks that slot as eaten; clearing the
    // text unmarks it again when no structured items remain.
    nextEaten[meal.id] = value.trim().length > 0 || meal.items.length > 0;
    setSlotFeedback((prev) => ({ ...prev, [meal.id]: '' }));
    commitMeals(nextMeals, nextEaten);
  };

  const convertSlotText = (mealIndex: number) => {
    const meal = meals[mealIndex];
    const text = (meal?.freeText ?? '').trim();
    if (!meal || !text) return;
    const { matched, unmatched } = parseFreeMealTextOffline(text, plan.foods);
    if (matched.length === 0) {
      setSlotFeedback((prev) => ({
        ...prev,
        [meal.id]: 'Το κείμενο έμεινε αποθηκευμένο όπως είναι.',
      }));
      return;
    }
    let nextMeals = meals;
    for (const m of matched) {
      nextMeals = addOrIncrementMealItem(nextMeals, mealIndex, m.foodId, m.grams);
    }
    // Matched foods are now structured items; only the unmatched remainder
    // stays as text so nothing is double-counted as unknown.
    nextMeals = nextMeals.map((m, i) =>
      i === mealIndex ? { ...m, freeText: unmatched.join(', ') } : m,
    );
    const nextEaten = { ...eaten, [meal.id]: true };
    commitMeals(nextMeals, nextEaten);
    recordFoodUsage(matched.map((m) => m.foodId));
    setSlotFeedback((prev) => ({
      ...prev,
      [meal.id]:
        unmatched.length > 0
          ? `✓ Προστέθηκαν ${matched.length} τρόφιμα. Μένουν ως κείμενο: ${unmatched.join(', ')}`
          : `✓ Προστέθηκαν ${matched.length} τρόφιμα.`,
    }));
  };

  const totalTile = (
    icon: React.ReactNode, label: string, value: string, sub: string, pct: number,
  ) => (
    <div className="min-w-0 rounded-3xl border border-primary-300/25 bg-gradient-to-b from-[#3a0530]/90 to-[#24021d]/95 px-3 py-3 shadow-[0_0_16px_rgba(247,37,133,0.18)]">
      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary-200">
        {icon} {label}
      </div>
      <div className="mt-1 text-2xl font-extrabold leading-none text-white tabular-nums">{value}</div>
      <div className="mt-1 break-words text-[11px] font-semibold text-primary-200/70 tabular-nums">{sub}</div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-primary-950/60 ring-1 ring-primary-300/20">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary-300 to-primary-500 shadow-[0_0_8px_rgba(247,37,133,0.8)] transition-all duration-500"
          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
        />
      </div>
    </div>
  );

  const macroValue = (amount: number, suffix: string) =>
    hasStructuredMacros ? `${formatAmount(amount)}${suffix}` : hasUnknownText ? '—' : `0${suffix}`;
  const macroSub = (target: number, unit: string) => {
    if (!hasStructuredMacros && hasUnknownText) return 'κείμενο, άγνωστα';
    return `από ${formatAmount(target)} ${unit}${hasUnknownText ? ' · +κείμενο' : ''}`;
  };

  return (
    <div className="neon-panel min-w-0 space-y-4 p-4 animate-slide-up">
      {/* Totals, clear at a glance */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="min-w-0 text-base font-extrabold text-white">
          {isToday ? 'Τι έφαγα σήμερα' : 'Τι έφαγα'}
        </h2>
        <span className="shrink-0 rounded-full border border-primary-300/40 bg-primary-500/15 px-3 py-1 text-xs font-extrabold text-primary-100 tabular-nums">
          {displayMealCount}/{displayMealTotal} γεύματα
        </span>
      </div>
      <div className={`grid min-w-0 gap-2 [&>*]:min-w-0 ${water !== undefined ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {totalTile(
          <Flame size={13} />, 'Θερμίδες',
          macroValue(eatenTotal.kcal, ''),
          macroSub(targets.kcal, 'kcal'),
          targets.kcal > 0 ? (eatenTotal.kcal / targets.kcal) * 100 : 0,
        )}
        {totalTile(
          <Beef size={13} />, 'Πρωτεΐνη',
          macroValue(eatenTotal.protein, 'g'),
          macroSub(targets.protein, 'g'),
          targets.protein > 0 ? (eatenTotal.protein / targets.protein) * 100 : 0,
        )}
        {water !== undefined && totalTile(
          <Droplets size={13} />, 'Νερό',
          `${water.toLocaleString('el-GR', { maximumFractionDigits: 2 })} L`,
          waterGoal ? `από ${waterGoal.toLocaleString('el-GR')} L` : '',
          waterGoal ? (water / waterGoal) * 100 : 0,
        )}
      </div>

      {/* Meal slots: tap a slot, get her foods + free text for that slot */}
      <div className="space-y-2.5">
        <p className="neon-section-label">
          <Utensils size={14} /> Γεύματα · πάτα για επιλογές
        </p>
        {meals.map((meal, mealIndex) => {
          const open = openSlotId === meal.id;
          const isEaten = !!eaten[meal.id];
          const macros = mealMacros(meal, plan.foods);
          const slotText = meal.freeText ?? '';
          const hasContent = meal.items.length > 0 || slotText.trim().length > 0;
          const slotKind = getMealSlotKind(meal);
          // Foods that belong to this slot first, the rest still one tap away.
          const dinnerFirst = ['salmon', 'chicken-rice', 'chicken-potato', 'eggs-feta'];
          const orderedPresets = slotKind === 'dinner'
            ? [
                ...dinnerFirst.flatMap((id) => ONE_TAP_PRESETS.filter((p) => p.id === id)),
                ...ONE_TAP_PRESETS.filter((p) => !dinnerFirst.includes(p.id)),
              ]
            : [
                ...ONE_TAP_PRESETS.filter((p) => p.slots.includes(slotKind)),
                ...ONE_TAP_PRESETS.filter((p) => !p.slots.includes(slotKind)),
              ];
          return (
            <div
              key={meal.id}
              className={`neon-inner min-w-0 overflow-hidden ${open ? 'border-primary-300/50 shadow-[0_0_18px_rgba(247,37,133,0.3)]' : ''}`}
            >
              <button
                type="button"
                onClick={() => setOpenSlotId(open ? null : meal.id)}
                aria-expanded={open}
                aria-label={`${meal.title}, επιλογές και κείμενο`}
                className="flex w-full min-w-0 items-center gap-3 px-3.5 py-3 text-left active:bg-primary-500/10"
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border text-primary-100 ${
                    isEaten && hasContent
                      ? 'border-primary-200/80 bg-gradient-to-br from-[#FF4FA3] to-[#B5179E] shadow-[0_0_14px_rgba(247,37,133,0.65)]'
                      : 'border-primary-300/30 bg-primary-500/12'
                  }`}
                >
                  {isEaten && hasContent ? <Check size={18} strokeWidth={3} /> : slotIcon(meal)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-extrabold leading-tight text-white">
                    {meal.title}
                  </span>
                  <span className="mt-0.5 block break-words text-[11px] font-semibold text-primary-200/75 tabular-nums">
                    {hasContent
                      ? [
                          meal.items.length > 0
                            ? `${meal.items.length} τρόφιμα`
                            : null,
                          slotText.trim() ? 'κείμενο' : null,
                          macros.kcal > 0
                            ? `${formatAmount(macros.kcal)} kcal · ${formatAmount(macros.protein)}g πρωτ.`
                            : 'kcal άγνωστα',
                        ].filter(Boolean).join(' · ')
                      : 'Επιλογές ή γράψε τι έφαγες'}
                  </span>
                </span>
                <ChevronDown
                  size={17}
                  className={`shrink-0 text-primary-300 transition-transform ${open ? 'rotate-180' : ''}`}
                />
              </button>

              {open && (
                <div className="min-w-0 space-y-3.5 border-t border-primary-300/20 px-3.5 pb-3.5 pt-3 animate-fade-in">
                  {/* What is already logged in this slot */}
                  {hasContent && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-primary-200">
                        Καταγραμμένα εδώ
                      </p>
                      {meal.items.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {meal.items.map((item) => (
                            <span
                              key={item.foodId}
                              className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary-300/30 bg-primary-500/12 py-1 pl-2.5 pr-1 text-xs font-semibold text-primary-50"
                            >
                              <span className="min-w-0 break-words">
                                {foodName(plan.foods, item.foodId)} {formatAmount(item.grams)}g
                              </span>
                              <button
                                type="button"
                                onClick={() => removeItem(mealIndex, item.foodId)}
                                aria-label={`Αφαίρεση ${foodName(plan.foods, item.foodId)} από ${meal.title}`}
                                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-500/30 text-primary-100 active:scale-90"
                              >
                                <X size={11} />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                      {slotText.trim() && (
                        <p className="whitespace-pre-wrap break-words rounded-2xl border border-primary-300/20 bg-primary-500/10 px-3 py-2 text-sm font-semibold text-white">
                          {slotText.trim()}
                        </p>
                      )}
                    </div>
                  )}

                  {/* One-tap options for this slot */}
                  <div>
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-primary-200">
                      {slotKind === 'dinner' ? 'Προτάσεις δείπνου · 1 πάτημα = καταγραφή εδώ' : 'Τα δικά μου · 1 πάτημα = καταγραφή εδώ'}
                    </p>
                    {slotKind === 'dinner' && (
                      <p className="mb-2.5 text-xs font-semibold text-primary-200/75">Σολομός, κοτόπουλο με ρύζι ή πατάτα, ασπράδια &amp; φέτα, πρώτα στη λίστα.</p>
                    )}
                    <div className="grid grid-cols-2 gap-2.5 min-w-0 [&>*]:min-w-0">
                      {orderedPresets.map((preset) => {
                        const presetMacros = preset.items.reduce(
                          (acc, it) => {
                            const m = itemMacros(it, plan.foods);
                            return { kcal: acc.kcal + m.kcal, protein: acc.protein + m.protein };
                          },
                          { kcal: 0, protein: 0 },
                        );
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handlePresetInSlot(preset, mealIndex)}
                            aria-label={`Καταγραφή ${preset.label} ${preset.detail} στο ${meal.title}`}
                            className="group relative min-w-0 overflow-hidden rounded-3xl border border-primary-300/35 text-left shadow-[0_0_18px_rgba(247,37,133,0.25)] transition-transform active:scale-[0.97]"
                          >
                            <img src={preset.src} alt="" loading="lazy" className="h-24 w-full object-cover" />
                            <span className="absolute inset-0 bg-gradient-to-t from-[#24021d] via-[#4a0440]/35 to-transparent" />
                            <span className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-primary-500 text-white shadow-[0_0_14px_rgba(247,37,133,0.9)]">
                              <Plus size={17} strokeWidth={3} />
                            </span>
                            <span className="absolute inset-x-0 bottom-0 min-w-0 px-3 pb-2.5">
                              <span className="block break-words text-sm font-extrabold leading-tight text-white">
                                {preset.label}
                              </span>
                              <span className="block break-words text-[11px] font-semibold text-primary-200 tabular-nums">
                                {preset.detail}
                                {presetMacros.kcal > 0
                                  ? ` · ${Math.round(presetMacros.kcal)} kcal · ${Math.round(presetMacros.protein)}g πρωτ.${preset.hasUnknown ? ' + άγνωστα' : ''}`
                                  : ' · kcal άγνωστα'}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {lastPreset?.mealId === meal.id && (
                      <div className="mt-2.5 flex min-w-0 items-center justify-between gap-2 rounded-2xl border border-primary-400/50 bg-primary-500/20 px-3.5 py-2.5 shadow-[0_0_14px_rgba(247,37,133,0.3)] animate-fade-in">
                        <span className="flex min-w-0 items-center gap-1.5 text-sm font-bold text-white">
                          <Check size={16} className="shrink-0 text-primary-300" />
                          <span className="break-words">
                            Καταχωρήθηκε: {lastPreset.label} · {lastPreset.mealTitle}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={undoLastPreset}
                          className="flex shrink-0 items-center gap-1 text-xs font-bold text-primary-100 underline underline-offset-2 active:scale-95"
                        >
                          <Undo2 size={13} /> Αναίρεση
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Free text for this exact slot */}
                  <div>
                    <label
                      htmlFor={`meal-text-${meal.id}`}
                      className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-primary-200"
                    >
                      <PencilLine size={13} className="text-primary-300" />
                      Ή γράψε τι έφαγες
                    </label>
                    <textarea
                      id={`meal-text-${meal.id}`}
                      value={slotText}
                      onChange={(e) => handleSlotTextChange(mealIndex, e.target.value)}
                      placeholder="π.χ. τοστ με γαλοπούλα και μπανάνα…"
                      aria-label={`Γράψε τι έφαγες, ${meal.title}`}
                      rows={2}
                      className="neon-input resize-y"
                    />
                    <div className="mt-2 flex min-w-0 items-center justify-between gap-2">
                      <span className="min-w-0 break-words text-[11px] font-semibold text-primary-200/70">
                        Αποθηκεύεται αυτόματα σε αυτό το γεύμα.
                      </span>
                      <button
                        type="button"
                        onClick={() => convertSlotText(mealIndex)}
                        disabled={!slotText.trim()}
                        className="neon-pill-on shrink-0 rounded-full px-3.5 py-1.5 text-xs disabled:opacity-40"
                      >
                        Μετατροπή σε τρόφιμα
                      </button>
                    </div>
                    {slotFeedback[meal.id] && (
                      <p className="mt-2 break-words text-xs font-semibold text-primary-100">
                        {slotFeedback[meal.id]}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Legacy day-level text from before per-slot text: kept visible and
          editable, never silently dropped. */}
      {hasLegacyFreeText && (
        <div className="neon-inner min-w-0 px-3.5 py-3">
          <p className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-primary-200">
            <PencilLine size={13} className="text-primary-300" /> Κείμενο ημέρας
          </p>
          <textarea
            value={freeText}
            onChange={(e) => {
              setDayMealFreeText(date, e.target.value);
              refresh();
            }}
            aria-label="Κείμενο φαγητού ημέρας"
            rows={2}
            className="neon-input resize-y"
          />
          <p className="mt-1.5 text-[11px] font-semibold text-primary-200/70">
            Παλιά καταγραφή χωρίς γεύμα. Μπορείς να την αφήσεις ή να την καθαρίσεις.
          </p>
        </div>
      )}
    </div>
  );
}
