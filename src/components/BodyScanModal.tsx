import { useEffect, useState } from 'react';
import { Camera, Check, ChevronDown, ChevronUp, Scale, X } from 'lucide-react';
import { formatShortDate } from '@/services/dates';
import {
  getAllBodyScans,
  getAllMeasurements,
  getBodyScan,
  getLatestCombinedMetrics,
  getMeasurement,
  saveBodyScan,
  saveMeasurement,
} from '@/services/goals';
import type { BodyScan } from '@/types';
import { inputClass } from '@/components/sheetStyles';

interface BodyScanModalProps {
  todayDate: string;
  onSaved: () => void;
  onClose: () => void;
}

interface FormState {
  weight: string;
  fatPct: string;
  fatKg: string;
  muscleKg: string;
  waist: string;
  glutes: string;
  thigh: string;
  legR: string;
  legL: string;
}

function toStr(v?: number): string {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? String(v) : '';
}

function scanToForm(scan: BodyScan): FormState {
  return {
    weight: toStr(scan.weight),
    fatPct: toStr(scan.fatPct),
    fatKg: toStr(scan.fatKg),
    muscleKg: toStr(scan.muscleKg),
    waist: toStr(scan.waist),
    glutes: toStr(scan.glutes),
    thigh: toStr(scan.thigh),
    legR: toStr(scan.legR),
    legL: toStr(scan.legL),
  };
}

