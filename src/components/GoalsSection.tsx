import { useState } from 'react';
import {
  Activity,
  Calendar,
  Dumbbell,
  Plus,
  Ruler,
  Scale,
  Target,
  TrendingUp,
} from 'lucide-react';
import BodyScanModal from '@/components/BodyScanModal';
import { useApp } from '@/context/AppContext';
import { formatShortDate } from '@/services/dates';
import { computeAllGoals, saveGoalsConfig } from '@/services/goals';
import type { BodyScan, ComputedGoal, GoalStatus } from '@/types';

const statusChipClass: Record<GoalStatus, string> = {
  'on-track': 'bg-secondary-500/15 text-secondary-300 border border-secondary-500/30',
  behind: 'bg-warning-500/15 text-warning-400 border border-warning-500/30',
  'no-data': 'bg-white/5 text-gray-400 border border-white/10',
};

const barColorClass: Record<GoalStatus, string> = {
  'on-track': 'bg-secondary-400',
  behind: 'bg-warning-400',
  'no-data': 'bg-base-400',
};

type ScanMetricKey = 'weight' | 'fatPct' | 'fatKg' | 'muscleKg';
type HorizonKey = '1m' | '3m' | '6m';
type GoalTab = 'body' | 'strength' | 'knee';

const SCAN_METRICS: { key: ScanMetricKey; label: string; unit: string; color: string }[] = [
  { key: 'weight', label: 'Βάρος', unit: 'kg', color: '#34D399' },
  { key: 'fatPct', label: 'Λίπος %', unit: '%', color: '#F59E0B' },
  { key: 'fatKg', label: 'Μάζα λίπους', unit: 'kg', color: '#FB7185' },
  { key: 'muscleKg', label: 'Μυϊκή μάζα', unit: 'kg', color: '#F472A0' },
];

function formatNum(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
}

