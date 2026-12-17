import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Scale, TrendingDown, TrendingUp } from 'lucide-react';
import { formatShortDate } from '@/services/dates';
import {
  BODY_SCANS_EVENT,
  ensureInitialBodyScan,
  getSevenDayAverageWeight,
} from '@/services/goals';

interface WeightTrendChartProps {
  todayDate: string;
}

interface ScanWeightPoint {
  dateStr: string;
  date: Date;
  weight: number;
  fatPct?: number;
  muscleKg?: number;
}

function parseIsoDateLocal(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatNum(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
}

function formatAxisDate(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}`;
}

export default function WeightTrendChart({ todayDate }: WeightTrendChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [chartWidth, setChartWidth] = useState(320);
  const [scanRevision, setScanRevision] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => {
    const bump = () => setScanRevision((r) => r + 1);
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === 'carlito_body_scans') bump();
    };
    window.addEventListener(BODY_SCANS_EVENT, bump);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(BODY_SCANS_EVENT, bump);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.max(240, Math.floor(el.getBoundingClientRect().width));
      setChartWidth(next);
    };
    updateWidth();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const points: ScanWeightPoint[] = useMemo(() => {
    void scanRevision;
    const scans = ensureInitialBodyScan(todayDate);
    return Object.entries(scans)
      .filter(([, scan]) => typeof scan.weight === 'number' && Number.isFinite(scan.weight) && scan.weight > 0)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateStr, scan]) => ({
        dateStr,
        date: parseIsoDateLocal(dateStr),
        weight: scan.weight!,
        fatPct: scan.fatPct,
        muscleKg: scan.muscleKg,
      }));
  }, [todayDate, scanRevision]);

  const activePoint = useMemo(() => {
    if (points.length === 0) return null;
    if (selectedDate) {
      const found = points.find((p) => p.dateStr === selectedDate);
      if (found) return found;
    }
    return points[points.length - 1];
  }, [points, selectedDate]);

  useEffect(() => {
    const svgNode = svgRef.current;
    if (!svgNode || points.length === 0) return;

    const svg = d3.select(svgNode);
    svg.selectAll('*').remove();

    const height = 188;
    const margin = { top: 16, right: 16, bottom: 28, left: 40 };
    const innerWidth = Math.max(120, chartWidth - margin.left - margin.right);
    const innerHeight = height - margin.top - margin.bottom;

    svg.attr('viewBox', `0 0 ${chartWidth} ${height}`).attr('width', chartWidth).attr('height', height);

    const defs = svg.append('defs');
    const gradientId = 'd3-weight-area-gradient';
    const gradient = defs
      .append('linearGradient')
      .attr('id', gradientId)
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    gradient.append('stop').attr('offset', '0%').attr('stop-color', '#F472A0').attr('stop-opacity', 0.34);
    gradient.append('stop').attr('offset', '100%').attr('stop-color', '#F472A0').attr('stop-opacity', 0.02);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // Time domain (pad +-3 days when only 1 scan exists)
    const [minDate, maxDate] = d3.extent(points, (p) => p.date) as [Date, Date];
    const domainStart =
      points.length === 1 ? new Date(minDate.getTime() - 3 * 86400000) : minDate;
    const domainEnd =
      points.length === 1 ? new Date(maxDate.getTime() + 3 * 86400000) : maxDate;

    const xScale = d3.scaleTime().domain([domainStart, domainEnd]).range([0, innerWidth]);

    const weights = points.map((p) => p.weight);
    const rawMin = Math.min(...weights);
    const rawMax = Math.max(...weights);
    const targetWeight = 63;
    const showTargetLine = rawMin - targetWeight <= 10 && targetWeight - rawMax <= 10;

    const minYBase = showTargetLine ? Math.min(rawMin, targetWeight) : rawMin;
    const maxYBase = showTargetLine ? Math.max(rawMax, targetWeight) : rawMax;
    const span = maxYBase - minYBase;
    const padY = span > 0 ? Math.max(0.6, span * 0.2) : 1.5;

    const yScale = d3
      .scaleLinear()
      .domain([Math.max(0, minYBase - padY), maxYBase + padY])
      .nice(4)
      .range([innerHeight, 0]);

    // Horizontal grid lines
    const yTicks = yScale.ticks(4);
    g.append('g')
      .selectAll('line')
      .data(yTicks)
      .join('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', 'rgba(255,255,255,0.06)')
      .attr('stroke-dasharray', '3 3');

    // Trimester target reference line at 63 kg (final goal 59 kg) when close to data
    if (showTargetLine) {
      const targetY = yScale(targetWeight);
      g.append('line')
        .attr('x1', 0)
        .attr('x2', innerWidth)
        .attr('y1', targetY)
        .attr('y2', targetY)
        .attr('stroke', '#34D399')
        .attr('stroke-opacity', 0.45)
        .attr('stroke-width', 1.2)
        .attr('stroke-dasharray', '4 4');

      g.append('text')
        .attr('x', innerWidth - 2)
        .attr('y', targetY - 4)
        .attr('text-anchor', 'end')
        .attr('fill', '#6EE7B7')
        .attr('font-size', '9px')
        .attr('font-weight', '600')
        .text('Στόχος τριμήνου 63 kg');
    }

    // Y Axis
    const yAxis = d3
      .axisLeft(yScale)
      .ticks(4)
      .tickSize(0)
      .tickPadding(8)
      .tickFormat((d) => `${formatNum(Number(d))}`);

    const yAxisG = g.append('g').call(yAxis);
    yAxisG.select('.domain').remove();
    yAxisG.selectAll('text').attr('fill', '#9CA3AF').attr('font-size', '10px');

    // X Axis
    const tickCount = Math.min(5, Math.max(2, Math.floor(innerWidth / 62)));
    const xAxis = d3
      .axisBottom<Date>(xScale)
      .tickSize(0)
      .tickPadding(10)
      .tickFormat((d) => formatAxisDate(d as Date));

    if (points.length <= tickCount) {
      xAxis.tickValues(points.map((p) => p.date));
    } else {
      xAxis.ticks(tickCount);
    }

    const xAxisG = g.append('g').attr('transform', `translate(0,${innerHeight})`).call(xAxis);
    xAxisG.select('.domain').attr('stroke', 'rgba(255,255,255,0.08)');
    xAxisG.selectAll('text').attr('fill', '#9CA3AF').attr('font-size', '10px');

    // Area + Line when >= 2 points
    if (points.length >= 2) {
      const areaGen = d3
        .area<ScanWeightPoint>()
        .x((p) => xScale(p.date))
        .y0(innerHeight)
        .y1((p) => yScale(p.weight))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(points)
        .attr('fill', `url(#${gradientId})`)
        .attr('d', areaGen);

      const lineGen = d3
        .line<ScanWeightPoint>()
        .x((p) => xScale(p.date))
        .y((p) => yScale(p.weight))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(points)
        .attr('fill', 'none')
        .attr('stroke', '#F472A0')
        .attr('stroke-width', 2.5)
        .attr('stroke-linecap', 'round')
        .attr('stroke-linejoin', 'round')
        .attr('d', lineGen);
    }

    // Active guide line
    if (activePoint) {
      const ax = xScale(activePoint.date);
      g.append('line')
        .attr('x1', ax)
        .attr('x2', ax)
        .attr('y1', 0)
        .attr('y2', innerHeight)
        .attr('stroke', 'rgba(244,114,160,0.28)')
        .attr('stroke-dasharray', '2 3');
    }

    // Interactive points
    const dotsGroup = g.append('g');
    dotsGroup
      .selectAll<SVGGElement, ScanWeightPoint>('g.scan-dot')
      .data(points)
      .join('g')
      .attr('class', 'scan-dot')
      .style('cursor', 'pointer')
      .on('mouseenter', (_event, d) => setSelectedDate(d.dateStr))
      .on('click', (_event, d) => setSelectedDate(d.dateStr))
      .each(function (d) {
        const node = d3.select(this);
        const cx = xScale(d.date);
        const cy = yScale(d.weight);
        const isActive = activePoint?.dateStr === d.dateStr;

        if (isActive) {
          node
            .append('circle')
            .attr('cx', cx)
            .attr('cy', cy)
            .attr('r', 9)
            .attr('fill', '#F472A0')
            .attr('fill-opacity', 0.22);
        }

        node
          .append('circle')
          .attr('cx', cx)
          .attr('cy', cy)
          .attr('r', isActive ? 4.8 : 3.6)
          .attr('fill', isActive ? '#F9A8C9' : '#F472A0')
          .attr('stroke', '#0F172A')
          .attr('stroke-width', 1.6);

        // Larger invisible tap target for touch devices
        node
          .append('circle')
          .attr('cx', cx)
          .attr('cy', cy)
          .attr('r', 14)
          .attr('fill', 'transparent');
      });
  }, [points, chartWidth, activePoint]);

  const firstPoint = points[0] ?? null;
  const latestPoint = points[points.length - 1] ?? null;
  const totalDelta =
    firstPoint && latestPoint && points.length > 1
      ? Math.round((latestPoint.weight - firstPoint.weight) * 10) / 10
      : null;
  const avgDailyWeight = getSevenDayAverageWeight(todayDate);

  return (
    <div className="neon-panel p-4 space-y-3 animate-slide-up" style={{ animationDelay: '150ms' }}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <Scale size={14} className="text-primary-400" />
            <span className="label-sm">ΤΑΣΗ ΒΑΡΟΥΣ (MESCAN)</span>
          </div>
          <p className="text-[11px] text-primary-200/60 mt-0.5 tabular-nums">
            {avgDailyWeight !== null
              ? `Μ.ό. 7ημ ημερολογίου: ${avgDailyWeight.toFixed(1)} kg · Στόχος τριμήνου: 63 kg · τελικός 59 kg`
              : 'Στόχος τριμήνου: 63 kg · τελικός 59 kg · από ιστορικό μετρήσεων σώματος'}
          </p>
        </div>

        {totalDelta !== null && (
          <span
            className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums border ${
              totalDelta <= 0
                ? 'bg-secondary-500/15 text-primary-200 border-secondary-500/30'
                : 'bg-warning-500/15 text-primary-300 border-warning-500/30'
            }`}
          >
            {totalDelta <= 0 ? <TrendingDown size={12} /> : <TrendingUp size={12} />}
            {totalDelta > 0 ? '+' : ''}
            {formatNum(totalDelta)} kg
          </span>
        )}
      </div>

      {points.length === 0 ? (
        <div className="py-8 text-center text-primary-200/60 text-xs">
          Δεν υπάρχουν καταγεγραμμένες μετρήσεις σώματος (Mescan) ακόμα.
        </div>
      ) : (
        <>
          {/* Selected / Latest scan readout */}
          {activePoint && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-primary-500/10 border border-primary-300/15 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-primary-100/85 tabular-nums">{formatShortDate(activePoint.dateStr)}</span>
                <span className="text-base font-bold text-primary-200 tabular-nums">
                  {formatNum(activePoint.weight)} kg
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-primary-100/85 tabular-nums">
                {activePoint.fatPct !== undefined && <span>Λίπος {formatNum(activePoint.fatPct)}%</span>}
                {activePoint.muscleKg !== undefined && <span>Μύες {formatNum(activePoint.muscleKg)} kg</span>}
                <span className="text-primary-200/60">
                  ({points.length} {points.length === 1 ? 'μέτρηση' : 'μετρήσεις'})
                </span>
              </div>
            </div>
          )}

          {/* D3.js SVG Container */}
          <div ref={containerRef} className="w-full">
            <svg
              ref={svgRef}
              role="img"
              aria-label="Γράφημα τάσης βάρους από μετρήσεις σώματος"
              className="w-full overflow-visible block"
            />
          </div>

          {points.length === 1 && (
            <p className="text-[11px] text-primary-200/60 text-center">
              Πρόσθεσε τη νέα σου μέτρηση σώματος στους Στόχους για να σχεδιαστεί η γραμμή τάσης.
            </p>
          )}
        </>
      )}
    </div>
  );
}
