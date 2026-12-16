import type { ExerciseIllustrationType } from '@/types';
import { renderExtra } from './MoreIllustrations';

interface ExerciseIllustrationProps {
  type: ExerciseIllustrationType;
  size?: number;
}

const FIGURE_COLOR = '#F9A8C9';
const ACCENT_COLOR = '#34D399';
const ARROW_COLOR = '#60A5FA';

function Figure({ children, size = 72 }: { children: React.ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      {children}
    </svg>
  );
}

function Head({ cx = 40, cy = 14, r = 6 }: { cx?: number; cy?: number; r?: number }) {
  return <circle cx={cx} cy={cy} r={r} fill={FIGURE_COLOR} />;
}

function Body({ x1 = 40, y1 = 20, x2 = 40, y2 = 45 }: { x1?: number; y1?: number; x2?: number; y2?: number }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={FIGURE_COLOR} strokeWidth={3} strokeLinecap="round" />;
}

function Arm({ x1, y1, x2, y2, x3, y3 }: { x1: number; y1: number; x2: number; y2: number; x3: number; y3: number }) {
  return (
    <>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={FIGURE_COLOR} strokeWidth={2.5} strokeLinecap="round" />
      <line x1={x2} y1={y2} x2={x3} y2={y3} stroke={FIGURE_COLOR} strokeWidth={2.5} strokeLinecap="round" />
    </>
  );
}

function Leg({ x1, y1, x2, y2, x3, y3 }: { x1: number; y1: number; x2: number; y2: number; x3: number; y3: number }) {
  return (
    <>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={FIGURE_COLOR} strokeWidth={2.5} strokeLinecap="round" />
      <line x1={x2} y1={y2} x2={x3} y2={y3} stroke={FIGURE_COLOR} strokeWidth={2.5} strokeLinecap="round" />
    </>
  );
}

function ArrowDown({ x, y, length = 14, color = ARROW_COLOR }: { x: number; y: number; length?: number; color?: string }) {
  return (
    <g stroke={color} strokeWidth={1.5} strokeLinecap="round" fill="none">
      <line x1={x} y1={y} x2={x} y2={y + length} />
      <polyline points={`${x - 3},${y + length - 4} ${x},${y + length} ${x + 3},${y + length - 4}`} />
    </g>
  );
}

function ArrowUp({ x, y, length = 14, color = ARROW_COLOR }: { x: number; y: number; length?: number; color?: string }) {
  return (
    <g stroke={color} strokeWidth={1.5} strokeLinecap="round" fill="none">
      <line x1={x} y1={y} x2={x} y2={y - length} />
      <polyline points={`${x - 3},${y - length + 4} ${x},${y - length} ${x + 3},${y - length + 4}`} />
    </g>
  );
}

function CurvedArrow({ path, color = ARROW_COLOR }: { path: string; color?: string }) {
  return <path d={path} stroke={color} strokeWidth={1.5} strokeLinecap="round" fill="none" />;
}

function Ground({ y = 68, width = 60, cx = 40 }: { y?: number; width?: number; cx?: number }) {
  return <line x1={cx - width / 2} y1={y} x2={cx + width / 2} y2={y} stroke="#3B3D52" strokeWidth={2} strokeLinecap="round" />;
}

