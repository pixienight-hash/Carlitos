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
      className={`neon-panel p-4 transition-all duration-300 ${
        achievement.unlocked
          ? 'border-primary-300/60 shadow-[0_0_22px_rgba(247,37,133,0.35)]'
          : 'opacity-80'
      }`}
    >
      <div className="flex items-center gap-3.5">
        <div
          className={`flex items-center justify-center w-12 h-12 rounded-2xl shrink-0 border ${
            achievement.unlocked
              ? 'bg-gradient-to-br from-primary-400/45 to-primary-800/35 border-primary-300/60 shadow-[0_0_16px_rgba(247,37,133,0.5)] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
              : 'bg-primary-500/10 border-primary-300/15'
          }`}
        >
          {achievement.unlocked ? (
            <Icon size={22} className="text-primary-200" />
          ) : (
            <Lock size={18} className="text-primary-200/60" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-bold text-sm text-white truncate">{achievement.nameEl}</h4>
            {achievement.unlocked && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/15 text-white border border-amber-300/30 shrink-0">
                ✓ Ξεκλείδωτο
              </span>
            )}
          </div>
          <p className="text-xs text-primary-100/85 mt-0.5">{achievement.descriptionEl}</p>
        </div>
      </div>
      {!achievement.unlocked && achievement.target && (
        <div className="mt-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-primary-100/85 tabular-nums">{achievement.progress ?? 0} / {achievement.target}</span>
            <span className="text-xs font-semibold text-primary-300 tabular-nums">{progress}%</span>
          </div>
          <div className="neon-bar-track !h-2.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary-300 via-primary-500 to-primary-700 shadow-[0_0_12px_rgba(247,37,133,0.7)] transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
