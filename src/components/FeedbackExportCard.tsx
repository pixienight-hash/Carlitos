import { useMemo, useRef, useState } from 'react';
import { Check, ChevronRight, Copy, Download, FileText, Share2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  exportPeriodCSV,
  exportPeriodJSON,
  generateFeedbackExport,
  getAvailableExportMonths,
  getAvailableExportWeeks,
  type ExportRange,
} from '@/services/feedbackExport';

const GREEK_MONTH_LABELS: Record<string, string> = {
  '01': 'Ιανουάριος',
  '02': 'Φεβρουάριος',
  '03': 'Μάρτιος',
  '04': 'Απρίλιος',
  '05': 'Μάιος',
  '06': 'Ιούνιος',
  '07': 'Ιούλιος',
  '08': 'Αύγουστος',
  '09': 'Σεπτέμβριος',
  '10': 'Οκτώβριος',
  '11': 'Νοέμβριος',
  '12': 'Δεκέμβριος',
};

function formatMonthOption(ym: string): string {
  const [y, m] = ym.split('-');
  return `${GREEK_MONTH_LABELS[m] ?? m} ${y}`;
}

async function copyWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall back to textarea copy below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function FeedbackExportCard() {
  const { todayDate: todayStr } = useApp();
  const availableMonths = useMemo(() => getAvailableExportMonths(todayStr), [todayStr]);
  const availableWeeks = useMemo(() => getAvailableExportWeeks(todayStr), [todayStr]);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'month' | 'week' | 'last7'>('month');
  const [selectedMonth, setSelectedMonth] = useState<string>(availableMonths[0] ?? todayStr.slice(0, 7));
  const [selectedWeek, setSelectedWeek] = useState<string>(availableWeeks[0]?.weekStart ?? todayStr);
  const [summaryOnly, setSummaryOnly] = useState(false);
  const [copiedPart, setCopiedPart] = useState<number | null>(null);
  const fallbackRef = useRef<HTMLTextAreaElement | null>(null);

  const activeRange: ExportRange = useMemo(() => {
    if (mode === 'last7') return { mode: 'last7' };
    if (mode === 'week') return { mode: 'week', weekStart: selectedWeek };
    return { mode: 'month', yearMonth: selectedMonth };
  }, [mode, selectedMonth, selectedWeek]);

  const result = useMemo(() => {
    if (!open) return null;
    return generateFeedbackExport(activeRange, { summaryOnly, todayDate: todayStr });
  }, [open, activeRange, summaryOnly, todayStr]);

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopyPart = async (partIndex: number, text: string) => {
    const ok = await copyWithFallback(text);
    if (ok) {
      setCopiedPart(partIndex);
      window.setTimeout(() => setCopiedPart((cur) => (cur === partIndex ? null : cur)), 1800);
    } else if (fallbackRef.current) {
      fallbackRef.current.focus();
      fallbackRef.current.select();
    }
  };

  const handleShare = async (text: string, title: string) => {
    if (!canShare) return;
    try {
      await navigator.share({ title: `CARLITO — ${title}`, text });
    } catch {
      // user cancelled or share unavailable
    }
  };

  const triggerDownload = (content: string, mime: string, filename: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fileSuffix =
    mode === 'last7' ? `7d-${todayStr}` : mode === 'week' ? `week-${selectedWeek}` : selectedMonth;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full neon-panel p-3.5 flex items-center gap-3 tap-target text-left active:scale-[0.98] transition-all"
        aria-expanded={open}
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400/25 to-primary-500/10 border border-primary-400/25 flex items-center justify-center shrink-0">
          <FileText size={17} className="text-primary-300" />
        </div>
        <span className="flex-1 text-left text-sm font-medium text-white">Εξαγωγή ανά ημέρα (μήνας / εβδομάδα)</span>
        <ChevronRight size={18} className={`text-primary-200/60 transition-transform duration-200 ${open ? 'rotate-90' : ''}`} />
      </button>

      {open && result && (
        <div className="neon-panel p-4 space-y-4 animate-fade-in">
          {/* Mode selector */}
          <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-primary-500/10 border border-primary-300/25">
            <button
              type="button"
              onClick={() => setMode('month')}
              aria-pressed={mode === 'month'}
              className={`h-9 rounded-xl text-xs font-bold transition-all duration-200 ease-spring ${
                mode === 'month'
                  ? 'bg-gradient-to-br from-primary-400/25 to-primary-500/15 text-primary-100 border border-primary-300/35 shadow-[0_4px_12px_rgba(244,114,160,0.2)]'
                  : 'text-primary-100/85 hover:text-white'
              }`}
            >
              Ανά μήνα
            </button>
            <button
              type="button"
              onClick={() => setMode('week')}
              aria-pressed={mode === 'week'}
              className={`h-9 rounded-xl text-xs font-bold transition-all duration-200 ease-spring ${
                mode === 'week'
                  ? 'bg-gradient-to-br from-primary-400/25 to-primary-500/15 text-primary-100 border border-primary-300/35 shadow-[0_4px_12px_rgba(244,114,160,0.2)]'
                  : 'text-primary-100/85 hover:text-white'
              }`}
            >
              Εβδομάδα
            </button>
            <button
              type="button"
              onClick={() => setMode('last7')}
              aria-pressed={mode === 'last7'}
              className={`h-9 rounded-xl text-xs font-bold transition-all duration-200 ease-spring ${
                mode === 'last7'
                  ? 'bg-gradient-to-br from-primary-400/25 to-primary-500/15 text-primary-100 border border-primary-300/35 shadow-[0_4px_12px_rgba(244,114,160,0.2)]'
                  : 'text-primary-100/85 hover:text-white'
              }`}
            >
              7 ημέρες
            </button>
          </div>

          {mode === 'month' && (
            <label className="block space-y-1">
              <span className="text-[10px] text-primary-200/60 uppercase tracking-wide">Επιλογή μήνα</span>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full bg-primary-500/10 border border-primary-300/25 rounded-xl p-2.5 text-sm text-white focus:outline-none focus:border-primary-400/30"
              >
                {availableMonths.map((ym) => (
                  <option key={ym} value={ym} className="bg-base-800 text-white">
                    {formatMonthOption(ym)}
                  </option>
                ))}
              </select>
            </label>
          )}

          {mode === 'week' && (
            <label className="block space-y-1">
              <span className="text-[10px] text-primary-200/60 uppercase tracking-wide">Επιλογή εβδομάδας (Δευ–Κυρ)</span>
              <select
                value={selectedWeek}
                onChange={(e) => setSelectedWeek(e.target.value)}
                className="w-full bg-primary-500/10 border border-primary-300/25 rounded-xl p-2.5 text-sm text-white focus:outline-none focus:border-primary-400/30"
              >
                {availableWeeks.map((w) => (
                  <option key={w.weekStart} value={w.weekStart} className="bg-base-800 text-white">
                    {w.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {/* Summary-only toggle */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-primary-500/10 border border-primary-300/15">
            <span className="text-xs font-medium text-white">Μόνο σύνοψη</span>
            <button
              type="button"
              role="switch"
              aria-checked={summaryOnly}
              onClick={() => setSummaryOnly(!summaryOnly)}
              className={`toggle-pill shrink-0 ${summaryOnly ? 'toggle-pill-on' : 'toggle-pill-off'}`}
            >
              <span className={`toggle-knob ${summaryOnly ? 'toggle-knob-on' : ''}`} />
            </button>
          </div>

          {/* Direct structured day-by-day CSV / JSON download for selected period */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  exportPeriodCSV(activeRange, todayStr),
                  'text/csv;charset=utf-8',
                  `carlito-${fileSuffix}.csv`,
                )
              }
              className="btn-secondary py-2 px-3 text-xs flex items-center justify-center gap-1.5"
            >
              <Download size={14} /> CSV ανά ημέρα
            </button>
            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  exportPeriodJSON(activeRange, todayStr),
                  'application/json;charset=utf-8',
                  `carlito-${fileSuffix}.json`,
                )
              }
              className="btn-secondary py-2 px-3 text-xs flex items-center justify-center gap-1.5"
            >
              <Download size={14} /> JSON ανά ημέρα
            </button>
          </div>

          {/* Parts output */}
          <div className="space-y-3">
            {result.parts.map((part) => (
              <div key={part.index} className="p-3 rounded-xl bg-primary-500/10 border border-primary-300/25 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary-300">
                    {part.total > 1 ? `Μέρος ${part.index}/${part.total}` : part.title}
                  </span>
                  <span className="text-[10px] text-primary-200/60 tabular-nums">{part.text.length} χαρ.</span>
                </div>

                <textarea
                  ref={part.index === 1 ? fallbackRef : undefined}
                  readOnly
                  value={part.text}
                  rows={Math.min(10, Math.max(4, part.text.split('\n').length))}
                  className="w-full bg-primary-500/10 border border-primary-300/15 rounded-xl p-2.5 text-[11px] font-mono text-primary-100/85 focus:outline-none resize-y leading-relaxed"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyPart(part.index, part.text)}
                    className={`flex-1 min-w-[110px] py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all duration-200 ease-spring active:translate-y-0.5 ${
                      copiedPart === part.index
                        ? 'bg-gradient-to-b from-secondary-400 to-secondary-500 text-white shadow-[0_4px_0_#047857,0_8px_18px_rgba(52,211,153,0.3)]'
                        : 'btn-primary py-2.5'
                    }`}
                  >
                    {copiedPart === part.index ? (
                      <>
                        <Check size={14} /> Αντιγράφηκε
                      </>
                    ) : (
                      <>
                        <Copy size={14} /> Αντιγραφή
                      </>
                    )}
                  </button>

                  {canShare && (
                    <button
                      type="button"
                      onClick={() => handleShare(part.text, part.title)}
                      className="btn-secondary py-2 px-3 text-xs flex items-center justify-center gap-1.5"
                    >
                      <Share2 size={14} /> Κοινοποίηση
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      triggerDownload(
                        part.text,
                        'text/plain;charset=utf-8',
                        `carlito-feedback-${part.total > 1 ? `${fileSuffix}-part${part.index}` : fileSuffix}.txt`,
                      )
                    }
                    className="btn-secondary py-2 px-3 text-xs flex items-center justify-center gap-1.5"
                  >
                    <Download size={14} /> Λήψη .txt
                  </button>
                </div>
              </div>
            ))}

            {result.parts.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  triggerDownload(
                    result.fullText,
                    'text/plain;charset=utf-8',
                    `carlito-feedback-${fileSuffix}.txt`,
                  )
                }
                className="btn-secondary w-full text-xs flex items-center justify-center gap-1.5"
              >
                <Download size={14} /> Λήψη πλήρους .txt ({result.parts.length} μέρη)
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