export default function ExerciseIllustration({ type, size = 72 }: ExerciseIllustrationProps) {
  const extra = renderExtra(type, size);
  if (extra) return extra;
  switch (type) {
    case 'goblet-squat':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <Head cx={40} cy={22} />
          <Body x1={40} y1={28} x2={40} y2={42} />
          <Arm x1={40} y1={30} x2={32} y2={40} x3={36} y3={48} />
          <Arm x1={40} y1={30} x2={48} y2={40} x3={44} y3={48} />
          <Leg x1={40} y1={42} x2={30} y2={56} x3={30} y3={68} />
          <Leg x1={40} y1={42} x2={50} y2={56} x3={50} y3={68} />
          <ArrowDown x={62} y={20} length={20} />
        </Figure>
      );

    case 'terminal-knee-extension':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <Head cx={40} cy={14} />
          <Body x1={40} y1={20} x2={40} y2={48} />
          <Arm x1={40} y1={24} x2={30} y2={34} x3={28} y3={44} />
          <Arm x1={40} y1={24} x2={50} y2={34} x3={52} y3={44} />
          <Leg x1={40} y1={48} x2={34} y2={58} x3={34} y3={68} />
          <Leg x1={40} y1={48} x2={48} y2={56} x3={58} y3={50} />
          <ArrowUp x={62} y={56} length={14} />
        </Figure>
      );

    case 'bulgarian-split-squat':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <Head cx={36} cy={16} />
          <Body x1={36} y1={22} x2={36} y2={42} />
          <Arm x1={36} y1={26} x2={28} y2={36} x3={26} y3={46} />
          <Arm x1={36} y1={26} x2={44} y2={36} x3={46} y3={46} />
          <Leg x1={36} y1={42} x2={28} y2={56} x3={28} y3={68} />
          <Leg x1={36} y1={42} x2={44} y2={50} x3={52} y3={44} />
          <rect x={54} y={44} width={4} height={24} rx={1} fill="#3B3D52" />
          <ArrowDown x={20} y={14} length={18} />
        </Figure>
      );

    case 'spanish-squat':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <Head cx={40} cy={28} />
          <Body x1={40} y1={34} x2={40} y2={46} />
          <Arm x1={40} y1={38} x2={30} y2={44} x3={28} y3={52} />
          <Arm x1={40} y1={38} x2={50} y2={44} x3={52} y3={52} />
          <Leg x1={40} y1={46} x2={30} y2={58} x3={30} y3={68} />
          <Leg x1={40} y1={46} x2={50} y2={58} x3={50} y3={68} />
          <line x1={24} y1={56} x2={24} y2={68} stroke={ACCENT_COLOR} strokeWidth={2} strokeLinecap="round" />
          <line x1={56} y1={56} x2={56} y2={68} stroke={ACCENT_COLOR} strokeWidth={2} strokeLinecap="round" />
        </Figure>
      );

    case 'step-down':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <Head cx={42} cy={16} />
          <Body x1={42} y1={22} x2={42} y2={42} />
          <Arm x1={42} y1={26} x2={34} y2={36} x3={32} y3={46} />
          <Arm x1={42} y1={26} x2={50} y2={36} x3={52} y3={46} />
          <Leg x1={42} y1={42} x2={48} y2={56} x3={48} y3={68} />
          <Leg x1={42} y1={42} x2={36} y2={50} x3={28} y3={58} />
          <rect x={16} y={56} width={24} height={14} rx={2} fill="#2A2C42" stroke="#3B3D52" strokeWidth={1} />
          <ArrowDown x={28} y={44} length={12} />
        </Figure>
      );

    case 'wall-sit':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <line x1={12} y1={10} x2={12} y2={70} stroke="#3B3D52" strokeWidth={3} strokeLinecap="round" />
          <Head cx={24} cy={22} />
          <Body x1={24} y1={28} x2={24} y2={46} />
          <Arm x1={24} y1={32} x2={16} y2={40} x3={14} y3={50} />
          <Arm x1={24} y1={32} x2={32} y2={40} x3={34} y3={50} />
          <Leg x1={24} y1={46} x2={24} y2={56} x3={24} y3={56} />
          <line x1={24} y1={56} x2={40} y2={56} stroke={FIGURE_COLOR} strokeWidth={2.5} strokeLinecap="round" />
          <line x1={40} y1={56} x2={40} y2={68} stroke={FIGURE_COLOR} strokeWidth={2.5} strokeLinecap="round" />
        </Figure>
      );

    case 'pull-ups':
      return (
        <Figure size={size}>
          <line x1={16} y1={8} x2={64} y2={8} stroke="#3B3D52" strokeWidth={3} strokeLinecap="round" />
          <Head cx={40} cy={18} />
          <Body x1={40} y1={24} x2={40} y2={48} />
          <Arm x1={40} y1={26} x2={32} y2={16} x3={28} y3={8} />
          <Arm x1={40} y1={26} x2={48} y2={16} x3={52} y3={8} />
          <Leg x1={40} y1={48} x2={34} y2={58} x3={34} y3={68} />
          <Leg x1={40} y1={48} x2={46} y2={58} x3={46} y3={68} />
          <ArrowUp x={62} y={40} length={16} />
        </Figure>
      );

    case 'dips':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <rect x={12} y={40} width={6} height={30} rx={2} fill="#2A2C42" />
          <rect x={62} y={40} width={6} height={30} rx={2} fill="#2A2C42" />
          <Head cx={40} cy={20} />
          <Body x1={40} y1={26} x2={40} y2={44} />
          <Arm x1={40} y1={28} x2={30} y2={38} x3={18} y3={42} />
          <Arm x1={40} y1={28} x2={50} y2={38} x3={62} y3={42} />
          <Leg x1={40} y1={44} x2={34} y2={56} x3={34} y3={68} />
          <Leg x1={40} y1={44} x2={46} y2={56} x3={46} y3={68} />
          <ArrowDown x={40} y={14} length={16} />
        </Figure>
      );

    case 'l-sit':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <Head cx={40} cy={28} />
          <Body x1={40} y1={34} x2={40} y2={48} />
          <Arm x1={40} y1={38} x2={32} y2={48} x3={32} y3={56} />
          <Arm x1={40} y1={38} x2={48} y2={48} x3={48} y3={56} />
          <line x1={40} y1={48} x2={64} y2={48} stroke={FIGURE_COLOR} strokeWidth={2.5} strokeLinecap="round" />
          <line x1={64} y1={48} x2={64} y2={58} stroke={FIGURE_COLOR} strokeWidth={2.5} strokeLinecap="round" />
          <line x1={40} y1={48} x2={40} y2={58} stroke={FIGURE_COLOR} strokeWidth={2.5} strokeLinecap="round" />
        </Figure>
      );

    case 'wall-handstand':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <line x1={64} y1={10} x2={64} y2={70} stroke="#3B3D52" strokeWidth={3} strokeLinecap="round" />
          <Head cx={44} cy={14} />
          <Body x1={44} y1={20} x2={44} y2={44} />
          <Arm x1={44} y1={22} x2={54} y2={16} x3={62} y3={12} />
          <Arm x1={44} y1={22} x2={34} y2={16} x3={26} y3={12} />
          <Leg x1={44} y1={44} x2={44} y2={58} x3={44} y3={58} />
          <line x1={44} y1={58} x2={56} y2={64} stroke={FIGURE_COLOR} strokeWidth={2.5} strokeLinecap="round" />
          <line x1={44} y1={58} x2={32} y2={64} stroke={FIGURE_COLOR} strokeWidth={2.5} strokeLinecap="round" />
        </Figure>
      );

    case 'push-ups':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <Head cx={22} cy={36} />
          <Body x1={22} y1={42} x2={48} y2={56} />
          <Arm x1={22} y1={42} x2={18} y2={52} x3={18} y3={66} />
          <Arm x1={22} y1={42} x2={28} y2={50} x3={28} y3={66} />
          <Leg x1={48} y1={56} x2={58} y2={60} x3={62} y3={68} />
          <ArrowUp x={14} y={56} length={14} />
        </Figure>
      );

    case 'hollow-body-hold':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <Head cx={18} cy={38} />
          <Body x1={18} y1={44} x2={48} y2={50} />
          <Arm x1={20} y1={46} x2={12} y2={38} x3={8} y3={30} />
          <Arm x1={20} y1={46} x2={28} y2={38} x3={32} y3={30} />
          <Leg x1={48} y1={50} x2={60} y2={40} x3={68} y3={32} />
          <CurvedArrow path="M 10 56 Q 40 62 66 42" />
        </Figure>
      );

    case 'clamshells':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <Head cx={18} cy={34} />
          <Body x1={18} y1={40} x2={44} y2={50} />
          <Arm x1={20} y1={42} x2={14} y2={48} x3={12} y3={58} />
          <Arm x1={20} y1={42} x2={26} y2={48} x3={28} y3={58} />
          <Leg x1={44} y1={50} x2={56} y2={44} x3={64} y3={42} />
          <CurvedArrow path="M 56 40 Q 60 36 64 38" />
        </Figure>
      );

    case 'romanian-deadlift':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <Head cx={28} cy={16} />
          <Body x1={28} y1={22} x2={38} y2={48} />
          <Arm x1={28} y1={26} x2={36} y2={40} x3={40} y3={56} />
          <Arm x1={28} y1={26} x2={20} y2={40} x3={16} y3={56} />
          <Leg x1={38} y1={48} x2={40} y2={60} x3={40} y3={68} />
          <Leg x1={38} y1={48} x2={46} y2={60} x3={46} y3={68} />
          <rect x={14} y={56} width={28} height={3} rx={1} fill={ACCENT_COLOR} />
          <ArrowDown x={52} y={16} length={20} />
        </Figure>
      );

    case 'hip-thrust':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <Head cx={16} cy={28} />
          <Body x1={16} y1={34} x2={40} y2={42} />
          <Arm x1={18} y1={36} x2={14} y2={44} x3={14} y3={56} />
          <Arm x1={18} y1={36} x2={24} y2={44} x3={24} y3={56} />
          <Leg x1={40} y1={42} x2={50} y2={50} x3={50} y3={68} />
          <Leg x1={40} y1={42} x2={46} y2={52} x3={46} y3={68} />
          <rect x={12} y={58} width={16} height={12} rx={2} fill="#2A2C42" />
          <ArrowUp x={40} y={38} length={14} />
        </Figure>
      );

    case 'lateral-band-walks':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <Head cx={40} cy={14} />
          <Body x1={40} y1={20} x2={40} y2={44} />
          <Arm x1={40} y1={24} x2={30} y2={32} x3={24} y3={40} />
          <Arm x1={40} y1={24} x2={50} y2={32} x3={56} y3={40} />
          <Leg x1={40} y1={44} x2={32} y2={58} x3={32} y3={68} />
          <Leg x1={40} y1={44} x2={48} y2={58} x3={48} y3={68} />
          <line x1={28} y1={60} x2={52} y2={60} stroke={ACCENT_COLOR} strokeWidth={2} strokeLinecap="round" />
          <ArrowDown x={64} y={50} length={14} />
        </Figure>
      );

    case 'single-leg-calf-raise':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <Head cx={40} cy={12} />
          <Body x1={40} y1={18} x2={40} y2={44} />
          <Arm x1={40} y1={22} x2={32} y2={32} x3={30} y3={42} />
          <Arm x1={40} y1={22} x2={48} y2={32} x3={50} y3={42} />
          <Leg x1={40} y1={44} x2={40} y2={60} x3={40} y3={68} />
          <Leg x1={40} y1={44} x2={48} y2={52} x3={56} y3={48} />
          <ArrowUp x={34} y={60} length={12} />
        </Figure>
      );

    case 'side-plank-leg-abduction':
      return (
        <Figure size={size}>
          <Ground y={70} />
          <Head cx={16} cy={34} />
          <Body x1={16} y1={40} x2={40} y2={56} />
          <Arm x1={18} y1={42} x2={14} y2={52} x3={14} y3={66} />
          <Arm x1={18} y1={42} x2={22} y2={34} x3={28} y3={30} />
          <Leg x1={40} y1={56} x2={54} y2={56} x3={64} y3={48} />
          <ArrowUp x={60} y={44} length={12} />
        </Figure>
      );

    case 'cycling':
      return (
        <Figure size={size}>
          <circle cx={24} cy={56} r={10} fill="none" stroke={FIGURE_COLOR} strokeWidth={2} />
          <circle cx={56} cy={56} r={10} fill="none" stroke={FIGURE_COLOR} strokeWidth={2} />
          <line x1={24} y1={56} x2={40} y2={40} stroke={FIGURE_COLOR} strokeWidth={2} strokeLinecap="round" />
          <line x1={56} y1={56} x2={40} y2={40} stroke={FIGURE_COLOR} strokeWidth={2} strokeLinecap="round" />
          <line x1={24} y1={56} x2={56} y2={56} stroke={FIGURE_COLOR} strokeWidth={2} strokeLinecap="round" />
          <Head cx={36} cy={16} />
          <Body x1={36} y1={22} x2={40} y2={40} />
          <Arm x1={36} y1={26} x2={44} y2={34} x3={50} y3={40} />
          <Leg x1={40} y1={40} x2={32} y2={50} x3={24} y3={56} />
        </Figure>
      );

    default:
      return (
        <Figure size={size}>
          <circle cx={40} cy={40} r={20} fill="none" stroke={FIGURE_COLOR} strokeWidth={2} />
          <text x={40} y={44} textAnchor="middle" fill={FIGURE_COLOR} fontSize={10}>?</text>
        </Figure>
      );
  }
}
