import type { Achievement } from '@/types';
import { Lock, Trophy, Flame, Medal, Droplet, Dumbbell } from 'lucide-react';

interface AchievementCardProps {
  achievement: Achievement;
}

const iconMap: Record<string, typeof Trophy> = {
  trophy: Trophy,
  flame: Flame,
  medal: Medal,
  droplet: Droplet,
  dumbbell: Dumbbell,
};

export default function AchievementCard({ achievement }: AchievementCardProps) {
  const Icon = iconMap[achievement.icon] ?? Trophy;
  const progress = achievement.target
    ? Math.min(100, Math.round(((achievement.progress ?? 0) / achievement.target) * 100))
    : 0;

  return (
    <div
      className={`card p-4 transition-all duration-300 ${
        achievement.unlocked
          ? 'border-warning-400/35 bg-gradient-to-br from-amber-500/10 via-base-700/85 to-base-800/90 shadow-[0_8px_24px_rgba(251,191,36,0.12)]'
          : 'opacity-80'
      }`}
    >
      <div className="flex items-center gap-3.5">
        <div
          className={`flex items-center justify-center w-12 h-12 rounded-2xl shrink-0 border ${
            achievement.unlocked
              ? 'bg-gradient-to-br from-amber-400/25 to-orange-500/15 border-amber-300/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
              : 'bg-base-500/50 border-white/5'
          }`}
        >
          {achievement.unlocked ? (
            <Icon size={22} className="text-amber-300" />
          ) : (
            <Lock size={18} className="text-gray-500" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-bold text-sm text-gray-100 truncate">{achievement.nameEl}</h4>
            {achievement.unlocked && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-200 border border-amber-300/30 shrink-0">
                ✓ Ξεκλείδωτο
              </span>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-0.5">{achievement.descriptionEl}</p>
        </div>
      </div>
      {!achievement.unlocked && achievement.target && (
        <div className="mt-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-400 tabular-nums">{achievement.progress ?? 0} / {achievement.target}</span>
            <span className="text-xs font-semibold text-primary-300 tabular-nums">{progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-base-500/60 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary-400 to-amber-300 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
