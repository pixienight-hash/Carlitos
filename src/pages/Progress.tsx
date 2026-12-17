import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import {
  calculateDailyScore, getWeeklyScore, getConsistencyWeek,
  getAverageWater, getAverageMood, getKneePainDays, getTrainingSessionsCompleted,
  getTrendData, generateInsights, getGermanStreak,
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
import { Droplet, Dumbbell, BookOpen, Heart, Activity, Sparkles, Brain, ChevronDown } from 'lucide-react';

export default function Progress() {
  const { todayDate, allEntries } = useApp();
  const [showMoreCharts, setShowMoreCharts] = useState(false);
  const weeklyScore = getWeeklyScore(todayDate);
  const consistency = getConsistencyWeek(todayDate);
  const avgWater = getAverageWater(7, todayDate);
  const avgMood = getAverageMood(7, todayDate);
  const kneePainDays = getKneePainDays(30, todayDate);
  const trainingSessions = getTrainingSessionsCompleted(30, todayDate);
  const trendData = getTrendData(14, todayDate);
  const insights = generateInsights(todayDate);
  const germanStreak = getGermanStreak(todayDate);
  const germanDays = getGermanDaysCompleted();
  const germanWeekly = getGermanWeeklyConsistency(todayDate);
  const headache = getHeadacheStats(30, todayDate);
  const headacheInsights = getHeadacheCorrelations(todayDate);

  const consistencyColors: Record<string, string> = {
    green: 'bg-gradient-to-br from-primary-400 to-primary-700 shadow-[0_0_12px_rgba(247,37,133,0.55)]',
    yellow: 'bg-primary-500/45',
    red: 'bg-danger-500/70',
    gray: 'bg-primary-500/15 border border-primary-300/15',
  };

  const scoreBreakdown = [
    { label: 'Διατροφή', value: 0, color: '#FF8FC7' },
    { label: 'Άσκηση', value: 0, color: '#F72585' },
    { label: 'Πρωτεΐνη', value: 0, color: '#C77DFF' },
    { label: 'Νερό', value: 0, color: '#B5179E' },
    { label: 'Γερμανικά', value: 0, color: '#FF4FA3' },
    { label: 'Self-care', value: 0, color: '#F72585' },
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
    color: '#FF8FC7',
  }));

  const exerciseBars = trendData.map((d, i) => ({
    label: `${i + 1}`,
    value: d.exercise ? 100 : 0,
    color: '#F72585',
  }));

  return (
    <div className="min-h-screen pb-nav w-full max-w-full min-w-0 overflow-x-clip">
      <div className="safe-top px-5 pt-7 pb-5">
        <h1 className="screen-title">Πρόοδος</h1>
      </div>

      <div className="screen-shell space-y-5">
        {/* Weekly score ring hero */}
        <div className="photo-hero px-5 py-6 animate-slide-up" style={{ animationDelay: '50ms' }}>
          <img src="/images/hero-dumbbells.jpg" alt="" />
          <div className="photo-hero-shade" />
          <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-primary-400/15 blur-3xl pointer-events-none" />
          <span className="label-sm mb-4 block relative">ΕΒΔΟΜΑΔΙΑΙΟ ΣΚΟΡ</span>
          <div className="flex items-center justify-center mb-5 relative">
            <ProgressRing
              value={weeklyScore}
              size={128}
              strokeWidth={11}
              color="#F72585"
              gradientColors={['#FF8FC7', '#F72585']}
              glow
            >
              <span className="metric-xl text-white">{weeklyScore}</span>
              <span className="label-sm mt-0.5 text-primary-200/70">ΣΚΟΡ</span>
            </ProgressRing>
          </div>
        </div>

        {/* Goals today/body/strength with remaining */}
        <GoalsSection />

        <button type="button" onClick={() => setShowMoreCharts((v) => !v)} aria-expanded={showMoreCharts} className="expand-row">
          <span className="text-sm font-semibold tracking-wide text-white/90">Περισσότερα γραφήματα</span>
          <ChevronDown size={18} className={`shrink-0 text-primary-300 transition-transform ${showMoreCharts ? 'rotate-180' : ''}`} />
        </button>

        {showMoreCharts && (<>
        <div className="neon-panel p-4 animate-slide-up">
          <span className="label-sm mb-4 block">ΑΝΑΛΥΣΗ ΣΚΟΡ</span>
          <div className="grid grid-cols-3 gap-2.5 ">
            {scoreBreakdown.map((item) => (
              <div
                key={item.label}
                className="neon-inner flex flex-col items-center gap-1 py-2.5"
              >
                <ProgressRing value={item.value} size={48} strokeWidth={4} color={item.color}>
                  <span className="text-xs font-bold tabular-nums">{item.value}</span>
                </ProgressRing>
                <span className="max-w-full break-words text-center text-[9px] font-semibold leading-tight text-primary-100/85">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Consistency heatmap */}
        <div className="neon-panel p-3 animate-slide-up" style={{ animationDelay: '100ms' }}>
          <span className="label-sm mb-3 block">ΣΥΝΕΠΕΙΑ ΕΒΔΟΜΑΔΑΣ</span>
          <div className="flex items-center justify-between gap-1">
            {consistency.map((status, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[10px] text-primary-200/60 font-medium">{dayLabels[dayOrder[i]]}</span>
                <div className={`w-8 h-8 rounded-2xl ${consistencyColors[status]} transition-all duration-300`} />
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-primary-500" /><span className="text-[10px] text-primary-200/60">Εξαιρετική</span></div>
            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-warning-500" /><span className="text-[10px] text-primary-200/60">Μερική</span></div>
            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-danger-500" /><span className="text-[10px] text-primary-200/60">Δύσκολη</span></div>
            <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-base-400" /><span className="text-[10px] text-primary-200/60">Καμία</span></div>
          </div>
        </div>

        {/* Weight trend line chart (D3.js from body scan entries) */}
        <WeightTrendChart todayDate={todayDate} />

        {/* Score trend */}
        <div className="neon-panel p-3 animate-slide-up" style={{ animationDelay: '200ms' }}>
          <span className="label-sm mb-3 block">ΤΑΣΗ ΣΚΟΡ (14 ΗΜΕΡΕΣ)</span>
          <MiniChart data={scoreTrend} color="#F72585" height={64} showDots />
        </div>

        {/* Nutrition consistency */}
        <div className="neon-panel p-3 animate-slide-up" style={{ animationDelay: '250ms' }}>
          <div className="flex items-center gap-2 mb-3">
            <Droplet size={16} className="text-primary-300" />
            <span className="label-sm">ΣΥΝΕΠΕΙΑ ΔΙΑΤΡΟΦΗΣ</span>
          </div>
          <BarChart data={nutritionBars} height={64} max={100} />
        </div>

        {/* Exercise consistency */}
        <div className="neon-panel p-3 animate-slide-up" style={{ animationDelay: '300ms' }}>
          <div className="flex items-center gap-2 mb-3">
            <Dumbbell size={16} className="text-primary-400" />
            <span className="label-sm">ΣΥΝΕΠΕΙΑ ΑΣΚΗΣΗΣ</span>
          </div>
          <BarChart data={exerciseBars} height={64} max={100} />
        </div>

        {/* Hydration trend */}
        <div className="neon-panel p-3 animate-slide-up" style={{ animationDelay: '350ms' }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Droplet size={16} className="text-primary-300" />
              <span className="label-sm">ΕΝΥΔΑΤΩΣΗ</span>
            </div>
            <span className="text-sm font-bold text-primary-300">{avgWater} L μέσος όρος</span>
          </div>
          <MiniChart data={waterTrend} color="#B5179E" height={52} />
        </div>

        {/* Mood trend */}
        <div className="neon-panel p-3 animate-slide-up" style={{ animationDelay: '400ms' }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Heart size={16} className="text-danger-400" />
              <span className="label-sm">ΔΙΑΘΕΣΗ</span>
            </div>
            <span className="text-sm font-bold text-danger-400">{avgMood > 0 ? avgMood : '–'}/5</span>
          </div>
          {moodTrend.some(v => v > 0) ? (
            <MiniChart data={moodTrend} color="#FF4FA3" height={52} showDots />
          ) : (
            <p className="text-xs text-primary-200/60 text-center py-4">Δεν υπάρχουν δεδομένα διάθεσης.</p>
          )}
        </div>

        {/* German stats */}
        <div className="neon-panel p-3 animate-slide-up" style={{ animationDelay: '450ms' }}>
          <div className="flex items-center gap-2 mb-3">
            <BookOpen size={16} className="text-primary-300" />
            <span className="label-sm">ΓΕΡΜΑΝΙΚΑ</span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center">
              <p className="text-2xl font-extrabold tabular-nums text-primary-300">{germanStreak}</p>
              <p className="text-[10px] text-primary-200/60">ΣΤΡΙΚ</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-extrabold tabular-nums text-white">{germanDays}</p>
              <p className="text-[10px] text-primary-200/60">ΜΕΡΕΣ</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-extrabold tabular-nums text-white">{germanWeekly}/7</p>
              <p className="text-[10px] text-primary-200/60">ΕΒΔΟΜΑΔΑ</p>
            </div>
          </div>
          {germanDays >= 20 && (
            <div className="mt-3 p-3 rounded-2xl bg-warning-500/10 border border-warning-500/20 flex items-center gap-2 animate-pop">
              <Sparkles size={20} className="text-primary-200 shrink-0" />
              <p className="text-xs text-primary-300">20+ μέρες Γερμανικών — κύπελλο ξεκλειδώθηκε!</p>
            </div>
          )}
        </div>

        {/* Knee status */}
        <div className="neon-panel p-3 animate-slide-up" style={{ animationDelay: '500ms' }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-danger-400" />
              <span className="label-sm">ΓΟΝΑΤΟ (30 ΗΜΕΡΕΣ)</span>
            </div>
            <span className="text-sm font-bold text-danger-400">{kneePainDays} μέρες</span>
          </div>
          <p className="text-xs text-primary-200/60">
            {kneePainDays === 0
              ? 'Καμία καταγραφή πόνου αυτό τον μήνα.'
              : `${kneePainDays} μέρες με ενόχληση ή πόνο. Παρατήρηση, όχι ιατρικό συμπέρασμα.`}
          </p>
        </div>

        {/* Headache */}
        <div className="neon-panel p-3 animate-slide-up" style={{ animationDelay: '575ms' }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Brain size={16} className="text-primary-300" />
              <span className="label-sm">ΠΟΝΟΚΕΦΑΛΟΣ (30 ΗΜΕΡΕΣ)</span>
            </div>
            <span className="text-sm font-bold text-primary-300">{headache.pct}%</span>
          </div>
          {headache.recorded === 0 ? (
            <p className="text-xs text-primary-200/60">Δεν υπάρχουν καταγραφές πονοκεφάλου αυτόν τον μήνα.</p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <p className="text-2xl font-extrabold tabular-nums text-white">{headache.none}</p>
                  <p className="text-[10px] text-primary-200/60">ΚΑΝΕΝΑΣ</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold tabular-nums text-primary-300">{headache.mild}</p>
                  <p className="text-[10px] text-primary-200/60">ΉΠΙΟΣ</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold tabular-nums text-danger-400">{headache.strong}</p>
                  <p className="text-[10px] text-primary-200/60">ΈΝΤΘΟΣ</p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Training sessions */}
        <div className="neon-panel p-3 animate-slide-up" style={{ animationDelay: '550ms' }}>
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
        </>)}
      </div>
    </div>
  );
}
