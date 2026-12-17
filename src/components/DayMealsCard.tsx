import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Droplets, Flame, Beef, PencilLine, Plus, Settings2, Undo2, X } from 'lucide-react';
import MealEditor from '@/components/MealEditor';
import { useApp } from '@/context/AppContext';
import { useMealPlan } from '@/hooks/useMealPlan';
import type { Meal } from '@/types';
import { parseFreeMealTextOffline } from '@/services/mealTextParser';
import {
  FOOD_USAGE_EVENT,
  MEAL_PLAN_EVENT,
  addOrIncrementMealItem,
  appendNewMeal,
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

// Maria's own foods, one tap = logged. Quantities are hers: chicken 150 g
// raw, rice 150 g cooked, potato 150 g cooked. Kcal/protein come from her
// food database; chicken-raw has no database values yet, so it is labeled
// unknown instead of inventing numbers.
const ONE_TAP_PRESETS: {
  id: string; src: string; label: string; detail: string;
  items: { foodId: string; grams: number }[]; slot: string;
}[] = [
  { id: 'protein', src: '/images/meal-shake.jpg', label: 'Η πρωτεΐνη μου', detail: '30 g', items: [{ foodId: 'protein-powder', grams: 30 }], slot: 'snack' },
  { id: 'yogurt', src: '/images/meal-yogurt.jpg', label: 'Το γιαούρτι μου', detail: '200 g', items: [{ foodId: 'yogurt', grams: 200 }], slot: 'snack' },
  { id: 'chicken-raw', src: '/images/meal-chicken.jpg', label: 'Κοτόπουλο ωμό', detail: '150 g', items: [{ foodId: 'chicken-raw', grams: 150 }], slot: 'lunch' },
  { id: 'rice', src: '/images/meal-chicken.jpg', label: 'Ρύζι βρασμένο', detail: '150 g', items: [{ foodId: 'rice', grams: 150 }], slot: 'lunch' },
  { id: 'potato', src: '/images/meal-salmon.jpg', label: 'Πατάτα βρασμένη', detail: '150 g', items: [{ foodId: 'potato', grams: 150 }], slot: 'lunch' },
  { id: 'salmon', src: '/images/meal-salmon.jpg', label: 'Σολομός', detail: '150 g', items: [{ foodId: 'salmon', grams: 150 }], slot: 'lunch' },
  { id: 'eggs-feta', src: '/images/meal-eggs.jpg', label: 'Ασπράδια & φέτα', detail: '150 g + 40 g', items: [{ foodId: 'egg-white', grams: 150 }, { foodId: 'feta', grams: 40 }], slot: 'dinner' },
];

export default function DayMealsCard({ date, water, waterGoal }: DayMealsCardProps) {
  const { todayDate } = useApp();
  const { plan, dayState, refresh } = useMealPlan(date);
  const [editing, setEditing] = useState(false);
  const [textOpen, setTextOpen] = useState(false);
  const [textFeedback, setTextFeedback] = useState<string | null>(null);
  const [lastPreset, setLastPreset] = useState<{
    label: string; prevMeals: Meal[]; prevEaten: Record<string, boolean>;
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

  useEffect(() => { setLastPreset(null); setTextFeedback(null); setTextOpen(false); }, [date]);

  const isToday = date === todayDate;
  const { meals, eaten, templateId, freeText } = dayState;
  const targets = getMealTargets(date, templateId);
  const eatenTotal = eatenMacros(meals, eaten, plan.foods);
  const eatenCount = meals.filter((m) => eaten[m.id]).length;
  const hasFreeText = freeText.trim().length > 0;
  const textMealCounted = hasFreeText && eatenCount === 0;
  const displayMealCount = eatenCount + (textMealCounted ? 1 : 0);
  const displayMealTotal = Math.max(meals.length, displayMealCount, 1);
  const loggedMeals = meals.filter((m) => eaten[m.id] || m.items.length > 0);

  // Keep the day's stored totals in step automatically: logging food is
  // enough, Maria never has to press a separate "sync totals" button.
  const syncTotals = (nextMeals: Meal[], nextEaten: Record<string, boolean>) => {
    const totals = eatenMacros(nextMeals, nextEaten, plan.foods);
    setSyncedTotals(date, {
      kcal: Math.round(totals.kcal),
      protein: Math.round(totals.protein * 10) / 10,
    });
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
    const nextEaten = { ...eaten, [meals[idx].id]: true };
    setLastPreset({ label: preset.label, prevMeals: meals, prevEaten: { ...eaten } });
    saveDayMeals(date, nextMeals);
    if (!eaten[meals[idx].id]) setMealEaten(date, meals[idx].id, true);
    recordFoodUsage(preset.items.map((it) => it.foodId));
    syncTotals(nextMeals, nextEaten);
    refresh();
  };

  const undoLastPreset = () => {
    if (!lastPreset) return;
    saveDayMeals(date, lastPreset.prevMeals);
    for (const m of meals) {
      const was = !!lastPreset.prevEaten[m.id];
      if (!!eaten[m.id] !== was) setMealEaten(date, m.id, was);
    }
    syncTotals(lastPreset.prevMeals, lastPreset.prevEaten);
    setLastPreset(null);
    refresh();
  };

  const removeItem = (mealIndex: number, mealId: string, foodId: string) => {
    const nextMeals = removeMealItem(meals, mealIndex, foodId);
    const nextEaten = { ...eaten };
    saveDayMeals(date, nextMeals);
    if (nextMeals[mealIndex]?.items.length === 0 && eaten[mealId]) {
      setMealEaten(date, mealId, false);
      nextEaten[mealId] = false;
    }
    syncTotals(nextMeals, nextEaten);
    refresh();
  };

  const handleFreeTextChange = (value: string) => {
    setDayMealFreeText(date, value);
    setTextFeedback(null);
    refresh();
  };

  const convertFreeText = () => {
    if (!hasFreeText) return;
    const { matched, unmatched } = parseFreeMealTextOffline(freeText, plan.foods);
    if (matched.length === 0) {
      setTextFeedback('Το κείμενο έμεινε αποθηκευμένο όπως είναι.');
      return;
    }
    let nextMeals = [...meals];
    const nextEaten = { ...eaten };
    for (const m of matched) {
      let idx = m.slot ? nextMeals.findIndex((meal) => getMealSlotKind(meal) === m.slot) : -1;
      if (idx === -1) idx = nextMeals.findIndex((meal) => getMealSlotKind(meal) === 'lunch');
      if (idx === -1 && nextMeals.length > 0) idx = 0;
      if (idx === -1) {
        nextMeals = appendNewMeal(nextMeals, 'Γεύμα από κείμενο');
        idx = nextMeals.length - 1;
      }
      nextMeals = addOrIncrementMealItem(nextMeals, idx, m.foodId, m.grams);
      nextEaten[nextMeals[idx].id] = true;
    }
    saveDayMeals(date, nextMeals);
    for (const mealId of Object.keys(nextEaten)) {
      if (nextEaten[mealId] && !eaten[mealId]) setMealEaten(date, mealId, true);
    }
    recordFoodUsage(matched.map((m) => m.foodId));
    syncTotals(nextMeals, nextEaten);
    setTextFeedback(
      unmatched.length > 0
        ? `✓ Προστέθηκαν ${matched.length} τρόφιμα. Μένουν ως κείμενο: ${unmatched.join(', ')}`
        : `✓ Προστέθηκαν ${matched.length} τρόφιμα στα γεύματα.`,
    );
    refresh();
  };

  const totalTile = (
    icon: React.ReactNode, label: string, value: string, sub: string, pct: number,
  ) => (
    <div className="rounded-3xl border border-primary-300/25 bg-gradient-to-b from-[#3a0530]/90 to-[#24021d]/95 px-3 py-3 shadow-[0_0_16px_rgba(247,37,133,0.18)]">
      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary-200">
        {icon} {label}
      </div>
      <div className="mt-1 text-2xl font-extrabold leading-none text-white tabular-nums">{value}</div>
      <div className="mt-1 text-[11px] text-gray-400 tabular-nums">{sub}</div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary-300 to-primary-500 shadow-[0_0_8px_rgba(247,37,133,0.8)] transition-all duration-500"
          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
        />
      </div>
    </div>
  );

  return (
    <div className="card space-y-4 p-4 animate-slide-up">
      {/* Totals, clear at a glance */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-extrabold text-white">
          {isToday ? 'Τι έφαγα σήμερα' : 'Τι έφαγα'}
        </h2>
        <span className="rounded-full border border-primary-300/40 bg-primary-500/15 px-3 py-1 text-xs font-extrabold text-primary-100 tabular-nums">
          {displayMealCount}/{displayMealTotal} γεύματα
        </span>
      </div>
      <div className={`grid gap-2 ${water !== undefined ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {totalTile(
          <Flame size={13} />, 'Θερμίδες',
          textMealCounted ? '—' : `${formatAmount(eatenTotal.kcal)}`,
          textMealCounted ? 'κείμενο, άγνωστες' : `από ${formatAmount(targets.kcal)} kcal`,
          targets.kcal > 0 ? (eatenTotal.kcal / targets.kcal) * 100 : 0,
        )}
        {totalTile(
          <Beef size={13} />, 'Πρωτεΐνη',
          textMealCounted ? '—' : `${formatAmount(eatenTotal.protein)}g`,
          textMealCounted ? 'κείμενο, άγνωστη' : `από ${formatAmount(targets.protein)} g`,
          targets.protein > 0 ? (eatenTotal.protein / targets.protein) * 100 : 0,
        )}
        {water !== undefined && totalTile(
          <Droplets size={13} />, 'Νερό',
          `${water.toLocaleString('el-GR', { maximumFractionDigits: 2 })} L`,
          waterGoal ? `από ${waterGoal.toLocaleString('el-GR')} L` : '',
          waterGoal ? (water / waterGoal) * 100 : 0,
        )}
      </div>

      {/* One-tap photo presets: the primary way to log */}
      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-primary-200">
          Τα δικά μου · 1 πάτημα = καταγραφή
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          {ONE_TAP_PRESETS.map((preset) => {
            const macros = preset.items.reduce(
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
                onClick={() => handleOneTapPreset(preset)}
                aria-label={`Καταγραφή ${preset.label} ${preset.detail}`}
                className="group relative overflow-hidden rounded-3xl border border-primary-300/35 text-left shadow-[0_0_18px_rgba(247,37,133,0.25)] transition-transform active:scale-[0.97]"
              >
                <img src={preset.src} alt="" loading="lazy" className="h-28 w-full object-cover" />
                <span className="absolute inset-0 bg-gradient-to-t from-[#24021d] via-[#4a0440]/35 to-transparent" />
                <span className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-primary-500 text-white shadow-[0_0_14px_rgba(247,37,133,0.9)]">
                  <Plus size={17} strokeWidth={3} />
                </span>
                <span className="absolute inset-x-0 bottom-0 px-3 pb-2.5">
                  <span className="block text-sm font-extrabold leading-tight text-white">{preset.label}</span>
                  <span className="block text-[11px] font-semibold text-primary-200 tabular-nums">
                    {preset.detail}
                    {macros.kcal > 0
                      ? ` · ${Math.round(macros.kcal)} kcal · ${Math.round(macros.protein)}g πρωτ.`
                      : ' · kcal άγνωστα'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        {lastPreset && (
          <div className="mt-2.5 flex items-center justify-between rounded-2xl border border-primary-400/50 bg-primary-500/20 px-3.5 py-2.5 shadow-[0_0_14px_rgba(247,37,133,0.3)] animate-fade-in">
            <span className="flex items-center gap-1.5 text-sm font-bold text-white">
              <Check size={16} className="text-primary-300" /> Καταχωρήθηκε: {lastPreset.label}
            </span>
            <button
              type="button"
              onClick={undoLastPreset}
              className="flex items-center gap-1 text-xs font-bold text-primary-100 underline underline-offset-2 active:scale-95"
            >
              <Undo2 size={13} /> Αναίρεση
            </button>
          </div>
        )}
      </div>

      {/* Today's logged meals, simple list */}
      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-primary-200">
          Καταγραμμένα
        </p>
        {loggedMeals.length === 0 && !hasFreeText ? (
          <p className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3 text-sm text-gray-400">
            Τίποτα ακόμη. Πάτα ένα φαγητό από πάνω και τελείωσες.
          </p>
        ) : (
          <div className="space-y-2">
            {loggedMeals.map((meal) => {
              const mi = meals.indexOf(meal);
              const macros = mealMacros(meal, plan.foods);
              return (
                <div
                  key={meal.id}
                  className="rounded-2xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-white">{meal.title}</span>
                    <span className="text-[11px] text-gray-400 tabular-nums">
                      {macros.kcal > 0
                        ? `${formatAmount(macros.kcal)} kcal · ${formatAmount(macros.protein)}g πρωτ.`
                        : 'kcal άγνωστα'}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {meal.items.map((item) => (
                      <span
                        key={item.foodId}
                        className="inline-flex items-center gap-1.5 rounded-full border border-primary-300/30 bg-primary-500/12 py-1 pl-2.5 pr-1 text-xs font-semibold text-primary-50"
                      >
                        {foodName(plan.foods, item.foodId)} {formatAmount(item.grams)}g
                        <button
                          type="button"
                          onClick={() => removeItem(mi, meal.id, item.foodId)}
                          aria-label={`Αφαίρεση ${foodName(plan.foods, item.foodId)}`}
                          className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-gray-300 active:scale-90"
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
            {hasFreeText && (
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary-200">Κείμενο</span>
                <p className="mt-0.5 whitespace-pre-wrap text-sm text-gray-100">{freeText.trim()}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Secondary: free-text add */}
      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03]">
        <button
          type="button"
          onClick={() => setTextOpen((v) => !v)}
          aria-expanded={textOpen}
          className="flex w-full items-center justify-between px-3.5 py-3 text-left active:bg-white/[0.04]"
        >
          <span className="flex items-center gap-2 text-sm font-bold text-gray-100">
            <PencilLine size={15} className="text-primary-300" /> Άλλο φαγητό, γράψε το
          </span>
          <ChevronDown size={16} className={`text-primary-300 transition-transform ${textOpen ? 'rotate-180' : ''}`} />
        </button>
        {textOpen && (
          <div className="space-y-2.5 border-t border-white/[0.06] px-3.5 pb-3.5 pt-3 animate-fade-in">
            <textarea
              value={freeText}
              onChange={(e) => handleFreeTextChange(e.target.value)}
              placeholder="π.χ. τοστ με γαλοπούλα, μπανάνα, κοτόπουλο με ρύζι…"
              aria-label="Ελεύθερο κείμενο φαγητού"
              rows={3}
              className="w-full resize-y rounded-2xl border border-white/10 bg-base-700/70 p-3 text-sm text-gray-100 placeholder-gray-500 focus:border-primary-400/50 focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-gray-400">Αποθηκεύεται αυτόματα.</span>
              <button
                type="button"
                onClick={convertFreeText}
                disabled={!hasFreeText}
                className="rounded-full border border-primary-300/40 bg-primary-500/20 px-3.5 py-1.5 text-xs font-bold text-primary-100 disabled:opacity-40 active:scale-95"
              >
                Μετατροπή σε γεύματα
              </button>
            </div>
            {textFeedback && <p className="text-xs font-semibold text-primary-100">{textFeedback}</p>}
          </div>
        )}
      </div>

      {/* Advanced editor stays available, out of the primary flow */}
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="mx-auto flex items-center gap-1.5 py-1 text-[11px] font-semibold text-gray-500 active:text-gray-300"
      >
        <Settings2 size={12} /> Περισσότερα (πρότυπα &amp; επεξεργασία)
      </button>
      {editing && typeof document !== 'undefined' && createPortal(
        <MealEditor
          date={date}
          templateId={templateId}
          initialMeals={meals}
          foods={plan.foods}
          onChanged={refresh}
          onClose={() => setEditing(false)}
        />,
        document.body,
      )}
    </div>
  );
}
