import { useEffect, useMemo, useState } from 'react';
import { Flame, Plus, Search, X } from 'lucide-react';
import type { FoodItem } from '@/types';
import { inputClass, sheetOverlay, sheetPanel } from '@/components/sheetStyles';
import {
  FOOD_USAGE_EVENT,
  addFood,
  formatAmount,
  getFoodUsageCounts,
  parseAmount,
  recordFoodUsage,
  sortFoodsByFrequency,
} from '@/services/mealPlan';

interface FoodSheetProps {
  foods: FoodItem[];
  onPick?: (foodId: string) => void;
  onFoodAdded: () => void;
  onClose: () => void;
}

type FormMode = 'per100' | 'amount';

const modeOptions: { mode: FormMode; label: string }[] = [
  { mode: 'per100', label: 'Τιμές ανά 100 g' },
  { mode: 'amount', label: 'Σύνολο για ποσότητα' },
];

function normalizeGreek(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export default function FoodSheet({ foods, onPick, onFoodAdded, onClose }: FoodSheetProps) {
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [mode, setMode] = useState<FormMode>('per100');
  const [name, setName] = useState('');
  const [kcalInput, setKcalInput] = useState('');
  const [proteinInput, setProteinInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [usageCounts, setUsageCounts] = useState<Record<string, number>>(() => getFoodUsageCounts());

  useEffect(() => {
    const syncUsage = () => setUsageCounts(getFoodUsageCounts());
    const handleStorage = (event: StorageEvent) => {
      if (!event.key || event.key === 'carlito_food_usage' || event.key === 'carlito_meal_log') {
        syncUsage();
      }
    };
    window.addEventListener(FOOD_USAGE_EVENT, syncUsage);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(FOOD_USAGE_EVENT, syncUsage);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const { frequent, rest, sorted } = useMemo(
    () => sortFoodsByFrequency(foods, usageCounts),
    [foods, usageCounts],
  );

  const q = normalizeGreek(query.trim());
  const visible = q ? sorted.filter((f) => normalizeGreek(f.name).includes(q)) : sorted;

  const handlePick = (foodId: string) => {
    if (!onPick) return;
    setUsageCounts(recordFoodUsage(foodId));
    onPick(foodId);
  };

  const resetForm = () => {
    setName('');
    setKcalInput('');
    setProteinInput('');
    setAmountInput('');
    setError(null);
    setFormOpen(false);
  };

  const handleAdd = () => {
    const trimmed = name.trim();
    const kcal = parseAmount(kcalInput);
    const protein = parseAmount(proteinInput);
    const amount = parseAmount(amountInput);
    if (!trimmed) {
      setError('Γράψε ένα όνομα για το τρόφιμο.');
      return;
    }
    if (mode === 'per100') {
      if (!(kcal >= 0) || !(protein >= 0)) {
        setError('Συμπλήρωσε θερμίδες και πρωτεΐνη (μπορεί να είναι 0).');
        return;
      }
    } else {
      if (!(amount > 0) || !(kcal >= 0) || !(protein >= 0)) {
        setError('Συμπλήρωσε την ποσότητα (g), τις θερμίδες και την πρωτεΐνη.');
        return;
      }
    }
    const kcalPer100 = mode === 'per100' ? kcal : (kcal / amount) * 100;
    const proteinPer100 = mode === 'per100' ? protein : (protein / amount) * 100;
    const food = addFood({ name: trimmed, kcalPer100, proteinPer100 });
    setUsageCounts(getFoodUsageCounts());
    resetForm();
    onFoodAdded();
    onPick?.(food.id);
  };

  const renderFoodButton = (food: FoodItem, highlightFrequent = false) => {
    const count = usageCounts[food.id] ?? 0;
    // Library view (no onPick): plain row, not a dead disabled button.
    const Row = onPick ? 'button' : 'div';
    return (
      <Row
        key={food.id}
        {...(onPick ? { onClick: () => handlePick(food.id) } : {})}
        className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl text-left border transition-all duration-200 ${onPick ? 'hover:bg-white/10' : ''} ${
          highlightFrequent
            ? 'bg-primary-500/10 border-primary-400/20'
            : 'bg-white/5 border-white/5'
        }`}
      >
        <div className="min-w-0 flex items-center gap-2">
          <span className="text-sm font-semibold text-gray-100 truncate">{food.name}</span>
          {count > 0 && (
            <span className="text-[10px] font-semibold tabular-nums text-primary-300/90 shrink-0">
              {count}×
            </span>
          )}
        </div>
        <span className="text-[11px] text-gray-500 tabular-nums shrink-0">
          {formatAmount(food.kcalPer100)} kcal · {formatAmount(food.proteinPer100)} g P / 100 g
        </span>
      </Row>
    );
  };

  return (
    <div className={sheetOverlay} onClick={onClose}>
      <div className={sheetPanel} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Τρόφιμα">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-gray-100">{onPick ? 'Επίλεξε τρόφιμο' : 'Τρόφιμα'}</h2>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center"
            aria-label="Κλείσιμο"
          >
            <X size={18} className="text-gray-300" />
          </button>
        </div>

        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Αναζήτηση τροφίμου"
            className={`${inputClass} pl-9`}
          />
        </div>

        {q ? (
          <div className="space-y-2">
            {visible.length === 0 && <p className="text-xs text-gray-500 text-center py-4">Δεν βρέθηκε τρόφιμο με αυτό το όνομα.</p>}
            {visible.map((food) => renderFoodButton(food))}
          </div>
        ) : (
          <div className="space-y-3">
            {frequent.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <Flame size={12} className="text-primary-300" />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-primary-300">Πιο συχνά</span>
                </div>
                {frequent.map((food) => renderFoodButton(food, true))}
              </div>
            )}
            <div className="space-y-2">
              {frequent.length > 0 && (
                <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 block">Όλα τα τρόφιμα</span>
              )}
              {rest.map((food) => renderFoodButton(food))}
            </div>
          </div>
        )}

        {!formOpen ? (
          <button
            onClick={() => setFormOpen(true)}
            className="w-full flex items-center justify-center gap-2 p-3 rounded-xl text-sm text-primary-300 bg-white/5 hover:bg-white/10 transition-all duration-200"
          >
            <Plus size={16} /> Νέο τρόφιμο
          </button>
        ) : (
          <div className="p-3 rounded-xl bg-base-600/40 border border-white/5 space-y-3 animate-fade-in">
            <span className="label-sm block">ΝΕΟ ΤΡΟΦΙΜΟ</span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/5">
              {modeOptions.map((opt) => (
                <button
                  key={opt.mode}
                  onClick={() => setMode(opt.mode)}
                  aria-pressed={mode === opt.mode}
                  className={`h-9 rounded-lg text-xs font-semibold transition-all duration-200 ${
                    mode === opt.mode ? 'bg-primary-500/20 text-primary-200 border border-primary-400/30' : 'text-gray-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Όνομα τροφίμου"
              className={inputClass}
            />
            {mode === 'amount' && (
              <input
                type="text"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="Ποσότητα (g)"
                className={inputClass}
              />
            )}
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                inputMode="decimal"
                value={kcalInput}
                onChange={(e) => setKcalInput(e.target.value)}
                placeholder={mode === 'per100' ? 'kcal / 100 g' : 'kcal συνολικά'}
                className={inputClass}
              />
              <input
                type="text"
                inputMode="decimal"
                value={proteinInput}
                onChange={(e) => setProteinInput(e.target.value)}
                placeholder={mode === 'per100' ? 'Πρωτεΐνη / 100 g' : 'Πρωτεΐνη συνολικά (g)'}
                className={inputClass}
              />
            </div>
            {error && <p className="text-xs text-danger-400">{error}</p>}
            <div className="grid grid-cols-2 gap-2">
              <button onClick={resetForm} className="p-2.5 rounded-xl text-sm text-gray-300 bg-white/5 hover:bg-white/10 transition-all duration-200">
                Άκυρο
              </button>
              <button onClick={handleAdd} className="p-2.5 rounded-xl text-sm font-semibold text-white bg-primary-500 hover:bg-primary-400 transition-all duration-200">
                Προσθήκη
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