function parseDecimal(raw: string): number | undefined {
  const n = parseFloat(raw.trim().replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function formatNum(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
}

function loadPrefillForDate(date: string, todayDate: string): { form: FormState; prefilledFrom: string | null; isExisting: boolean } {
  const existingScan = getBodyScan(date);
  const existingMeas = getMeasurement(date);
  const hasExisting =
    Object.keys(existingScan).length > 0 ||
    existingMeas.waist !== undefined ||
    existingMeas.glutes !== undefined ||
    existingMeas.thigh !== undefined;

  const { latestDate, values: latest } = getLatestCombinedMetrics(todayDate);

  if (hasExisting) {
    const merged: BodyScan = {
      ...latest,
      ...existingScan,
      waist: existingScan.waist ?? existingMeas.waist ?? latest.waist,
      glutes: existingScan.glutes ?? existingMeas.glutes ?? latest.glutes,
      thigh: existingScan.thigh ?? existingMeas.thigh ?? latest.thigh,
    };
    return { form: scanToForm(merged), prefilledFrom: date, isExisting: true };
  }

  return { form: scanToForm(latest), prefilledFrom: latestDate, isExisting: false };
}

export default function BodyScanModal({ todayDate, onSaved, onClose }: BodyScanModalProps) {
  const initial = loadPrefillForDate(todayDate, todayDate);
  const [date, setDate] = useState(todayDate);
  const [form, setForm] = useState<FormState>(initial.form);
  const [prefilledFrom, setPrefilledFrom] = useState<string | null>(initial.prefilledFrom);
  const [isExisting, setIsExisting] = useState(initial.isExisting);
  const [showMore, setShowMore] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleDateChange = (nextDate: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) return;
    setDate(nextDate);
    const loaded = loadPrefillForDate(nextDate, todayDate);
    setForm(loaded.form);
    setPrefilledFrom(loaded.prefilledFrom);
    setIsExisting(loaded.isExisting);
    setSaved(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const weight = parseDecimal(form.weight);
    const fatPct = parseDecimal(form.fatPct);
    const fatKg = parseDecimal(form.fatKg);
    const muscleKg = parseDecimal(form.muscleKg);
    const waist = parseDecimal(form.waist);
    const glutes = parseDecimal(form.glutes);
    const thigh = parseDecimal(form.thigh);
    const legR = parseDecimal(form.legR);
    const legL = parseDecimal(form.legL);

    saveBodyScan(date, {
      weight,
      fatPct,
      fatKg,
      muscleKg,
      waist,
      glutes,
      thigh,
      legR,
      legL,
    });

    if (waist !== undefined || glutes !== undefined || thigh !== undefined) {
      saveMeasurement(date, { waist, glutes, thigh });
    }

    onSaved();
    setSaved(true);
    window.setTimeout(() => {
      onClose();
    }, 550);
  };

  // Recent recorded dates (scans + tape measurements)
  const allScans = getAllBodyScans();
  const allMeasurements = getAllMeasurements();
  const recentDates = Array.from(new Set([...Object.keys(allScans), ...Object.keys(allMeasurements)]))
    .sort()
    .reverse()
    .slice(0, 6);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full min-w-0 max-w-full sm:max-w-md max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-gradient-to-b from-base-700/95 to-base-800 border border-primary-200/15 p-5 space-y-4 shadow-[inset_0_1px_0_rgba(255,232,242,0.12),0_24px_60px_rgba(0,0,0,0.65)] animate-scale-in"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Καταγραφή μέτρησης σώματος"
      >
        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto -mt-1 mb-1 sm:hidden" />
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary-400/25 to-rose-500/15 border border-primary-300/30 flex items-center justify-center shrink-0">
              <Scale size={18} className="text-primary-200" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-gray-100 leading-tight">Μέτρηση σώματος</h2>
              <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                {prefilledFrom
                  ? isExisting
                    ? `Επεξεργασία καταγραφής ${formatShortDate(prefilledFrom)}`
                    : `Προσυμπληρωμένο από ${formatShortDate(prefilledFrom)}`
                  : 'Βάρος, λίπος & περιφέρειες'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-2xl bg-white/[0.06] hover:bg-white/10 border border-white/10 flex items-center justify-center shrink-0 transition-all active:scale-90"
            aria-label="Κλείσιμο"
          >
            <X size={18} className="text-gray-200" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Date */}
          <label className="block space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Ημερομηνία</span>
            <input
              type="date"
              value={date}
              onChange={(e) => handleDateChange(e.target.value)}
              className={`${inputClass} text-xs`}
            />
          </label>

          {/* Core Body Scan metrics */}
          <div className="space-y-2">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-primary-300/90 block">
              Βάρος &amp; Σύσταση (Mescan)
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] text-gray-400">Βάρος (kg)</span>
                <input
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  placeholder="70.8"
                  value={form.weight}
                  onChange={(e) => setForm((f) => ({ ...f, weight: e.target.value }))}
                  className={`${inputClass} tabular-nums`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-gray-400">Λίπος (%)</span>
                <input
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  placeholder="20.7"
                  value={form.fatPct}
                  onChange={(e) => setForm((f) => ({ ...f, fatPct: e.target.value }))}
                  className={`${inputClass} tabular-nums`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-gray-400">Μυϊκή μάζα (kg)</span>
                <input
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  placeholder="23.2"
                  value={form.muscleKg}
                  onChange={(e) => setForm((f) => ({ ...f, muscleKg: e.target.value }))}
                  className={`${inputClass} tabular-nums`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-gray-400">Μάζα λίπους (kg)</span>
                <input
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  placeholder="14.7"
                  value={form.fatKg}
                  onChange={(e) => setForm((f) => ({ ...f, fatKg: e.target.value }))}
                  className={`${inputClass} tabular-nums`}
                />
              </label>
            </div>
          </div>

          {/* Tape Measurements */}
          <div className="space-y-2">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-info-300/90 block">
              Μετρήσεις (cm)
            </span>
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-gray-400">Μέση</span>
                <input
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  placeholder="cm"
                  value={form.waist}
                  onChange={(e) => setForm((f) => ({ ...f, waist: e.target.value }))}
                  className={`${inputClass} tabular-nums`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-gray-400">Γλουτοί</span>
                <input
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  placeholder="cm"
                  value={form.glutes}
                  onChange={(e) => setForm((f) => ({ ...f, glutes: e.target.value }))}
                  className={`${inputClass} tabular-nums`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-gray-400">Μηρός</span>
                <input
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  placeholder="cm"
                  value={form.thigh}
                  onChange={(e) => setForm((f) => ({ ...f, thigh: e.target.value }))}
                  className={`${inputClass} tabular-nums`}
                />
              </label>
            </div>
          </div>

          {/* Optional extra mescan fields (Leg R/L) */}
          <div>
            <button
              type="button"
              onClick={() => setShowMore((v) => !v)}
              aria-expanded={showMore}
              className="w-full flex items-center justify-between text-[11px] font-medium text-gray-400 hover:text-gray-200 py-1 transition-colors"
            >
              <span>Επιπλέον πεδία (Πόδι Δ / Α)</span>
              {showMore ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            {showMore && (
              <div className="grid grid-cols-2 gap-2.5 pt-2 animate-fade-in">
                <label className="space-y-1">
                  <span className="text-[11px] text-gray-400">Πόδι Δ (kg)</span>
                  <input
                    type="number"
                    step="0.1"
                    inputMode="decimal"
                    placeholder="5.3"
                    value={form.legR}
                    onChange={(e) => setForm((f) => ({ ...f, legR: e.target.value }))}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-gray-400">Πόδι Α (kg)</span>
                  <input
                    type="number"
                    step="0.1"
                    inputMode="decimal"
                    placeholder="5.1"
                    value={form.legL}
                    onChange={(e) => setForm((f) => ({ ...f, legL: e.target.value }))}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>
              </div>
            )}
          </div>

          {/* Photo reminder */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-info-500/5 border border-info-500/15 text-[11px] text-gray-400">
            <Camera size={13} className="text-info-400 shrink-0" />
            <span>Υπενθύμιση: φωτογραφίες (μπροστά, πλάι, πίσω) στον ίδιο φωτισμό.</span>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary py-2.5 px-4 text-xs"
            >
              Άκυρο
            </button>
            <button
              type="submit"
              disabled={saved}
              className={`py-2.5 px-4 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                saved ? 'bg-secondary-500 text-white' : 'btn-primary'
              }`}
            >
              {saved ? (
                <>
                  <Check size={14} /> Αποθηκεύτηκε
                </>
              ) : (
                'Αποθήκευση'
              )}
            </button>
          </div>
        </form>

        {/* Collapsible history for quick editing */}
        {recentDates.length > 0 && (
          <div className="pt-2 border-t border-white/5 space-y-1.5">
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              aria-expanded={showHistory}
              className="w-full flex items-center justify-between text-[11px] font-medium text-gray-400 hover:text-gray-200 py-0.5 transition-colors"
            >
              <span>Πρόσφατες καταγραφές ({recentDates.length})</span>
              {showHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            {showHistory && (
              <div className="space-y-1 pt-1 animate-fade-in">
                {recentDates.map((d) => {
                  const s = allScans[d];
                  const m = allMeasurements[d];
                  const summary = [
                    s?.weight !== undefined ? `${formatNum(s.weight)}kg` : null,
                    s?.fatPct !== undefined ? `Λίπος ${formatNum(s.fatPct)}%` : null,
                    s?.muscleKg !== undefined ? `Μύες ${formatNum(s.muscleKg)}kg` : null,
                    (s?.waist ?? m?.waist) !== undefined ? `Μέση ${formatNum((s?.waist ?? m?.waist)!)}cm` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ');
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleDateChange(d)}
                      className={`w-full text-left flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-lg transition-colors ${
                        d === date
                          ? 'bg-primary-500/15 border border-primary-400/30 text-primary-100'
                          : 'bg-white/[0.03] hover:bg-white/[0.07] text-gray-300'
                      }`}
                    >
                      <span className="font-medium text-gray-400 tabular-nums shrink-0">{d}</span>
                      <span className="tabular-nums text-[11px] truncate">{summary || '—'}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
