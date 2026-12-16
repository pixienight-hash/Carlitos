import type { ExerciseIllustrationType } from '@/types';

interface Pose {
  h?: [number, number];
  f: number[][];
  e?: number[][];
  a?: string[];
}

const V = '#F9A8C9';
const B = '#60A5FA';
const G = '#7E6A78';

const pts = (n: number[]) => n.reduce<string[]>((s, v, i) => (i % 2 ? s : [...s, `${v},${n[i + 1]}`]), []).join(' ');

const up = (x: number, y: number, l = 14) => `M${x} ${y} L${x} ${y - l} M${x - 3} ${y - l + 4} L${x} ${y - l} L${x + 3} ${y - l + 4}`;
const down = (x: number, y: number, l = 14) => `M${x} ${y} L${x} ${y + l} M${x - 3} ${y + l - 4} L${x} ${y + l} L${x + 3} ${y + l - 4}`;
const left = (x: number, y: number, l = 12) => `M${x} ${y} L${x - l} ${y} M${x - l + 4} ${y - 3} L${x - l} ${y} L${x - l + 4} ${y + 3}`;
const right = (x: number, y: number, l = 12) => `M${x} ${y} L${x + l} ${y} M${x + l - 4} ${y - 3} L${x + l} ${y} L${x + l - 4} ${y + 3}`;

const STAND = [[40, 20, 40, 44], [40, 44, 34, 56, 34, 68], [40, 44, 46, 56, 46, 68]];

const POSES: Partial<Record<ExerciseIllustrationType, Pose>> = {
  deadlift: { h: [50, 18], f: [[44, 24, 30, 42], [30, 42, 34, 56, 30, 68], [44, 26, 42, 52]], e: [[26, 52, 58, 52]], a: [up(66, 58, 16)] },
  'leg-press': { h: [10, 44], f: [[14, 48, 26, 60, 40, 48, 54, 50]], e: [[58, 30, 58, 66], [6, 54, 22, 68]], a: [right(62, 50)] },
  'isometric-leg-press': { h: [10, 44], f: [[14, 48, 26, 60, 40, 48, 54, 50]], e: [[58, 30, 58, 66], [6, 54, 22, 68]], a: ['M64 40 L64 56 M70 40 L70 56'] },
  'hip-abduction': { h: [40, 16], f: [[40, 22, 40, 44], [40, 44, 30, 56, 24, 68], [40, 44, 50, 56, 56, 68]], e: [[26, 46, 54, 46]], a: [left(22, 56, 10), right(58, 56, 10)] },
  'cable-kickback': { h: [32, 16], f: [[34, 22, 36, 44], [36, 44, 36, 68], [36, 44, 50, 54, 60, 58], [34, 26, 26, 34, 20, 42]], e: [[14, 20, 14, 70]], a: [up(64, 52, 10)] },
  'hanging-knee-raise': { h: [40, 20], f: [[28, 10, 34, 24, 40, 28], [52, 10, 46, 24, 40, 28], [40, 26, 40, 46], [40, 46, 50, 50, 46, 60]], e: [[22, 10, 58, 10]], a: [up(62, 58, 12)] },
  'seated-row': { h: [26, 24], f: [[26, 30, 26, 52], [26, 52, 44, 56, 54, 56], [26, 36, 40, 42, 52, 42]], e: [[16, 62, 60, 62], [52, 42, 72, 42]], a: [left(66, 34)] },
  'overhead-press': { h: [40, 18], f: [...STAND, [40, 26, 28, 18, 30, 6], [40, 26, 52, 18, 50, 6]], e: [[24, 6, 56, 6]], a: [up(66, 28, 16)] },
  'lateral-raise': { h: [40, 14], f: [...STAND, [40, 24, 26, 26, 16, 24], [40, 24, 54, 26, 64, 24]], a: [up(14, 36, 10), up(66, 36, 10)] },
  'lat-pulldown': { h: [40, 22], f: [[40, 28, 40, 50], [40, 50, 34, 60, 34, 68], [40, 50, 46, 60, 46, 68], [40, 32, 28, 20, 24, 10], [40, 32, 52, 20, 56, 10]], e: [[16, 10, 64, 10]], a: [down(70, 10, 16)] },
  'face-pull': { h: [36, 18], f: [[36, 24, 36, 46], [36, 46, 32, 58, 32, 68], [36, 46, 42, 58, 42, 68], [36, 30, 46, 26, 52, 20]], e: [[52, 20, 74, 20]], a: [left(70, 30)] },
  'dead-bug': { h: [14, 46], f: [[20, 48, 46, 48], [46, 48, 52, 36, 62, 36], [46, 48, 70, 52], [24, 48, 24, 32], [24, 48, 10, 54]], e: [[6, 56, 76, 56]] },
  'leg-curl': { h: [12, 48], f: [[18, 50, 44, 50], [44, 50, 60, 50, 60, 34]], e: [[8, 56, 56, 56]], a: [up(68, 46, 12)] },
  'back-extension': { h: [48, 24], f: [[46, 28, 34, 44], [34, 44, 22, 62]], e: [[14, 68, 42, 52]], a: [up(60, 36, 14)] },
  'pallof-press': { h: [34, 14], f: [[34, 20, 34, 44], [34, 44, 30, 58, 30, 68], [34, 44, 40, 58, 40, 68], [34, 28, 44, 32, 54, 32]], e: [[70, 12, 70, 60], [54, 32, 70, 32]], a: [right(40, 22, 14)] },
  'rear-delt': { h: [52, 26], f: [[46, 30, 30, 46], [30, 46, 34, 58, 32, 68], [30, 46, 26, 58, 26, 68], [46, 32, 38, 46], [46, 32, 56, 44]], a: [up(60, 52, 10)] },
  'cable-crunch': { h: [42, 24], f: [[44, 30, 40, 48], [40, 48, 48, 64, 28, 64], [44, 30, 46, 22]], e: [[44, 6, 44, 20]], a: [down(56, 32, 14)] },
};

export function renderExtra(type: ExerciseIllustrationType, size: number) {
  const p = POSES[type];
  if (!p) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g stroke={G} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {(p.e ?? []).map((l, i) => <polyline key={i} points={pts(l)} />)}
      </g>
      {p.h && <circle cx={p.h[0]} cy={p.h[1]} r={6} fill={V} />}
      <g stroke={V} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
        {p.f.map((l, i) => <polyline key={i} points={pts(l)} />)}
      </g>
      <g stroke={B} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        {(p.a ?? []).map((d, i) => <path key={i} d={d} />)}
      </g>
    </svg>
  );
}
