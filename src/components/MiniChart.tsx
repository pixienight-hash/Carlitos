interface MiniChartProps {
  data: number[];
  color?: string;
  height?: number;
  showDots?: boolean;
  fill?: boolean;
}

export default function MiniChart({
  data,
  color = '#F472A0',
  height = 60,
  showDots = false,
  fill = true,
}: MiniChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center text-xs text-primary-200/60" style={{ height }}>
        Δεν υπάρχουν δεδομένα
      </div>
    );
  }

  const width = 100;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const padding = 4;
  const chartHeight = height - padding * 2;

  const points = data.map((value, i) => {
    const x = (i / Math.max(data.length - 1, 1)) * width;
    const y = padding + chartHeight - ((value - min) / range) * chartHeight;
    return { x, y, value };
  });

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaD = `${pathD} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }} preserveAspectRatio="none">
      <defs>
        <linearGradient id={`gradient-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.3} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      {fill && <path d={areaD} fill={`url(#gradient-${color.replace('#', '')})`} />}
      <path d={pathD} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      {showDots && points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={1.5} fill={color} />
      ))}
    </svg>
  );
}
