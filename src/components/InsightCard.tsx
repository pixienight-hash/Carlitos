interface InsightCardProps {
  icon: string;
  textEl: string;
}

import { Info, Droplet, Dumbbell, BookOpen, Sparkles } from 'lucide-react';

const iconMap: Record<string, typeof Info> = {
  info: Info,
  droplet: Droplet,
  dumbbell: Dumbbell,
  'book-open': BookOpen,
  sparkles: Sparkles,
};

export default function InsightCard({ icon, textEl }: InsightCardProps) {
  const Icon = iconMap[icon] ?? Info;

  return (
    <div className="neon-panel p-3.5 flex items-start gap-3 animate-slide-up">
      <div className="flex items-center justify-center w-8 h-8 rounded-2xl bg-primary-500/15 shrink-0 mt-0.5">
        <Icon size={16} className="text-primary-300" />
      </div>
      <p className="text-xs text-primary-100/85 leading-relaxed flex-1">{textEl}</p>
    </div>
  );
}
