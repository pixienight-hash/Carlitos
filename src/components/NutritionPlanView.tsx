import { useState } from 'react';
import { ChevronDown, Minus, Plus, RefreshCw, Utensils, X } from 'lucide-react';
import FoodSheet from '@/components/FoodSheet';
import DayMealsCard from '@/components/DayMealsCard';
import MacroBar from '@/components/MacroBar';
import { sortPresetsByFrequency } from '@/data/mealPresets';
import { useApp } from '@/context/AppContext';
import { useMealPlan } from '@/hooks/useMealPlan';
import type { Meal, MealTemplateId } from '@/types';
import {
  TEMPLATE_IDS,
  addOrIncrementMealItem,
  foodName,
  formatAmount,
  getFoodUsageCounts,
  getMealSlotKind,
  getMealTargets,
  itemMacros,
  mealMacros,
  removeMealItem,
  resetTemplate,
  saveTemplateMealsOnly,
  sumMacros,
  updateMealItemGrams,
} from '@/services/mealPlan';

function mealPhoto(title: string): string {
  const t = title.toLowerCase();
  if (t.includes('βραδ') || t.includes('δείπν')) return '/images/foods/salmon.jpg';
  if (t.includes('επιδόρπ') || t.includes('σνακ')) return '/images/foods/yogurt.jpg';
  if (t.includes('πριν')) return '/images/foods/eggs.jpg';
  if (t.includes('μετά') || t.includes('μεσημ')) return '/images/foods/chicken-rice.jpg';
  return '/images/foods/protein-shake.jpg';
}

