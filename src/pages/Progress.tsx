import { useApp } from '@/context/AppContext';
import {
  calculateDailyScore, getStreak, getWeeklyScore, getConsistencyWeek,
  getAverageWater, getAverageMood, getKneePainDays, getTrainingSessionsCompleted,
  getNutritionConsistency, getTrendData, generateInsights, getGermanStreak,
  getGermanDaysCompleted, getGermanWeeklyConsistency, getHeadacheStats, getHeadacheCorrelations,
} from '@/services/analytics';
import { dayLabels, dayOrder } from '@/data/workouts';
import { shiftDate } from '@/services/dates';
import ProgressRing from '@/components/ProgressRing';
import MiniChart from '@/components/MiniChart';
import BarChart from '@/components/BarChart';
import InsightCard from '@/components/InsightCard';
import GoalsSection from '@/components/GoalsSection';
import WeightTrendChart from '@/components/WeightTrendChart';
import { Flame, TrendingUp, Droplet, Dumbbell, BookOpen, Heart, Activity, Sparkles, Brain } from 'lucide-react';

export default function Progress() {
  const { todayDate, allEntries } = useApp();
  const streak = getStreak(todayDate);
  const weeklyScore = getWeeklyScore(todayDate);
  const consistency = getConsistencyWeek(todayDate);
  const avgWater = getAverageWater(7, todayDate);
  const avgMood = getAverageMood(7, todayDate);
  const kneePainDays = getKneePainDays(30, todayDate);
  const trainingSessions = getTrainingSessionsCompleted(30, todayDate);
  const nutritionConsistency = getNutritionConsistency(7, todayDate);
  const trendData = getTrendData(14, todayDate);
  const insights = generateInsights(todayDate);
  const germanStreak = getGermanStreak(todayDate);
  const germanDays = getGermanDaysCompleted();
  const germanWeekly = getGermanWeeklyConsistency(todayDate);
  const headache = getHeadacheStats(30, todayDate);
  const headacheInsights = getHeadacheCorrelations(todayDate);

  const consistencyColors: Record<string, string> = {
    green: 'bg-secondary-500',
    yellow: 'bg-warning-500',
    red: 'bg-danger-500',
    gray: 'bg-base-400',
  };

  const scoreBreakdown = [
    { label: 'Διατροφή', value: 0, color: '#34D399' },
    { label: 'Άσκηση', value: 0, color: '#F472A0' },
    { label: 'Πρωτεΐνη', value: 0, color: '#60A5FA' },
    { label: 'Νερό', value: 0, color: '#3B82F6' },
    { label: 'Γερμανικά', value: 0, color: '#F59E0B' },
    { label: 'Self-care', value: 0, color: '#FB7185' },
  ];

  // Calculate weekly averages for breakdown
  let weekNutrition = 0, weekExercise = 0, weekProtein = 0, weekWater = 0, weekGerman = 0, weekSelfCare = 0, weekDays = 0;
  for (let i = 0; i < 7; i++) {
    const dateStr = shiftDate(todayDate, -i);
    const entry = allEntries[dateStr];
    if (entry) {
      const score = calculateDailyScore(entry);
      weekNutrition += score.nutrition;
      weekExercise += score.training;
      weekProtein += score.protein;
      weekWater += score.hydration;
      weekGerman += score.german;
      weekSelfCare += score.selfCare;
      weekDays++;
    }
  }
  if (weekDays > 0) {
    scoreBreakdown[0].value = Math.round(weekNutrition / weekDays);
    scoreBreakdown[1].value = Math.round(weekExercise / weekDays);
    scoreBreakdown[2].value = Math.round(weekProtein / weekDays);
    scoreBreakdown[3].value = Math.round(weekWater / weekDays);
    scoreBreakdown[4].value = Math.round(weekGerman / weekDays);
    scoreBreakdown[5].value = Math.round(weekSelfCare / weekDays);
  }

  const scoreTrend = trendData.map(d => d.score);
  const moodTrend = trendData.map(d => d.mood ?? 0);
  const waterTrend = trendData.map(d => d.water * 100); // scale for visibility

  const nutritionBars = trendData.map((d, i) => ({
    label: `${i + 1}`,
    value: d.nutrition ? 100 : 0,
    color: '#34D399',
  }));

  const exerciseBars = trendData.map((d, i) => ({
    label: `${i + 1}`,
    value: d.exercise ? 100 : 0,
    color: '#F472A0',
  }));

  return (
    <div className="min-h-screen pb-nav">
      <div className="safe-top px-5 pt-6 pb-4">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-wide text-gradient-rose">Πρόοδος</h1>
      </div>

      <div className="px-5 space-y-4">
        {/* Top stats */}
        <div className="grid grid-cols-3 gap-2.5 animate-slide-up">
          <div className="card card-hover p-3 text-center">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/25 flex items-center justify-center mx-auto mb-1.5">
              <Flame size={16} className="text-amber-300" />
            </div>
            <p className="text-2xl font-extrabold tabular-nums text-amber-200">{streak}</p>
            <p className="text-[10px] font-semibold text-gray-400 mt-0.5">ΣΤΡΙΚ</p>
          </div>
          <div className="card card-hover p-3 text-center">
            <div className="w-8 h-8 rounded-xl bg-primary-500/15 border border-primary-400/25 flex items-center justify-center mx-auto mb-1.5">
              <TrendingUp size={16} className="text-primary-300" />
            </div>
            <p className="text-2xl font-extrabold tabular-nums text-primary-200">{weeklyScore}</p>
            <p className="text-[10px] font-semibold text-gray-400 mt-0.5">ΣΚΟΡ ΕΒΔ.</p>
          </div>
          <div className="card card-hover p-3 text-center">
            <div className="w-8 h-8 rounded-xl bg-secondary-500/15 border border-secondary-400/25 flex items-center justify-center mx-auto mb-1.5">
              <Sparkles size={16} className="text-secondary-300" />
            </div>
            <p className="text-2xl font-extrabold tabular-nums text-secondary-200">{nutritionConsistency}/7</p>
            <p className="text-[10px] font-semibold text-gray-400 mt-0.5">ΔΙΑΤΡΟΦΗ</p>
          </div>
        </div>

        {/* Weekly score ring */}
        <div className="card-hero p-5 animate-slide-up" style={{ animationDelay: '50ms' }}>
          <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-primary-400/15 blur-3xl pointer-events-none" />
          <span className="label-sm mb-4 block relative">ΕΒΔΟΜΑΔΙΑΙΟ ΣΚΟΡ</span>
          <div className="flex items-center justify-center mb-5 relative">
            <ProgressRing
              value={weeklyScore}
              size={142}
              strokeWidth={11}
              color="#F472A0"
              gradientColors={['#FDA4C5', '#F472A0']}
              glow
            >
              <span className="metric-xl text-white">{weeklyScore}</span>
              <span className="label-sm mt-0.5 text-primary-200/70">ΣΚΟΡ</span>
            </ProgressRing>
          </div>
          <div className="grid grid-cols-3 gap-2.5 relative">
            {scoreBreakdown.map((item) => (
              <div
                key={item.label}
                className="flex flex-col items-center gap-1 py-2 rounded-2xl bg-white/[0.03] border border-white/[0.05]"
              >
                <ProgressRing value={item.value} size={48} strokeWidth={4} color={item.color}>
                  <span className="text-xs font-bold tabular-nums">{item.value}</span>
                </ProgressRing>
                <span className="text-[10px] text-gray-400 font-semibold">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Consistency heatmap */}
        <div className="card p-4 animate-slide-up" style={{ animationDelay: '100ms' }}>
          <span className="label-sm mb-3 block">ΣΥΝΕΠΕΙΑ ΕΒΔΟΜΑΔΑΣ</span>
          <div className="flex items-center justify-between gap-1">
            {consistency.map((status, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[10px] text-gray-500 font-medium">{dayLabels[dayOrder[i]]}</span>
                <div className={`w-8 h-8 rounded-lg ${consistencyColors[status]} transition-all duration-300`} />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-3 mt-3">
            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-secondary-500" /><span className="text-[10px] text-gray-500">Εξαιρετική</span></div>
            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-warning-500" /><span className="text-[10px] text-gray-500">Μερική</span></div>
            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-danger-500" /><span className="text-[10px] text-gray-500">Δύσκολη</span></div>
            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-base-400" /><span className="text-[10px] text-gray-500">Καμία</span></div>
          </div>
        </div>

        {/* Weight trend line chart (D3.js from body scan entries) */}
        <WeightTrendChart todayDate={todayDate} />

        {/* Goals ("Στόχοι") */}
        <GoalsSection />

        {/* Score trend */}
        <div className="card p-4 animate-slide-up" style={{ animationDelay: '200ms' }}>
          <span className="label-sm mb-3 block">ΤΑΣΗ ΣΚΟΡ (14 ΗΜΕΡΕΣ)</span>
          <MiniChart data={scoreTrend} color="#F472A0" height={80} showDots />
        </div>

        {/* Nutrition consistency */}
        <div className="card p-4 animate-slide-up" style={{ animationDelay: '250ms' }}>
          <div className="flex items-center gap-2 mb-3">
            <Droplet size={16} className="text-secondary-400" />
            <span className="label-sm">ΣΥΝΕΠΕΙΑ ΔΙΑΤΡΟΦΗΣ</span>
          </div>
          <BarChart data={nutritionBars} height={80} max={100} />
        </div>

        {/* Exercise consistency */}
        <div className="card p-4 animate-slide-up" style={{ animationDelay: '300ms' }}>
          <div className="flex items-center gap-2 mb-3">
            <Dumbbell size={16} className="text-primary-400" />
            <span className="label-sm">ΣΥΝΕΠΕΙΑ ΑΣΚΗΣΗΣ</span>
          </div>
          <BarChart data={exerciseBars} height={80} max={100} />
        </div>

        {/* Hydration trend */}
        <div className="card p-4 animate-slide-up" style={{ animationDelay: '350ms' }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Droplet size={16} className="text-info-400" />
              <span className="label-sm">ΕΝΥΔΑΤΩΣΗ</span>
            </div>
            <span className="text-sm font-bold text-info-400">{avgWater} L μέσος όρος</span>
          </div>
          <MiniChart data={waterTrend} color="#3B82F6" height={60} />
        </div>

        {/* Mood trend */}
        <div className="card p-4 animate-slide-up" style={{ animationDelay: '400ms' }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Heart size={16} className="text-danger-400" />
              <span className="label-sm">ΔΙΑΘΕΣΗ</span>
            </div>
            <span className="text-sm font-bold text-danger-400">{avgMood > 0 ? avgMood : '–'}/5</span>
          </div>
          {moodTrend.some(v => v > 0) ? (
            <MiniChart data={moodTrend} color="#EF4444" height={60} showDots />
          ) : (
            <p className="text-xs text-gray-600 text-center py-4">Δεν υπάρχουν δεδομένα διάθεσης.</p>
          )}
        </div>

        {/* German stats */}
        <div className="card p-4 animate-slide-up" style={{ animationDelay: '450ms' }}>
          <div className="flex items-center gap-2 mb-3">
            <BookOpen size={16} className="text-warning-400" />
            <span className="label-sm">ΓΕΡΜΑΝΙΚΑ</span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center">
              <p className="text-2xl font-bold tabular-nums text-warning-400">{germanStreak}</p>
              <p className="text-[10px] text-gray-500">ΣΤΡΙΚ</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold tabular-nums text-gray-100">{germanDays}</p>
              <p className="text-[10px] text-gray-500">ΜΕΡΕΣ</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold tabular-nums text-gray-100">{germanWeekly}/7</p>
              <p className="text-[10px] text-gray-500">ΕΒΔΟΜΑΔΑ</p>
            </div>
          </div>
          {germanDays >= 20 && (
            <div className="mt-3 p-3 rounded-xl bg-warning-500/10 border border-warning-500/20 flex items-center gap-2 animate-pop">
              <span className="text-xl">🏆</span>
              <p className="text-xs text-warning-400">20+ μέρες Γερμανικών — κύπελλο ξεκλειδώθηκε!</p>
            </div>
          )}
        </div>

        {/* Knee status */}
        <div className="card p-4 animate-slide-up" style={{ animationDelay: '500ms' }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-danger-400" />
              <span className="label-sm">ΓΟΝΑΤΟ (30 ΗΜΕΡΕΣ)</span>
            </div>
            <span className="text-sm font-bold text-danger-400">{kneePainDays} μέρες</span>
          </div>
          <p className="text-xs text-gray-500">
            {kneePainDays === 0
              ? 'Καμία καταγραφή πόνου αυτό τον μήνα.'
              : `${kneePainDays} μέρες με ενόχληση ή πόνο. Παρατήρηση, όχι ιατρικό συμπέρασμα.`}
          </p>
        </div>

        {/* Headache */}
        <div className="card p-4 animate-slide-up" style={{ animationDelay: '575ms' }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Brain size={16} className="text-warning-400" />
              <span className="label-sm">ΠΟΝΟΚΕΦΑΛΟΣ (30 ΗΜΕΡΕΣ)</span>
            </div>
            <span className="text-sm font-bold text-warning-400">{headache.pct}%</span>
          </div>
          {headache.recorded === 0 ? (
            <p className="text-xs text-gray-500">Δεν υπάρχουν καταγραφές πονοκεφάλου αυτόν τον μήνα.</p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <p className="text-2xl font-bold tabular-nums text-gray-100">{headache.none}</p>
                  <p className="text-[10px] text-gray-500">ΚΑΝΕΝΑΣ</p>
                </div>
                <div>
                  <p className="text-2xl font-bold tabular-nums text-warning-400">{headache.mild}</p>
                  <p className="text-[10px] text-gray-500">ΉΠΙΟΣ</p>
                </div>
                <div>
                  <p className="text-2xl font-bold tabular-nums text-danger-400">{headache.strong}</p>
                  <p className="text-[10px] text-gray-500">ΈΝΤΘΟΣ</p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Training sessions */}
        <div className="card p-4 animate-slide-up" style={{ animationDelay: '550ms' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Dumbbell size={16} className="text-primary-400" />
              <span className="label-sm">ΠΡΟΠΟΝΗΣΕΙΣ (30 ΗΜΕΡΕΣ)</span>
            </div>
            <span className="text-sm font-bold text-primary-400">{trainingSessions}</span>
          </div>
        </div>

        {/* Insights */}
        <div className="animate-slide-up" style={{ animationDelay: '600ms' }}>
          <span className="label-sm mb-3 block">ΕΥΡΗΜΑΤΑ</span>
          <div className="space-y-2">
            {[...insights, ...headacheInsights].map((insight, i) => (
              <InsightCard key={i} icon={insight.icon} textEl={insight.textEl} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
