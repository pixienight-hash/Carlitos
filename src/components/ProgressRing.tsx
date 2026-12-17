import { useId, type ReactNode } from 'react';

interface ProgressRingProps {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  gradientColors?: [string, string];
  trackColor?: string;
  children?: ReactNode;
  label?: string;
  sublabel?: string;
  animate?: boolean;
  glow?: boolean;
}

export default function ProgressRing({
  value,
  max = 100,
  size = 120,
  strokeWidth = 8,
  color = '#F472A0',
  gradientColors,
  trackColor = 'rgba(255,255,255,0.07)',
  children,
  animate = true,
  glow = false,
}: ProgressRingProps) {
  const gradId = useId();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, Math.max(0, value / max));
  const offset = circumference * (1 - progress);
  const strokePaint = gradientColors ? `url(#${gradId})` : color;

  return (
    <div className="relative inline-flex max-w-full items-center justify-center" style={{ width: size, height: size, maxWidth: '100%' }}>
      {glow && (
        <div
          className="absolute inset-2 rounded-full blur-xl opacity-35 pointer-events-none transition-opacity duration-500"
          style={{
            background: gradientColors
              ? `radial-gradient(circle, ${gradientColors[0]}, ${gradientColors[1]})`
              : color,
          }}
        />
      )}
      <svg
        width={size}
        height={size}
        className="relative h-auto max-w-full -rotate-90"
        style={glow ? { filter: `drop-shadow(0 0 10px ${color}40)` } : undefined}
      >
        {gradientColors && (
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gradientColors[0]} />
              <stop offset="100%" stopColor={gradientColors[1]} />
            </linearGradient>
          </defs>
        )}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokePaint}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: animate ? 'stroke-dashoffset 0.9s cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {children}
      </div>
    </div>
  );
}
