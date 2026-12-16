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
    <div className="card p-3 flex items-start gap-3 animate-slide-up">
      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-info-500/10 shrink-0 mt-0.5">
        <Icon size={16} className="text-info-400" />
      </div>
      <p className="text-xs text-gray-300 leading-relaxed flex-1">{textEl}</p>
    </div>
  );
}
