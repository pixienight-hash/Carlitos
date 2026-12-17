import { CalendarRange } from 'lucide-react';

// Maria: previous phases make no sense. Her program starts mid-January
// and lasts 3 months. No exact dates/goals invented.
export default function ProgramCard() {
  return (
    <div className="card p-4 flex items-center gap-3 border-primary-300/30 shadow-[0_0_18px_rgba(247,37,133,0.2)]">
      <div className="w-11 h-11 rounded-2xl bg-primary-500/20 border border-primary-300/40 flex items-center justify-center shrink-0">
        <CalendarRange size={20} className="text-primary-200" />
      </div>
      <div>
        <p className="text-base font-extrabold text-white leading-tight">Πρόγραμμα: μέσα Ιανουαρίου – 3 μήνες</p>
        <p className="text-xs text-gray-400 mt-0.5">Το χτίζουμε μαζί, με στόχο πραγματικά αποτελέσματα.</p>
      </div>
    </div>
  );
}
