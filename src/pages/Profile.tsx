import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { achievements as defaultAchievements } from '@/data/achievements';
import {
  getStreak, getGermanDaysCompleted, getNutritionConsistency,
  getTrainingSessionsCompleted, getAverageWater,
} from '@/services/analytics';
import { resetAllData } from '@/services/storage';
import { exportAllDatesCSV, exportCurrentMonthCSV, exportFullBackupJSON } from '@/services/feedbackExport';
import { importBackupJSON } from '@/services/backup';
import {
  getSyncStatus,
  setSyncPassword,
  signInWithEmail,
  signInWithPassword,
  signOutSync,
  signUpWithPassword,
  verifyEmailCode,
  syncNow,
  type SyncStatus,
} from '@/services/sync';
import {
  clearAllWeekTargets,
  getAllWeekTargets,
  getAutoProgressionEnabled,
  getKnownExercises,
  getSavedWeekTargetsRawText,
  parseAndImportWeekTargets,
  setAutoProgressionEnabled,
  type WeekTargetImportReport,
  type WeekTargetsMap,
} from '@/services/weekTargets';
import AchievementCard from '@/components/AchievementCard';
import FeedbackExportCard from '@/components/FeedbackExportCard';
import type { Achievement } from '@/types';
import {
  Download, Trash2, Shield, Info, ChevronRight, ChevronDown, ChevronUp,
  Dumbbell, Sparkles, TrendingUp,
  FileSpreadsheet, Check, AlertCircle, Upload, RefreshCw, Cloud,
} from 'lucide-react';