// Plan > Διατροφή: the template meals themselves are the editor. Tap a
// meal card and it opens inline with her one-tap foods, +/- grams and
// remove; every change saves immediately and totals update. No separate
// old editor screen, no save-scope question, and editing the template
// never wipes today's logged meals.
export default function NutritionPlanView() {
  const { todayDate: today, todayEntry } = useApp();
  const { plan, refresh } = useMealPlan(today);
  const [templateId, setTemplateId] = useState<MealTemplateId>('training');
  const [openMealId, setOpenMealId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [foodsOpen, setFoodsOpen] = useState(false);

  const template = plan.templates[templateId];
  const totals = sumMacros(template.meals.map((m) => mealMacros(m, plan.foods)));
  const targets = getMealTargets(today, templateId);

  const commit = (nextMeals: Meal[]) => {
    saveTemplateMealsOnly(templateId, nextMeals);
    refresh();
  };

  const selectTemplate = (id: MealTemplateId) => {
    setTemplateId(id);
    setConfirmReset(false);
    setOpenMealId(null);
  };

  const handleReset = () => {
    resetTemplate(templateId);
    setConfirmReset(false);
    refresh();
  };

  return (
    <div className="min-w-0 space-y-6">
      {/* The one meal-recording place for today */}
      <DayMealsCard date={today} water={todayEntry.water} waterGoal={todayEntry.waterGoal} />
      <div className="min-w-0 space-y-3">
        <span className="label-sm block">ΓΕΥΜΑΤΑ ΠΛΑΝΟΥ · ΠΑΤΑ ΓΕΥΜΑ ΓΙΑ ΑΛΛΑΓΕΣ</span>
        <div className="neon-inner grid grid-cols-2 gap-1.5 p-1.5">
          {TEMPLATE_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => selectTemplate(id)}
              aria-pressed={templateId === id}
              className={`h-11 rounded-2xl text-sm font-extrabold transition-all duration-200 active:scale-[0.97] ${templateId === id ? 'neon-pill-on' : 'text-primary-100/70'}`}
            >
              {plan.templates[id].name}
            </button>
          ))}
        </div>

        <div className="neon-panel min-w-0 space-y-3 p-3.5">
          <MacroBar label="Θερμίδες" unit="kcal" value={totals.kcal} target={targets.kcal} colorClass="bg-primary-400" />
          <MacroBar label="Πρωτεΐνη" unit="g" value={totals.protein} target={targets.protein} colorClass="bg-primary-300" />
          <p className="text-[11px] font-semibold text-primary-200/70">
            Οι αλλαγές αποθηκεύονται αμέσως στο πλάνο και δεν σβήνουν ό,τι έχεις καταγράψει σήμερα.
          </p>
        </div>

        {template.meals.length === 0 ? (
          <div className="neon-panel space-y-2 p-3.5 text-center">
            <Utensils size={20} className="mx-auto text-primary-200/60" />
            <p className="text-xs text-primary-100/85">Αυτό το πλάνο δεν έχει γεύματα.</p>
          </div>
        ) : (
          <div className="min-w-0 space-y-2.5">
            {template.meals.map((meal, mealIndex) => {
              const macros = mealMacros(meal, plan.foods);
              const open = openMealId === meal.id;
              const slotKind = getMealSlotKind(meal);
              const orderedPresets = sortPresetsByFrequency(getFoodUsageCounts(), slotKind);
              return (
                <div key={meal.id} className={`neon-panel min-w-0 overflow-hidden ${open ? 'border-primary-300/50 shadow-[0_0_18px_rgba(247,37,133,0.3)]' : ''}`}>
                  <button
                    type="button"
                    onClick={() => setOpenMealId(open ? null : meal.id)}
                    aria-expanded={open}
                    aria-label={`${meal.title}, άνοιγμα για αλλαγές`}
                    className="relative block h-24 w-full min-w-0 text-left"
                  >
                    <img src={mealPhoto(meal.title)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                    <span className="photo-hero-shade" />
                    <span className="relative flex h-full min-w-0 items-end justify-between gap-3 p-3">
                      <span className="min-w-0">
                        <span className="block break-words text-lg font-extrabold leading-tight text-white">{meal.title}</span>
                        <span className="mt-0.5 block text-[11px] font-semibold text-primary-200/85">
                          {meal.items.length > 0 ? `${meal.items.length} τρόφιμα · πάτα για αλλαγές` : 'Πάτα και πρόσθεσε τρόφιμα'}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span className="rounded-full border border-primary-300/50 bg-black/45 px-3 py-1.5 text-xs font-extrabold text-white tabular-nums backdrop-blur">
                          {formatAmount(macros.kcal)} kcal · {formatAmount(macros.protein)}g
                        </span>
                        <ChevronDown size={17} className={`text-primary-200 transition-transform ${open ? 'rotate-180' : ''}`} />
                      </span>
                    </span>
                  </button>

                  {open && (
                    <div className="min-w-0 space-y-2.5 border-t border-primary-300/20 p-3 animate-fade-in">
                      {meal.items.length > 0 ? (
                        <div className="space-y-2">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-primary-200">Στο πλάνο</p>
                          {meal.items.map((item) => {
                            const m = itemMacros(item, plan.foods);
                            const name = foodName(plan.foods, item.foodId);
                            return (
                              <div key={item.foodId} className="flex min-w-0 items-center gap-2 rounded-2xl border border-primary-300/25 bg-primary-500/10 px-3 py-2">
                                <div className="min-w-0 flex-1">
                                  <p className="break-words text-sm font-bold text-white">{name}</p>
                                  <p className="text-[11px] font-semibold text-primary-200/75 tabular-nums">
                                    {m.kcal > 0 ? `${formatAmount(m.kcal)} kcal · ${formatAmount(m.protein)}g πρωτ.` : 'kcal άγνωστα'}
                                  </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={item.grams <= 10}
                                    onClick={() => commit(updateMealItemGrams(template.meals, mealIndex, item.foodId, Math.max(10, item.grams - 10)))}
                                    aria-label={`Μείωση ${name} κατά 10 γραμμάρια`}
                                    className="neon-stepper !h-9 !w-9 disabled:opacity-35"
                                  >
                                    <Minus size={14} />
                                  </button>
                                  <span className="w-11 shrink-0 text-center text-sm font-extrabold text-white tabular-nums">{formatAmount(item.grams)}g</span>
                                  <button
                                    type="button"
                                    onClick={() => commit(updateMealItemGrams(template.meals, mealIndex, item.foodId, item.grams + 10))}
                                    aria-label={`Αύξηση ${name} κατά 10 γραμμάρια`}
                                    className="neon-stepper"
                                  >
                                    <Plus size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => commit(removeMealItem(template.meals, mealIndex, item.foodId))}
                                    aria-label={`Αφαίρεση ${name} από ${meal.title}`}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-500/25 text-primary-100 active:scale-90"
                                  >
                                    <X size={14} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs font-semibold text-primary-200/75">
                          Κανένα τρόφιμο στο πλάνο. Πρόσθεσε με ένα πάτημα από κάτω.
                        </p>
                      )}

                      <div>
                        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-primary-200">
                          Τα δικά μου · 1 πάτημα = στο πλάνο
                        </p>
                        <div className="grid min-w-0 grid-cols-2 gap-2.5 [&>*]:min-w-0">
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
                                onClick={() => {
                                  let next = template.meals;
                                  for (const it of preset.items) {
                                    next = addOrIncrementMealItem(next, mealIndex, it.foodId, it.grams);
                                  }
                                  commit(next);
                                }}
                                aria-label={`Προσθήκη ${preset.label} ${preset.detail} στο πλάνο ${meal.title}`}
                                className="relative min-w-0 overflow-hidden rounded-[1.35rem] border border-primary-300/35 text-left shadow-[0_0_8px_rgba(247,37,133,0.14)] transition-transform active:scale-[0.97]"
                              >
                                <img src={preset.src} alt="" loading="lazy" className="h-20 w-full object-cover" />
                                <span className="absolute inset-0 bg-gradient-to-t from-[#24021d] via-[#4a0440]/35 to-transparent" />
                                <span className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-primary-500 text-white shadow-[0_0_14px_rgba(247,37,133,0.9)]">
                                  <Plus size={17} strokeWidth={3} />
                                </span>
                                <span className="absolute inset-x-0 bottom-0 min-w-0 px-3 pb-2.5">
                                  <span className="block break-words text-sm font-extrabold leading-tight text-white">{preset.label}</span>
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
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {confirmReset ? (
          <div className="space-y-2 rounded-[1.35rem] border border-primary-400/40 bg-primary-500/10 p-3 animate-fade-in">
            <p className="text-xs font-semibold text-white">Να επανέλθει το πλάνο στα αρχικά γεύματα; Οι αλλαγές σου θα χαθούν.</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setConfirmReset(false)} className="neon-pill rounded-2xl p-2.5 text-xs">
                Άκυρο
              </button>
              <button type="button" onClick={handleReset} className="neon-pill-on rounded-2xl p-2.5 text-xs">
                Επαναφορά
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex w-full items-center justify-center gap-1.5 p-2 text-xs font-semibold text-primary-100/85 transition-colors hover:text-white"
          >
            <RefreshCw size={12} /> Επαναφορά προεπιλογής
          </button>
        )}
      </div>

      <div className="min-w-0 space-y-3">
        <span className="label-sm block">ΤΡΟΦΙΜΑ</span>
        <button
          type="button"
          onClick={() => setFoodsOpen(true)}
          className="neon-panel flex w-full min-w-0 items-center justify-between gap-3 p-3 text-left transition-all active:scale-[0.98]"
        >
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-white">Βιβλιοθήκη τροφίμων</span>
            <span className="mt-0.5 block text-xs text-primary-200/60">{plan.foods.length} τρόφιμα · πρόσθεσε δικά σου</span>
          </span>
          <span className="shrink-0 text-xs font-bold text-primary-300">Άνοιγμα</span>
        </button>
      </div>

      {foodsOpen && (
        <FoodSheet foods={plan.foods} onFoodAdded={refresh} onClose={() => setFoodsOpen(false)} />
      )}
    </div>
  );
}
