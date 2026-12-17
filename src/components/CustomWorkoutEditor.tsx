import { useState } from 'react';
import type { Exercise } from '@/types';
import type { CustomWorkoutDraft } from '@/services/daySchedule';
import { Plus, Trash2, X } from 'lucide-react';

interface CustomWorkoutEditorProps {
  initial: CustomWorkoutDraft | null;
  onSave: (draft: CustomWorkoutDraft) => void;
  onCancel: () => void;
}

interface Row {
  name: string;
  sets: string;
  reps: string;
  weight: string;
}

const emptyRow: Row = { name: '', sets: '', reps: '', weight: '' };

const inputClass = 'w-full bg-base-600/50 border border-white/5 rounded-xl p-2.5 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-primary-400/30';

export default function CustomWorkoutEditor({ initial, onSave, onCancel }: CustomWorkoutEditorProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [rows, setRows] = useState<Row[]>(
    initial?.exercises.length
      ? initial.exercises.map((e) => ({ name: e.nameEl, sets: e.sets, reps: e.reps, weight: e.weight ?? '' }))
      : [{ ...emptyRow }],
  );
  const [error, setError] = useState<string | null>(null);

  const updateRow = (index: number, patch: Partial<Row>) => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  };

  const removeRow = (index: number) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const handleSave = () => {
    const trimmedName = name.trim();
    const filled = rows.filter((r) => r.name.trim());
    if (!trimmedName) {
      setError('Γράψε ένα όνομα για την προπόνηση.');
      return;
    }
    if (filled.length === 0) {
      setError('Πρόσθεσε τουλάχιστον μία άσκηση.');
      return;
    }
    const stamp = Date.now();
    const exercises: Exercise[] = filled.map((r, i) => ({
      id: `custom-${stamp}-${i}`,
      name: r.name.trim(),
      nameEl: r.name.trim(),
      sets: r.sets.trim() || '–',
      reps: r.reps.trim() || '–',
      weight: r.weight.trim() || undefined,
    }));
    onSave({ name: trimmedName, exercises });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 animate-fade-in" onClick={onCancel}>
      <div
        className="w-full min-w-0 max-w-full sm:max-w-md max-h-[85vh] overflow-y-auto rounded-t-2xl bg-base-800 border-t border-white/10 p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Δική μου προπόνηση"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-gray-100">Δική μου προπόνηση</h2>
          <button
            onClick={onCancel}
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center"
            aria-label="Κλείσιμο"
          >
            <X size={18} className="text-gray-300" />
          </button>
        </div>

        <label className="block space-y-1">
          <span className="text-[10px] text-gray-500 uppercase tracking-wide">Όνομα</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Π.χ. Πόδια και κοιλιακοί"
            className={inputClass}
          />
        </label>

        <div className="space-y-3">
          <span className="text-[10px] text-gray-500 uppercase tracking-wide">Ασκήσεις</span>
          {rows.map((row, i) => (
            <div key={i} className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={row.name}
                  onChange={(e) => updateRow(i, { name: e.target.value })}
                  placeholder="Όνομα άσκησης"
                  className={inputClass}
                />
                <button
                  onClick={() => removeRow(i)}
                  className="shrink-0 w-10 h-10 rounded-xl bg-white/5 hover:bg-danger-500/10 flex items-center justify-center transition-colors"
                  aria-label="Διαγραφή άσκησης"
                >
                  <Trash2 size={16} className="text-gray-400" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={row.sets}
                  onChange={(e) => updateRow(i, { sets: e.target.value })}
                  placeholder="Σετ"
                  className={inputClass}
                />
                <input
                  type="text"
                  value={row.reps}
                  onChange={(e) => updateRow(i, { reps: e.target.value })}
                  placeholder="Επαναλήψεις"
                  className={inputClass}
                />
                <input
                  type="text"
                  value={row.weight}
                  onChange={(e) => updateRow(i, { weight: e.target.value })}
                  placeholder="Βάρος"
                  className={inputClass}
                />
              </div>
            </div>
          ))}
          <button
            onClick={() => setRows((prev) => [...prev, { ...emptyRow }])}
            className="w-full flex items-center justify-center gap-2 p-3 rounded-xl text-sm text-primary-300 bg-white/5 hover:bg-white/10 transition-all duration-200"
          >
            <Plus size={16} /> Προσθήκη άσκησης
          </button>
        </div>

        {error && <p className="text-xs text-danger-400">{error}</p>}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={onCancel}
            className="p-3 rounded-xl text-sm text-gray-300 bg-white/5 hover:bg-white/10 transition-all duration-200"
          >
            Άκυρο
          </button>
          <button
            onClick={handleSave}
            className="p-3 rounded-xl text-sm font-semibold text-white bg-primary-500 hover:bg-primary-400 transition-all duration-200"
          >
            Αποθήκευση
          </button>
        </div>
      </div>
    </div>
  );
}