export default function Profile() {
  const { todayDate, allEntries } = useApp();
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [monthCsvDone, setMonthCsvDone] = useState(false);
  const [weekTargetText, setWeekTargetText] = useState<string>(() => getSavedWeekTargetsRawText());
  const [weekTargets, setWeekTargets] = useState<WeekTargetsMap>(() => getAllWeekTargets());
  const [importReport, setImportReport] = useState<WeekTargetImportReport | null>(null);
  const [emptyImportNotice, setEmptyImportNotice] = useState(false);
  const [showExerciseIds, setShowExerciseIds] = useState(false);
  const [autoProgression, setAutoProgression] = useState<boolean>(() => getAutoProgressionEnabled());
  const backupFileRef = useRef<HTMLInputElement>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [syncEmail, setSyncEmail] = useState('');
  const [syncCode, setSyncCode] = useState('');
  const [syncCodeSent, setSyncCodeSent] = useState(false);
  const [syncPassword, setSyncPasswordInput] = useState('');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [showAllAchievements, setShowAllAchievements] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    void getSyncStatus().then(setSyncStatus).catch(() => setSyncStatus(null));
  }, []);

  const knownExercises = getKnownExercises();
  const activeTargetIds = Object.keys(weekTargets);

  const streak = getStreak(todayDate);
  const germanDays = getGermanDaysCompleted();
  const nutritionConsistency = getNutritionConsistency(7, todayDate);
  const trainingSessions = getTrainingSessionsCompleted(30, todayDate);
  const avgWater = getAverageWater(7, todayDate);

  // Compute achievement progress
  const computedAchievements: Achievement[] = defaultAchievements.map((a) => {
    let progress = a.progress ?? 0;
    let unlocked = a.unlocked;
    switch (a.id) {
      case 'german-trophy':
        progress = germanDays;
        unlocked = germanDays >= 20;
        break;
      case 'consistency-7':
        progress = streak;
        unlocked = streak >= 7;
        break;
      case 'perfect-nutrition-week':
        progress = nutritionConsistency;
        unlocked = nutritionConsistency >= 7;
        break;
      case 'hydration-goal':
        // Check last 7 days for water goal hits
        progress = Object.values(allEntries).filter(
          (e) => e.water > 0 && e.water >= e.waterGoal
        ).length;
        unlocked = progress >= 7;
        break;
      case 'workout-consistency':
        progress = trainingSessions;
        unlocked = trainingSessions >= 12;
        break;
    }
    return { ...a, progress, unlocked };
  });

  const handleExportJSON = () => {
    const data = exportFullBackupJSON(todayDate);
    const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `carlito-export-${todayDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCSV = () => {
    const data = exportAllDatesCSV(todayDate);
    const blob = new Blob([data], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `carlito-export-${todayDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCurrentMonthCSV = () => {
    const { csv, filename } = exportCurrentMonthCSV(todayDate);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    setMonthCsvDone(true);
    window.setTimeout(() => setMonthCsvDone(false), 2000);
  };

  const handleImportWeekTargets = () => {
    if (!weekTargetText.trim()) {
      setImportReport(null);
      setEmptyImportNotice(true);
      return;
    }
    setEmptyImportNotice(false);
    const report = parseAndImportWeekTargets(weekTargetText);
    setImportReport(report);
    setWeekTargets(getAllWeekTargets());
  };

  const handleClearWeekTargets = () => {
    clearAllWeekTargets();
    setWeekTargets({});
    setImportReport(null);
    setEmptyImportNotice(false);
  };

  const handleToggleAutoProgression = () => {
    const next = !autoProgression;
    setAutoProgressionEnabled(next);
    setAutoProgression(next);
  };

  const handleImportBackupFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const report = importBackupJSON(await file.text());
      setBackupMessage(
        `Εισήχθησαν ${report.importedKeys.length} σύνολα δεδομένων (${report.mergedDates} ημερομηνίες). Η εφαρμογή θα ξαναφορτώσει.`,
      );
      window.setTimeout(() => window.location.reload(), 1200);
    } catch (error) {
      setBackupMessage(error instanceof Error ? error.message : 'Η εισαγωγή απέτυχε.');
    }
  };

  const handleSyncSignIn = async () => {
    if (!syncEmail.trim()) return;
    setSyncBusy(true);
    try {
      await signInWithEmail(syncEmail.trim());
      setSyncCodeSent(true);
      setSyncMessage(
        'Σου στάλθηκε email με σύνδεσμο και 6ψήφιο κωδικό. Στην εγκατεστημένη εφαρμογή βάλε εδώ τον κωδικό, γιατί ο σύνδεσμος ανοίγει στον browser.',
      );
    } catch (error) {
      setSyncMessage(error instanceof Error ? error.message : 'Η σύνδεση απέτυχε.');
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSyncVerifyCode = async () => {
    if (!syncEmail.trim() || !syncCode.trim()) return;
    setSyncBusy(true);
    try {
      await verifyEmailCode(syncEmail.trim(), syncCode.trim());
      const result = await syncNow();
      setSyncStatus(await getSyncStatus());
      if (result.action === 'pulled') {
        setSyncMessage('Συνδέθηκες και κατέβηκαν τα δεδομένα σου. Η εφαρμογή θα ξαναφορτώσει.');
        window.setTimeout(() => window.location.reload(), 1000);
      } else {
        setSyncMessage('Συνδέθηκες. Τα δεδομένα σου συγχρονίστηκαν.');
      }
    } catch (error) {
      setSyncMessage(error instanceof Error ? error.message : 'Ο κωδικός δεν έγινε δεκτός.');
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSyncPasswordSignIn = async () => {
    if (!syncEmail.trim() || !syncPassword) return;
    setSyncBusy(true);
    try {
      await signInWithPassword(syncEmail.trim(), syncPassword);
      const result = await syncNow();
      setSyncStatus(await getSyncStatus());
      if (result.action === 'pulled') {
        setSyncMessage('Συνδέθηκες και κατέβηκαν τα δεδομένα σου. Η εφαρμογή θα ξαναφορτώσει.');
        window.setTimeout(() => window.location.reload(), 1000);
      } else {
        setSyncMessage('Συνδέθηκες. Τα δεδομένα σου συγχρονίστηκαν.');
      }
    } catch (error) {
      setSyncMessage(error instanceof Error ? error.message : 'Η είσοδος απέτυχε.');
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSyncSignUp = async () => {
    if (!syncEmail.trim() || syncPassword.length < 8) {
      setSyncMessage('Βάλε email και κωδικό πρόσβασης τουλάχιστον 8 χαρακτήρων.');
      return;
    }
    setSyncBusy(true);
    try {
      const hasSession = await signUpWithPassword(syncEmail.trim(), syncPassword);
      if (!hasSession) {
        setSyncMessage(
          'Ο λογαριασμός δημιουργήθηκε αλλά χρειάζεται επιβεβαίωση email. Έλεγξε το email σου.',
        );
        return;
      }
      const result = await syncNow();
      setSyncStatus(await getSyncStatus());
      if (result.action === 'pulled') {
        setSyncMessage('Ο λογαριασμός δημιουργήθηκε και κατέβηκαν τα δεδομένα σου. Η εφαρμογή θα ξαναφορτώσει.');
        window.setTimeout(() => window.location.reload(), 1000);
      } else {
        setSyncMessage('Ο λογαριασμός δημιουργήθηκε. Τα δεδομένα σου συγχρονίστηκαν.');
      }
    } catch (error) {
      setSyncMessage(error instanceof Error ? error.message : 'Η δημιουργία λογαριασμού απέτυχε.');
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSetSyncPassword = async () => {
    if (syncPassword.length < 8) {
      setSyncMessage('Ο κωδικός πρόσβασης χρειάζεται τουλάχιστον 8 χαρακτήρες.');
      return;
    }
    setSyncBusy(true);
    try {
      await setSyncPassword(syncPassword);
      setSyncPasswordInput('');
      setSyncMessage(
        'Ο κωδικός πρόσβασης ορίστηκε. Τώρα μπορείς να συνδεθείς με email και αυτόν τον κωδικό μέσα στην εγκατεστημένη εφαρμογή.',
      );
    } catch (error) {
      setSyncMessage(error instanceof Error ? error.message : 'Ο ορισμός κωδικού απέτυχε.');
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncBusy(true);
    try {
      const result = await syncNow();
      if (result.action === 'pulled') {
        setSyncMessage('Κατέβηκαν νεότερα δεδομένα. Η εφαρμογή θα ξαναφορτώσει.');
        window.setTimeout(() => window.location.reload(), 1000);
      } else if (result.action === 'pushed') {
        setSyncMessage('Τα δεδομένα ανέβηκαν στον συγχρονισμό.');
      } else if (result.action === 'unchanged') {
        setSyncMessage('Όλα είναι ήδη συγχρονισμένα.');
      } else {
        setSyncMessage('Χρειάζεται πρώτα σύνδεση.');
      }
      setSyncStatus(await getSyncStatus());
    } catch (error) {
      setSyncMessage(error instanceof Error ? error.message : 'Ο συγχρονισμός απέτυχε.');
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSyncSignOut = async () => {
    await signOutSync();
    setSyncStatus(await getSyncStatus());
    setSyncMessage('Αποσυνδέθηκες από τον συγχρονισμό. Τα τοπικά δεδομένα μένουν στη συσκευή.');
  };

  const handleReset = () => {
    resetAllData();
    setResetConfirm(false);
    setShowReset(false);
    window.location.reload();
  };

  return (
    <div className="min-h-screen pb-nav w-full max-w-full min-w-0 overflow-x-clip">
      <div className="safe-top px-4 pt-6 pb-4">
        <div className="photo-hero min-h-[118px]">
          <img src="/images/meal-yogurt.jpg" alt="" />
          <div className="photo-hero-shade" />
          <div className="relative flex min-h-[118px] flex-col justify-end p-3.5">
            <span className="label-sm text-primary-200">MARIA</span>
            <h1 className="screen-title">Carlito.</h1>
            <p className="text-sm font-semibold text-primary-100/90">Προφίλ &amp; ρυθμίσεις</p>
          </div>
        </div>
      </div>

      <div className="px-4 space-y-3">
        {/* Quick stats */}
        <div className="grid grid-cols-4 gap-2 animate-slide-up">
          <div className="neon-stat !p-3">
            <p className="text-2xl font-extrabold tabular-nums text-primary-200">{streak}</p>
            <p className="mt-0.5 max-w-full truncate text-[9px] font-semibold text-primary-100/85">ΣΤΡΙΚ</p>
          </div>
          <div className="neon-stat !p-3">
            <p className="text-2xl font-extrabold tabular-nums text-white">{Object.keys(allEntries).length}</p>
            <p className="mt-0.5 max-w-full truncate text-[9px] font-semibold text-primary-100/85">ΗΜΕΡΕΣ</p>
          </div>
          <div className="neon-stat !p-3">
            <p className="text-2xl font-extrabold tabular-nums text-primary-200">{trainingSessions}</p>
            <p className="mt-0.5 max-w-full truncate text-[9px] font-semibold text-primary-100/85">ΠΡΟΠ.</p>
          </div>
          <div className="neon-stat !p-3">
            <p className="text-2xl font-extrabold tabular-nums text-primary-200">{avgWater}L</p>
            <p className="mt-0.5 max-w-full truncate text-[9px] font-semibold text-primary-100/85">ΝΕΡΟ</p>
          </div>
        </div>

        {/* Achievements */}
        <div className="animate-slide-up" style={{ animationDelay: '150ms' }}>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={16} className="text-primary-300" />
            <span className="label-sm">ΕΠΙΤΕΥΓΜΑΤΑ</span>
          </div>
          <div className="space-y-2">
            {(showAllAchievements ? computedAchievements : computedAchievements.slice(0, 3)).map((a) => (
              <AchievementCard key={a.id} achievement={a} />
            ))}
          </div>
          {computedAchievements.length > 3 && (
            <button type="button" onClick={() => setShowAllAchievements((v) => !v)} aria-expanded={showAllAchievements} className="mt-2 flex w-full items-center justify-between rounded-2xl border border-primary-300/25 bg-primary-500/10 px-4 py-3 text-sm font-bold text-white active:scale-[0.99]">
              {showAllAchievements ? 'Λιγότερα επιτεύγματα' : `Όλα τα επιτεύγματα (${computedAchievements.length})`}
              <ChevronDown size={17} className={`text-primary-300 transition-transform ${showAllAchievements ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>

        <button type="button" onClick={() => setShowSettings((v) => !v)} aria-expanded={showSettings} className="neon-panel flex w-full items-center justify-between px-4 py-3.5 text-left active:scale-[0.99]">
          <span className="min-w-0">
            <span className="block text-sm font-extrabold text-white">Ρυθμίσεις &amp; συγχρονισμός</span>
            <span className="block text-[11px] font-semibold text-primary-200/70">Στόχοι εβδομάδας, εξαγωγή, backup, sync</span>
          </span>
          <ChevronDown size={18} className={`shrink-0 text-primary-300 transition-transform ${showSettings ? 'rotate-180' : ''}`} />
        </button>

        {showSettings && (<>
        {/* Weekly Exercise Targets ("Στόχοι εβδομάδας") */}
        <div className="animate-slide-up neon-panel p-3 space-y-3" style={{ animationDelay: '175ms' }}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Dumbbell size={16} className="text-primary-400 shrink-0" />
              <span className="label-sm">ΣΤΟΧΟΙ ΕΒΔΟΜΑΔΑΣ</span>
            </div>
            <span className="text-[11px] text-primary-100/85 tabular-nums shrink-0">
              {activeTargetIds.length} ενεργοί
            </span>
          </div>

          <p className="text-xs text-primary-100/85 leading-relaxed">
            Επικόλλησε στόχους ανά γραμμή:{' '}
            <code className="text-[11px] text-primary-200 bg-primary-500/10 px-1.5 py-0.5 rounded">
              exerciseId: 55kg 9/9/8/7 σημείωση
            </code>
            <span className="block text-[11px] text-primary-200/60 mt-1">
              Υποστηρίζει χρόνο (<code className="text-primary-100/85">25″ 25″ 25″</code>), bodyweight (<code className="text-primary-100/85">bw 12/12/10</code>), assist (<code className="text-primary-100/85">assist 19kg 7/7/6/6</code>) &amp; σχόλια με <code className="text-primary-100/85">#</code>.
            </span>
          </p>

          <textarea
            value={weekTargetText}
            onChange={(e) => {
              setWeekTargetText(e.target.value);
              if (emptyImportNotice) setEmptyImportNotice(false);
            }}
            rows={5}
            placeholder={'# Π.χ. Δευτέρα\nmon-hip-thrust: 55kg 9/9/8/7 παύση 1″\nwed-assisted-pull-up: assist 19kg 7/7/6/6\nmon-hanging-knee-raise: bw 12/12/10\nfri-isometric-leg-press: 25″ 25″ 25″'}
            className="neon-input text-xs font-mono resize-y"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleImportWeekTargets}
              className="btn-primary flex-1 text-sm py-2.5 flex items-center justify-center gap-2"
            >
              <Upload size={15} />
              Εισαγωγή
            </button>
            {activeTargetIds.length > 0 && (
              <button
                type="button"
                onClick={handleClearWeekTargets}
                className="btn-secondary text-xs py-2.5 px-3 text-primary-100/85 hover:text-danger-300"
              >
                Καθαρισμός
              </button>
            )}
          </div>

          {emptyImportNotice && (
            <div className="p-3 rounded-2xl bg-warning-500/10 border border-warning-500/25 text-xs text-primary-200 flex items-center gap-2 animate-fade-in">
              <AlertCircle size={14} className="shrink-0" />
              <span>Επικόλλησε τουλάχιστον μία γραμμή με στόχο για εισαγωγή.</span>
            </div>
          )}

          {importReport && (
            <div
              className={`p-3 rounded-2xl border space-y-2 text-xs animate-fade-in ${
                importReport.errors.length === 0
                  ? 'bg-primary-500/15 border-primary-300/30 text-primary-200'
                  : importReport.importedCount > 0
                    ? 'bg-warning-500/10 border-warning-500/25 text-white'
                    : 'bg-danger-500/10 border-danger-500/25 text-danger-200'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {importReport.errors.length === 0 ? (
                  <Check size={14} className="text-primary-300 shrink-0" />
                ) : (
                  <AlertCircle size={14} className="text-primary-300 shrink-0" />
                )}
                <span>
                  Εισήχθησαν {importReport.importedCount}{' '}
                  {importReport.importedCount === 1 ? 'γραμμή' : 'γραμμές'}
                  {importReport.commentCount > 0 ? ` · ${importReport.commentCount} σχόλια` : ''}
                  {importReport.errors.length > 0 ? ` · ${importReport.errors.length} σφάλματα` : ''}
                </span>
              </div>

              {importReport.errors.length > 0 && (
                <ul className="space-y-1 text-[11px] text-danger-200 bg-base-800/60 rounded-2xl p-2.5 border border-primary-300/15">
                  {importReport.errors.map((err) => (
                    <li key={`${err.lineNumber}-${err.raw}`} className="leading-snug">
                      <span className="font-semibold text-primary-200">Γραμμή {err.lineNumber}:</span>{' '}
                      <span>{err.reason}</span>{' '}
                      <span className="text-primary-100/85 font-mono break-all">({err.raw})</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {activeTargetIds.length > 0 && (
            <div className="space-y-1 pt-1 border-t border-primary-300/15">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-primary-200/60 block">
                Αποθηκευμένοι στόχοι ({activeTargetIds.length})
              </span>
              <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5">
                {activeTargetIds.map((exId) => {
                  const t = weekTargets[exId];
                  return (
                    <div
                      key={exId}
                      className="flex items-center justify-between gap-2 text-[11px] px-2.5 py-1.5 rounded-2xl bg-primary-500/10 border border-primary-300/15"
                    >
                      <span className="font-mono text-primary-300 shrink-0">{exId}</span>
                      <span className="text-white truncate text-right tabular-nums">
                        {t.text}
                        {t.note ? ` · ${t.note}` : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-1 border-t border-primary-300/15">
            <button
              type="button"
              onClick={() => setShowExerciseIds((v) => !v)}
              aria-expanded={showExerciseIds}
              className="w-full flex items-center justify-between text-[11px] text-primary-100/85 hover:text-white py-1 transition-colors"
            >
              <span>Δες διαθέσιμα exerciseId ({knownExercises.length})</span>
              {showExerciseIds ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            {showExerciseIds && (
              <div className="mt-1.5 max-h-44 overflow-y-auto space-y-1 bg-base-600/40 rounded-2xl p-2 border border-primary-300/15 animate-fade-in">
                {knownExercises.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      const prefix = weekTargetText.trim() ? '\n' : '';
                      setWeekTargetText((prev) => `${prev}${prefix}${ex.id}: `);
                    }}
                    className="w-full text-left flex items-center justify-between gap-2 px-2 py-1 rounded-2xl hover:bg-primary-500/10 text-[11px]"
                  >
                    <span className="font-mono text-primary-300 shrink-0">{ex.id}</span>
                    <span className="text-primary-100/85 truncate">
                      {ex.dayEl} · {ex.nameEl}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Settings sections */}
        <div className="animate-slide-up space-y-2" style={{ animationDelay: '200ms' }}>
          <span className="label-sm mb-2 block">ΡΥΘΜΙΣΕΙΣ</span>

          {/* Toggle automatic progression suggestions (default OFF) */}
          <div className="neon-panel p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary-400/25 to-primary-500/10 border border-primary-400/25 flex items-center justify-center shrink-0">
                <TrendingUp size={17} className="text-primary-300" />
              </div>
              <div className="min-w-0">
                <span className="text-sm font-medium text-white block">Αυτόματες προτάσεις προόδου</span>
                <span className="text-[11px] text-primary-100/85 block">
                  {autoProgression ? 'Εμφάνιση αυτόματης συμβουλής στις ασκήσεις' : 'Απενεργοποιημένο · χρήση στόχων εβδομάδας'}
                </span>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoProgression}
              onClick={handleToggleAutoProgression}
              className={`toggle-pill shrink-0 ${autoProgression ? 'toggle-pill-on' : 'toggle-pill-off'}`}
            >
              <span className={`toggle-knob ${autoProgression ? 'toggle-knob-on' : ''}`} />
            </button>
          </div>

          {/* Direct current-month CSV export */}
          <button
            type="button"
            onClick={handleExportCurrentMonthCSV}
            className="w-full neon-panel p-3.5 flex items-center gap-3 tap-target text-left active:scale-[0.98] transition-all"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary-400/25 to-primary-500/15 border border-primary-400/30 flex items-center justify-center shrink-0">
              {monthCsvDone ? (
                <Check size={17} className="text-primary-200" />
              ) : (
                <FileSpreadsheet size={17} className="text-primary-200" />
              )}
            </div>
            <div className="flex-1 text-left min-w-0">
              <span className="text-sm font-semibold text-white block">
                {monthCsvDone ? 'Έγινε λήψη CSV τρέχοντος μήνα' : 'Λήψη CSV τρέχοντος μήνα'}
              </span>
              <span className="text-[11px] text-primary-100/85 block truncate">
                {todayDate.slice(0, 7)} · Μετρήσεις σώματος, ημερολόγιο &amp; προπονήσεις
              </span>
            </div>
            <Download size={16} className="text-primary-300 shrink-0" />
          </button>

          <FeedbackExportCard />

          {/* Export */}
          <button
            onClick={() => setShowExport(!showExport)}
            className="w-full neon-panel p-3.5 flex items-center gap-3 tap-target text-left active:scale-[0.98] transition-all"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary-400/20 to-primary-500/10 border border-primary-400/25 flex items-center justify-center shrink-0">
              <Download size={17} className="text-primary-200" />
            </div>
            <span className="flex-1 text-left text-sm font-medium text-white">Εξαγωγή δεδομένων</span>
            <ChevronRight size={18} className={`text-primary-200/60 transition-transform duration-200 ${showExport ? 'rotate-90' : ''}`} />
          </button>
          {showExport && (
            <div className="flex gap-2 animate-fade-in px-1">
              <button onClick={handleExportJSON} className="btn-secondary flex-1 text-sm">JSON</button>
              <button onClick={handleExportCSV} className="btn-secondary flex-1 text-sm">CSV</button>
            </div>
          )}

          {/* Backup import */}
          <div className="neon-panel p-3.5 space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400/20 to-warning-500/10 border border-amber-400/25 flex items-center justify-center shrink-0">
                <Upload size={17} className="text-primary-200" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-white block">Εισαγωγή backup</span>
                <span className="text-[11px] text-primary-100/85 block">
                  Επαναφορά από αρχείο carlito-export-*.json, χωρίς να χάνονται νεότερες ημέρες.
                </span>
              </div>
            </div>
            <input
              ref={backupFileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => {
                void handleImportBackupFile(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => backupFileRef.current?.click()}
              className="btn-secondary w-full text-sm"
            >
              Επιλογή αρχείου backup
            </button>
            {backupMessage && <p className="text-xs text-primary-100/85 leading-relaxed">{backupMessage}</p>}
          </div>

          {/* Cloud sync */}
          <div className="neon-panel p-3.5 space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary-400/20 to-primary-500/10 border border-primary-400/25 flex items-center justify-center shrink-0">
                <Cloud size={17} className="text-primary-200" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-white block">Συγχρονισμός</span>
                <span className="text-[11px] text-primary-100/85 block">
                  {syncStatus?.configured
                    ? syncStatus.user
                      ? `Συνδεδεμένη ως ${syncStatus.user.email ?? ''}`
                      : 'Ίδια δεδομένα σε κινητό και Muse, με σύνδεση email.'
                    : 'Δεν έχει ρυθμιστεί ακόμη σε αυτή την έκδοση.'}
                </span>
                {syncStatus?.lastSyncAt && (
                  <span className="text-[11px] text-primary-200/60 block">
                    Τελευταίος συγχρονισμός: {new Date(syncStatus.lastSyncAt).toLocaleString('el-GR')}
                  </span>
                )}
              </div>
            </div>
            {syncStatus?.configured && !syncStatus.user && (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={syncEmail}
                    onChange={(event) => setSyncEmail(event.target.value)}
                    placeholder="email"
                    className="neon-input flex-1 min-w-0 !py-2.5"
                  />
                  <button
                    type="button"
                    disabled={syncBusy || !syncEmail.trim()}
                    onClick={() => void handleSyncSignIn()}
                    className="btn-primary text-sm px-4 disabled:opacity-50"
                  >
                    Σύνδεση
                  </button>
                </div>
                {syncCodeSent && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={syncCode}
                      onChange={(event) => setSyncCode(event.target.value)}
                      placeholder="6ψήφιος κωδικός"
                      className="neon-input flex-1 min-w-0 !py-2.5"
                    />
                    <button
                      type="button"
                      disabled={syncBusy || syncCode.trim().length < 6}
                      onClick={() => void handleSyncVerifyCode()}
                      className="btn-primary text-sm px-4 disabled:opacity-50"
                    >
                      Επιβεβαίωση
                    </button>
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={syncPassword}
                    onChange={(event) => setSyncPasswordInput(event.target.value)}
                    placeholder="κωδικός πρόσβασης"
                    className="neon-input flex-1 min-w-0 !py-2.5"
                  />
                  <button
                    type="button"
                    disabled={syncBusy || !syncEmail.trim() || !syncPassword}
                    onClick={() => void handleSyncPasswordSignIn()}
                    className="btn-secondary text-sm px-4 disabled:opacity-50"
                  >
                    Είσοδος
                  </button>
                </div>
                <button
                  type="button"
                  disabled={syncBusy || !syncEmail.trim() || syncPassword.length < 8}
                  onClick={() => void handleSyncSignUp()}
                  className="btn-secondary w-full text-sm disabled:opacity-50"
                >
                  Δημιουργία λογαριασμού με email και κωδικό
                </button>
              </div>
            )}
            {syncStatus?.configured && syncStatus.user && (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={() => void handleSyncNow()}
                    className="btn-primary flex-1 text-sm py-2.5 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <RefreshCw size={15} />
                    Συγχρονισμός τώρα
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSyncSignOut()}
                    className="btn-secondary text-xs px-3 text-primary-100/85"
                  >
                    Αποσύνδεση
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={syncPassword}
                    onChange={(event) => setSyncPasswordInput(event.target.value)}
                    placeholder="νέος κωδικός πρόσβασης"
                    className="neon-input flex-1 min-w-0 !py-2.5"
                  />
                  <button
                    type="button"
                    disabled={syncBusy || syncPassword.length < 8}
                    onClick={() => void handleSetSyncPassword()}
                    className="btn-secondary text-sm px-4 disabled:opacity-50"
                  >
                    Ορισμός
                  </button>
                </div>
                <p className="text-[11px] text-primary-200/60 leading-relaxed">
                  Όρισε κωδικό πρόσβασης εδώ, για να συνδέεσαι με email και κωδικό μέσα στην
                  εγκατεστημένη εφαρμογή, όπου ο σύνδεσμος email δεν λειτουργεί.
                </p>
              </div>
            )}
            {syncMessage && <p className="text-xs text-primary-100/85 leading-relaxed">{syncMessage}</p>}
          </div>

          {/* Privacy */}
          <button
            onClick={() => setShowPrivacy(!showPrivacy)}
            className="w-full neon-panel p-3.5 flex items-center gap-3 tap-target text-left active:scale-[0.98] transition-all"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary-400/20 to-primary-500/10 border border-primary-400/25 flex items-center justify-center shrink-0">
              <Shield size={17} className="text-primary-200" />
            </div>
            <span className="flex-1 text-left text-sm font-medium text-white">Ιδιωτικότητα</span>
            <ChevronRight size={18} className={`text-primary-200/60 transition-transform duration-200 ${showPrivacy ? 'rotate-90' : ''}`} />
          </button>
          {showPrivacy && (
            <div className="neon-panel p-3 animate-fade-in">
              <p className="text-xs text-primary-100/85 leading-relaxed">
                Τα δεδομένα αποθηκεύονται τοπικά στη συσκευή σου. Αν ενεργοποιήσεις τον συγχρονισμό,
                αντίγραφο αποθηκεύεται στον ιδιωτικό σου λογαριασμό ώστε να βλέπεις τα ίδια δεδομένα
                σε κινητό και Muse. Μπορείς να εξάγεις backup ή να διαγράψεις τα τοπικά δεδομένα ανά πάσα στιγμή.
              </p>
            </div>
          )}

          {/* App info */}
          <button
            onClick={() => setShowInfo(!showInfo)}
            className="w-full neon-panel p-3.5 flex items-center gap-3 tap-target text-left active:scale-[0.98] transition-all"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary-400/25 to-primary-500/10 border border-primary-400/25 flex items-center justify-center shrink-0">
              <Info size={17} className="text-primary-300" />
            </div>
            <span className="flex-1 text-left text-sm font-medium text-white">Πληροφορίες εφαρμογής</span>
            <ChevronRight size={18} className={`text-primary-200/60 transition-transform duration-200 ${showInfo ? 'rotate-90' : ''}`} />
          </button>
          {showInfo && (
            <div className="neon-panel p-3 animate-fade-in space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-primary-200/60">Εφαρμογή</span>
                <span className="text-xs text-primary-100/85 font-medium">CARLITO</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-primary-200/60">Έκδοση</span>
                <span className="text-xs text-primary-100/85 font-medium">1.0.0</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-primary-200/60">Γλώσσα</span>
                <span className="text-xs text-primary-100/85 font-medium">Ελληνικά</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-primary-200/60">Αποθήκευση</span>
                <span className="text-xs text-primary-100/85 font-medium">Τοπική (LocalStorage)</span>
              </div>
            </div>
          )}

          {/* Reset */}
          <button
            onClick={() => setShowReset(!showReset)}
            className="w-full neon-panel p-3.5 flex items-center gap-3 tap-target text-left active:scale-[0.98] transition-all"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-danger-500/20 to-danger-500/10 border border-danger-400/25 flex items-center justify-center shrink-0">
              <Trash2 size={17} className="text-danger-400" />
            </div>
            <span className="flex-1 text-left text-sm font-medium text-danger-400">Επαναφορά δεδομένων</span>
            <ChevronRight size={18} className={`text-primary-200/60 transition-transform duration-200 ${showReset ? 'rotate-90' : ''}`} />
          </button>
          {showReset && (
            <div className="neon-panel p-3 animate-fade-in">
              <p className="text-xs text-primary-100/85 mb-3">
                Όλα τα δεδομένα θα διαγραφούν μόνιμα. Αυτή η ενέργεια δεν μπορεί να αναιρεθεί.
              </p>
              {!resetConfirm ? (
                <button onClick={() => setResetConfirm(true)} className="btn-secondary w-full text-sm text-danger-400">
                  Επιβεβαίωση διαγραφής
                </button>
              ) : (
                <div className="flex gap-2">
                  <button onClick={() => setResetConfirm(false)} className="btn-secondary flex-1 text-sm">
                    Άκυρο
                  </button>
                  <button onClick={handleReset} className="btn-primary flex-1 text-sm bg-danger-500 hover:bg-danger-400">
                    Διαγραφή όλων
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="pt-4 pb-2 text-center">
          
        </div>
        </>)}
      </div>
    </div>
  );
}
