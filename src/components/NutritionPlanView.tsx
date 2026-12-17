import { useState } from 'react';
import { RefreshCw, Utensils } from 'lucide-react';
import FoodSheet from '@/components/FoodSheet';
import MacroBar from '@/components/MacroBar';
import MealEditor from '@/components/MealEditor';
import { useApp } from '@/context/AppContext';
import { useMealPlan } from '@/hooks/useMealPlan';
import {
  TEMPLATE_IDS,
  foodName,
  formatAmount,
  getMealTargets,
  mealMacros,
  resetTemplate,
  sumMacros,
} from '@/services/mealPlan';
import type { MealTemplateId } from '@/types';

function mealPhoto(title: string): string {
  const t = title.toLowerCase();
  if (t.includes('βραδ') || t.includes('δείπν')) return '/images/meal-salmon.jpg';
  if (t.includes('επιδόρπ') || t.includes('σνακ')) return '/images/meal-yogurt.jpg';
  if (t.includes('πριν')) return '/images/meal-eggs.jpg';
  if (t.includes('μετά') || t.includes('μεσημ')) return '/images/meal-chicken.jpg';
  return '/images/meal-shake.jpg';
}

export default function NutritionPlanView() {
  const { todayDate: today } = useApp();
  const { plan, refresh } = useMealPlan(today);
  const [templateId, setTemplateId] = useState<MealTemplateId>('training');
  const [editing, setEditing] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [foodsOpen, setFoodsOpen] = useState(false);

  const template = plan.templates[templateId];
  const totals = sumMacros(template.meals.map((m) => mealMacros(m, plan.foods)));
  const targets = getMealTargets(today, templateId);

  const selectTemplate = (id: MealTemplateId) => {
    setTemplateId(id);
    setConfirmReset(false);
  };

  const handleReset = () => {
    resetTemplate(templateId);
    setConfirmReset(false);
    refresh();
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <span className="label-sm block">ΓΕΥΜΑΤΑ ΠΡΟΤΥΠΩΝ</span>
        <div className="neon-inner grid grid-cols-2 gap-1.5 p-1.5">
          {TEMPLATE_IDS.map((id) => (
            <button
              key={id}
              onClick={() => selectTemplate(id)}
              aria-pressed={templateId === id}
              className={`h-11 rounded-2xl text-sm font-extrabold transition-all duration-200 active:scale-[0.97] ${templateId === id ? 'neon-pill-on' : 'text-primary-100/70'}`}
            >
              {plan.templates[id].name}
            </button>
          ))}
        </div>

        <div className="neon-panel p-5 space-y-4">
          <MacroBar label="Θερμίδες" unit="kcal" value={totals.kcal} target={targets.kcal} colorClass="bg-primary-400" />
          <MacroBar label="Πρωτεΐνη" unit="g" value={totals.protein} target={targets.protein} colorClass="bg-primary-300" />
        </div>

        {template.meals.length === 0 ? (
          <div className="neon-panel p-5 text-center space-y-2">
            <Utensils size={20} className="mx-auto text-primary-200/60" />
            <p className="text-xs text-primary-100/85">Αυτό το πρότυπο δεν έχει γεύματα. Πάτα Επεξεργασία για να προσθέσεις.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {template.meals.map((meal) => {
              const macros = mealMacros(meal, plan.foods);
              return (
                <div key={meal.id} className="neon-panel overflow-hidden">
                  <div className="relative h-28">
                    <img src={mealPhoto(meal.title)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                    <div className="photo-hero-shade" />
                    <div className="relative flex h-full items-end justify-between gap-3 p-4">
                      <p className="text-lg font-extrabold text-white min-w-0">{meal.title}</p>
                      <span className="shrink-0 rounded-full border border-primary-300/50 bg-black/45 px-3 py-1.5 text-xs font-extrabold text-white tabular-nums backdrop-blur">
                        {formatAmount(macros.kcal)} kcal · {formatAmount(macros.protein)}g
                      </span>
                    </div>
                  </div>
                  <div className="p-4 space-y-2">
                  {meal.items.length === 0 ? (
                    <p className="text-xs text-primary-200/60">
                      Ευέλικτο γεύμα — επιλέγεις κάθε μέρα από τα συνηθισμένα ή προσθέτεις νέο.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {meal.items.map((item, i) => (
                        <li key={`${item.foodId}-${i}`} className="flex items-center justify-between gap-3 text-xs">
                          <span className="text-primary-100/85 truncate">{foodName(plan.foods, item.foodId)}</span>
                          <span className="text-primary-200/60 tabular-nums shrink-0">{formatAmount(item.grams)} g</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button onClick={() => setEditing(true)} className="btn-primary w-full">
          Επεξεργασία γευμάτων
        </button>

        {confirmReset ? (
          <div className="p-3 rounded-xl bg-warning-500/10 border border-warning-500/20 space-y-2 animate-fade-in">
            <p className="text-xs text-white">Να επανέλθει το πρότυπο στα αρχικά γεύματα; Οι αλλαγές σου θα χαθούν.</p>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setConfirmReset(false)} className="p-2.5 rounded-xl text-xs text-primary-100/85 bg-primary-500/10 hover:bg-primary-500/20 transition-all duration-200">
                Άκυρο
              </button>
              <button onClick={handleReset} className="p-2.5 rounded-xl text-xs font-semibold text-white bg-danger-500 hover:bg-danger-400 transition-all duration-200">
                Επαναφορά
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setConfirmReset(true)}
            className="w-full flex items-center justify-center gap-1.5 p-2 text-xs text-primary-100/85 hover:text-white transition-colors"
          >
            <RefreshCw size={12} /> Επαναφορά προεπιλογής
          </button>
        )}
      </div>

      <div className="space-y-3">
        <span className="label-sm block">ΤΡΟΦΙΜΑ</span>
        <button
          onClick={() => setFoodsOpen(true)}
          className="neon-panel w-full p-4 flex items-center justify-between text-left active:scale-[0.98] transition-all"
        >
          <div>
            <p className="text-sm font-semibold text-white">Βιβλιοθήκη τροφίμων</p>
            <p className="text-xs text-primary-200/60 mt-0.5">{plan.foods.length} τρόφιμα · πρόσθεσε δικά σου</p>
          </div>
          <span className="text-xs text-primary-300">Άνοιγμα</span>
        </button>
      </div>

      {editing && (
        <MealEditor
          date={today}
          templateId={templateId}
          initialMeals={template.meals}
          foods={plan.foods}
          onChanged={refresh}
          onClose={() => setEditing(false)}
        />
      )}

      {foodsOpen && (
        <FoodSheet foods={plan.foods} onFoodAdded={refresh} onClose={() => setFoodsOpen(false)} />
      )}
    </div>
  );
}
