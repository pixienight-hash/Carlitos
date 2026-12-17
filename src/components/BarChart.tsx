interface BarChartProps {
  data: { label: string; value: number; color?: string }[];
  height?: number;
  max?: number;
}

export default function BarChart({ data, height = 100, max }: BarChartProps) {
  const maxValue = max ?? Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="flex items-end justify-between gap-1" style={{ height }}>
      {data.map((item, i) => {
        const barHeight = Math.max(2, (item.value / maxValue) * height);
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full flex-1 flex items-end">
              <div
                className="w-full rounded-t-md transition-all duration-500 ease-out"
                style={{
                  height: barHeight,
                  backgroundColor: item.color ?? '#F472A0',
                  minHeight: 2,
                }}
              />
            </div>
            <span className="text-[9px] text-primary-200/60 font-medium">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}