function GoalRow({ goal, horizon }: { goal: ComputedGoal; horizon: HorizonKey }) {
  const targetLabel =
    horizon === '1m'
      ? goal.target1mLabel
      : horizon === '3m'
        ? goal.target3mLabel
        : goal.target6mLabel ?? goal.target3mLabel;

  const targetTitle =
    horizon === '1m' ? 'Στόχος 1μ' : horizon === '3m' ? 'Στόχος 3μ' : 'Στόχος 6μ';

  const targetColor =
    horizon === '1m' ? 'text-gray-100' : horizon === '3m' ? 'text-secondary-300' : 'text-info-300';

  return (
    <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.07] space-y-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-gray-100 leading-snug truncate">{goal.title}</h4>
        <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${statusChipClass[goal.status]}`}>
          {goal.status === 'no-data' ? 'Χωρίς δεδ.' : goal.statusLabel}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5 text-xs">
        <div className="px-2.5 py-1.5 rounded-xl bg-white/[0.03]">
          <span className="text-[10px] text-gray-400 block">Έναρξη</span>
          <span className="font-semibold text-gray-200 tabular-nums text-[11px]">{goal.startLabel}</span>
        </div>
        <div className="px-2.5 py-1.5 rounded-xl bg-primary-500/15 border border-primary-300/25">
          <span className="text-[10px] text-primary-200/85 block">Τώρα</span>
          <span className="font-bold text-primary-100 tabular-nums text-[11px]">{goal.currentLabel}</span>
        </div>
        <div className="px-2.5 py-1.5 rounded-xl bg-white/[0.03]">
          <span className="text-[10px] text-gray-400 block">{targetTitle}</span>
          <span className={`font-semibold tabular-nums text-[11px] ${targetColor}`}>{targetLabel}</span>
        </div>
      </div>

      <div className="h-2 rounded-full bg-base-500/60 overflow-hidden shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]">
        <div
          className={`h-full rounded-full transition-all duration-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] ${barColorClass[goal.status]}`}
          style={{ width: `${goal.progress}%` }}
        />
      </div>

      {goal.note && <p className="text-[11px] text-gray-400 leading-snug">{goal.note}</p>}
    </div>
  );
}

function BodyCompositionTrendChart({
  scans,
  metric,
  unit,
  color,
}: {
  scans: { date: string; scan: BodyScan }[];
  metric: ScanMetricKey;
  unit: string;
  color: string;
}) {
  const pointsData = scans
    .map((item) => ({ date: item.date, value: item.scan[metric] }))
    .filter((p): p is { date: string; value: number } => typeof p.value === 'number' && Number.isFinite(p.value));

  if (pointsData.length === 0) {
    return (
      <div className="h-20 flex items-center justify-center text-xs text-gray-500 rounded-xl bg-base-600/30 border border-white/5">
        Δεν υπάρχουν καταγραφές για αυτόν τον δείκτη.
      </div>
    );
  }

  const values = pointsData.map((p) => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const spread = rawMax - rawMin;
  const pad = spread > 0 ? spread * 0.25 : Math.max(0.5, rawMax * 0.03);
  const minVal = rawMin - pad;
  const maxVal = rawMax + pad;
  const range = maxVal - minVal || 1;

  const width = 260;
  const height = 68;
  const padX = 12;
  const padY = 10;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const coords = pointsData.map((p, idx) => {
    const x = pointsData.length === 1 ? width / 2 : padX + (idx / (pointsData.length - 1)) * innerW;
    const y = padY + innerH - ((p.value - minVal) / range) * innerH;
    return { x, y, ...p };
  });

  const pathD = coords.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const firstVal = pointsData[0].value;
  const latestVal = pointsData[pointsData.length - 1].value;
  const diff = Math.round((latestVal - firstVal) * 10) / 10;

  return (
    <div className="p-3 rounded-xl bg-base-600/40 border border-white/5 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-400">
          Τελευταία: <strong className="text-gray-100 tabular-nums">{formatNum(latestVal)} {unit}</strong>
        </span>
        <span className="text-[11px] text-gray-400 tabular-nums">
          {pointsData.length > 1
            ? `Μεταβολή: ${diff > 0 ? '+' : ''}${formatNum(diff)} ${unit}`
            : `${formatShortDate(pointsData[0].date)} (1η μέτρηση)`}
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-16 overflow-visible">
        <line
          x1={padX}
          y1={height / 2}
          x2={width - padX}
          y2={height / 2}
          stroke="rgba(255,255,255,0.06)"
          strokeDasharray="3 3"
        />
        {coords.length > 1 && (
          <path d={pathD} fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        )}
        {coords.map((p) => (
          <g key={p.date}>
            <circle cx={p.x} cy={p.y} r={3.5} fill={color} stroke="#0F172A" strokeWidth={1.2} />
          </g>
        ))}
      </svg>

      <div className="flex items-center justify-between text-[10px] text-gray-500 tabular-nums">
        <span>{formatShortDate(pointsData[0].date)} ({formatNum(firstVal)}{unit})</span>
        {pointsData.length > 1 && (
          <span>{formatShortDate(pointsData[pointsData.length - 1].date)} ({formatNum(latestVal)}{unit})</span>
        )}
      </div>
    </div>
  );
}

export default function GoalsSection() {
  const { todayDate: today } = useApp();
  const [, setRevision] = useState(0);

  const [horizon, setHorizon] = useState<HorizonKey>('3m');
  const [activeTab, setActiveTab] = useState<GoalTab>('body');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [activeMetric, setActiveMetric] = useState<ScanMetricKey>('weight');
  const [scanModalOpen, setScanModalOpen] = useState(false);

  const {
    config,
    milestones,
    goals,
    measurementGoals,
    exerciseGoals,
    kneeGoals,
    bodyCompositionRows,
    latestScan,
    allScans,
  } = computeAllGoals(today);

  const weightGoal = goals[0];
  const activeGoals = goals.filter((g) => g.status !== 'no-data');
  const onTrackCount = activeGoals.filter((g) => g.status === 'on-track').length;

  const handleStartDateChange = (nextDate: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) return;
    saveGoalsConfig({ startDate: nextDate });
    setRevision((r) => r + 1);
  };

  const selectedMetricMeta = SCAN_METRICS.find((m) => m.key === activeMetric) ?? SCAN_METRICS[0];

  const horizonOptions: { key: HorizonKey; label: string; date: string }[] = [
    { key: '1m', label: '1 μήνας', date: formatShortDate(milestones.month1Date) },
    { key: '3m', label: '3 μήνες', date: formatShortDate(milestones.month3Date) },
    { key: '6m', label: '6 μήνες', date: formatShortDate(milestones.month6Date) },
  ];

  return (
    <div className="space-y-3.5 animate-slide-up">
      {/* Compact Header + Quick Action + Horizon Selector */}
      <div className="card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Target size={16} className="text-primary-400 shrink-0" />
            <span className="label-sm">ΣΤΟΧΟΙ</span>
            {activeGoals.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-secondary-500/15 text-secondary-300 border border-secondary-500/25 tabular-nums">
                {onTrackCount}/{activeGoals.length} στην πορεία
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowDatePicker((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] text-gray-400 hover:text-gray-200 px-2 py-1 rounded-lg bg-white/5 transition-colors tabular-nums"
          >
            <Calendar size={11} />
            <span>Έναρξη {formatShortDate(config.startDate)}</span>
          </button>
        </div>

        {showDatePicker && (
          <label className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-base-600/40 border border-white/5 animate-fade-in">
            <span className="text-xs text-gray-400">Ημερομηνία έναρξης στόχων</span>
            <input
              type="date"
              value={config.startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              className="bg-base-700 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-primary-400/40"
            />
          </label>
        )}

        {/* Prominent 1-tap button to open Body Scan Overlay Modal */}
        <button
          type="button"
          onClick={() => setScanModalOpen(true)}
          className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-primary-500/20 to-rose-500/15 hover:from-primary-500/30 hover:to-rose-500/25 border border-primary-300/35 text-primary-100 text-xs font-bold flex items-center justify-between gap-2 transition-all duration-200 ease-spring active:scale-[0.98] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
        >
          <span className="inline-flex items-center gap-2">
            <Plus size={15} className="text-primary-200" />
            Καταγραφή μέτρησης σώματος (Mescan &amp; Μεζούρα)
          </span>
          {latestScan && (
            <span className="text-[10px] text-primary-200/85 tabular-nums shrink-0">
              Τελ. {formatShortDate(latestScan.date)}
            </span>
          )}
        </button>

        {/* Horizon selector */}
        <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-white/[0.04] border border-white/[0.06]">
          {horizonOptions.map((opt) => {
            const active = horizon === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setHorizon(opt.key)}
                aria-pressed={active}
                className={`py-1.5 px-2 rounded-xl text-center transition-all duration-200 ease-spring active:scale-95 ${
                  active
                    ? 'bg-gradient-to-r from-primary-500/25 to-rose-500/20 text-primary-100 border border-primary-300/40 shadow-[0_3px_10px_rgba(244,114,160,0.2)]'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                <span className="text-xs font-bold block leading-tight">{opt.label}</span>
                <span className="text-[10px] opacity-80 tabular-nums block">{opt.date}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-base-700/85 border border-white/[0.08]">
        <button
          type="button"
          onClick={() => setActiveTab('body')}
          aria-pressed={activeTab === 'body'}
          className={`h-9 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all duration-200 ease-spring active:scale-95 ${
            activeTab === 'body'
              ? 'bg-gradient-to-r from-primary-500/25 to-rose-500/20 text-primary-100 border border-primary-300/40 shadow-[0_3px_10px_rgba(244,114,160,0.2)]'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <Scale size={13} /> Σώμα
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('strength')}
          aria-pressed={activeTab === 'strength'}
          className={`h-9 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all duration-200 ease-spring active:scale-95 ${
            activeTab === 'strength'
              ? 'bg-gradient-to-r from-primary-500/25 to-rose-500/20 text-primary-100 border border-primary-300/40 shadow-[0_3px_10px_rgba(244,114,160,0.2)]'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <Dumbbell size={13} /> Δύναμη
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('knee')}
          aria-pressed={activeTab === 'knee'}
          className={`h-9 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all duration-200 ease-spring active:scale-95 ${
            activeTab === 'knee'
              ? 'bg-gradient-to-r from-primary-500/25 to-rose-500/20 text-primary-100 border border-primary-300/40 shadow-[0_3px_10px_rgba(244,114,160,0.2)]'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <Activity size={13} /> Γόνατο
        </button>
      </div>

      {/* TAB 1: BODY COMPOSITION + WEIGHT + TAPE MEASUREMENTS */}
      {activeTab === 'body' && (
        <div className="space-y-3.5 animate-fade-in">
          <div className="card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scale size={15} className="text-primary-400" />
                <span className="label-sm">ΣΥΣΤΑΣΗ ΣΩΜΑΤΟΣ (MESCAN)</span>
              </div>
              <button
                type="button"
                onClick={() => setScanModalOpen(true)}
                className="text-[11px] font-semibold text-primary-300 hover:text-primary-200"
              >
                + Νέα μέτρηση
              </button>
            </div>

            <div className="divide-y divide-white/5 rounded-xl bg-base-600/35 border border-white/5 overflow-hidden">
              <div className="grid grid-cols-3 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-gray-500 bg-white/[0.02]">
                <span>Δείκτης</span>
                <span className="text-center">Τώρα</span>
                <span className="text-right">
                  {horizon === '1m' ? 'Στόχος 1μ' : horizon === '3m' ? 'Στόχος 3μ' : 'Στόχος 6μ'}
                </span>
              </div>
              {bodyCompositionRows.map((row) => {
                const targetVal =
                  horizon === '1m' ? row.target1m : horizon === '3m' ? row.target3m : row.target6m;
                return (
                  <div key={row.id} className="grid grid-cols-3 items-center px-3 py-2 text-xs">
                    <span className="text-gray-200 font-medium">{row.title}</span>
                    <span className="text-center font-bold text-primary-200 tabular-nums">{row.currentLabel}</span>
                    <span className="text-right font-semibold text-secondary-300 tabular-nums">{targetVal}</span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {SCAN_METRICS.map((m) => {
                  const selected = activeMetric === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setActiveMetric(m.key)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        selected
                          ? 'bg-primary-500/20 text-primary-300 border border-primary-400/40'
                          : 'bg-base-600/40 text-gray-400 border border-white/5 hover:text-gray-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
              <BodyCompositionTrendChart
                scans={allScans}
                metric={selectedMetricMeta.key}
                unit={selectedMetricMeta.unit}
                color={selectedMetricMeta.color}
              />
            </div>

            <p className="text-[11px] text-gray-500 leading-relaxed">
              Οι συσκευές ανάλυσης έχουν περιθώριο σφάλματος (3–5 μονάδες στο % λίπους). Σύγκρινε στην ίδια συσκευή, την ίδια ώρα (νηστική), και κρίνε τη συνολική τάση.
            </p>
          </div>

          <div className="card p-4 space-y-2.5">
            <div className="flex items-center gap-2">
              <TrendingUp size={15} className="text-secondary-400" />
              <span className="label-sm">ΣΤΟΧΟΣ ΒΑΡΟΥΣ</span>
            </div>
            <GoalRow goal={weightGoal} horizon={horizon} />
          </div>

          <div className="card p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Ruler size={15} className="text-info-400" />
                <span className="label-sm">ΜΕΤΡΗΣΕΙΣ ΜΕΖΟΥΡΑΣ</span>
              </div>
              <button
                type="button"
                onClick={() => setScanModalOpen(true)}
                className="text-[11px] font-semibold text-primary-300 hover:text-primary-200"
              >
                + Καταγραφή
              </button>
            </div>
            <div className="space-y-2">
              {measurementGoals.map((g) => (
                <GoalRow key={g.id} goal={g} horizon={horizon} />
              ))}
            </div>
            <p className="text-[11px] text-gray-500 leading-relaxed">
              Μυϊκή αύξηση ~0,3–0,8 kg σε 3 μήνες (ενδεικτική σημείωση).
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: STRENGTH & SKILL GOALS */}
      {activeTab === 'strength' && (
        <div className="card p-4 space-y-2.5 animate-fade-in">
          <div className="flex items-center justify-between gap-2">
            <span className="label-sm">ΣΤΟΧΟΙ ΔΥΝΑΜΗΣ &amp; ΔΕΞΙΟΤΗΤΩΝ</span>
            <span className="text-[10px] text-gray-500">Καλύτερη καταγραφή</span>
          </div>
          <div className="space-y-2">
            {exerciseGoals.map((g) => (
              <GoalRow key={g.id} goal={g} horizon={horizon} />
            ))}
          </div>
          <p className="text-[11px] text-gray-400 leading-relaxed p-3 rounded-xl bg-primary-500/5 border border-primary-400/15">
            Μια αυστηρή έλξη (pull-up) χωρίς βοήθεια δεν αναμένεται πριν τον 4ο–6ο μήνα. Η πρόοδος δεν είναι γραμμική — 2 σταθερές εβδομάδες είναι απολύτως φυσιολογικές.
          </p>
        </div>
      )}

      {/* TAB 3: KNEE GOALS */}
      {activeTab === 'knee' && (
        <div className="card p-4 space-y-2.5 animate-fade-in">
          <div className="flex items-center gap-2">
            <Activity size={15} className="text-danger-400" />
            <span className="label-sm">ΣΤΟΧΟΙ ΓΟΝΑΤΟΣ</span>
          </div>
          <div className="space-y-2">
            {kneeGoals.map((g) => (
              <GoalRow key={g.id} goal={g} horizon={horizon} />
            ))}
          </div>
        </div>
      )}

      {/* Unified Pre-filled Overlay Modal */}
      {scanModalOpen && (
        <BodyScanModal
          todayDate={today}
          onSaved={() => setRevision((r) => r + 1)}
          onClose={() => setScanModalOpen(false)}
        />
      )}
    </div>
  );
}
