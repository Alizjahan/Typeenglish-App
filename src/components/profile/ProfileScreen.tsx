import React, { useState, useRef, useMemo, useEffect } from 'react';
import { User, UserProgress } from '../../types';
import { storageService } from '../../services/storageService';
import { vocabProgressService, MASTERED_BOX } from '../../services/vocabProgressService';
import { cloudSyncService, CloudAccountInfo } from '../../services/cloudSyncService';
import { StudiedWordsModal, WordListMode } from '../common/StudiedWordsModal';
import { LeitnerGuideModal } from '../common/LeitnerGuideModal';
import {
  UserCircle2,
  Download,
  Upload,
  RotateCcw,
  Clock,
  Target,
  Book,
  Plus,
  Minus,
  Check,
  Cloud,
  LogOut,
  RefreshCw,
  LogIn,
  KeyRound,
  ChevronLeft,
  HelpCircle,
  Heart,
  ArrowUpRight,
} from 'lucide-react';

import { EEWWord } from '../../data/vocabulary/eew_books';

interface ProfileScreenProps {
  user: User;
  progress: UserProgress;
  onUpdateUser: (partial: Partial<User>) => void;
  onOpenPlacementTest: () => void;
  onOpenAuthModal?: () => void;
  onCloudSyncComplete?: () => void;
  onStartReview?: (reviewWords: EEWWord[]) => void;
}

const THEMES = [
  { id: 'dark-midnight', label: 'Dark Warm', bg: '#181411', accent: '#0d9488' },
  { id: 'dark-slate', label: 'Dark Mocha', bg: '#13131d', accent: '#8b5cf6' },
  { id: 'light-clean', label: 'Light Sage', bg: '#edf2ef', accent: '#059669' },
  { id: 'light-warm', label: 'Light Warm', bg: '#f4efe6', accent: '#0d9488' },
  { id: 'light-rose', label: 'Light Rose', bg: '#f8eff2', accent: '#db2777' },
] as const;

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  user,
  onUpdateUser,
  onOpenAuthModal,
  onCloudSyncComplete,
  onStartReview,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMessage, setImportMessage] = useState<string>('');
  const [cloudAccount, setCloudAccount] = useState<CloudAccountInfo | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncMessage, setSyncMessage] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passBusy, setPassBusy] = useState(false);
  const [passMsg, setPassMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [wordListMode, setWordListMode] = useState<WordListMode | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    let mounted = true;
    cloudSyncService
      .getCurrentAccount()
      .then((acc) => {
        if (mounted) {
          setCloudAccount(acc);
          setAuthLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setAuthLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const vocabData = useMemo(() => {
    const all = vocabProgressService.getAllProgress();
    let studied = 0;
    let mastered = 0;
    let due = 0;
    const now = Date.now();
    for (const p of Object.values(all)) {
      if (p.box > 0) studied++;
      if (p.box >= MASTERED_BOX) mastered++;
      if (p.box > 0 && p.nextReviewAt <= now) due++;
    }
    return { studied, mastered, due };
  }, []);

  const handleManualSync = async () => {
    if (!cloudAccount) return;
    setSyncing(true);
    setSyncMessage('');
    try {
      await cloudSyncService.pullAndMerge(cloudAccount.id);
      await cloudSyncService.pushToCloud(cloudAccount.id);
      const updated = await cloudSyncService.getCurrentAccount();
      setCloudAccount(updated);
      setSyncMessage('همگام‌سازی کامل شد!');
      onCloudSyncComplete?.();
    } catch (err) {
      setSyncMessage(err instanceof Error ? err.message : 'خطا در همگام‌سازی');
    } finally {
      setSyncing(false);
    }
  };

  const handleSignOut = async () => {
    await cloudSyncService.signOut();
    setCloudAccount(null);
    setSyncMessage('');
    setShowChangePassword(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    if (newPass.length < 6) {
      setPassMsg({ type: 'err', text: 'رمز عبور باید حداقل ۶ کاراکتر باشد.' });
      return;
    }
    if (newPass !== confirmPass) {
      setPassMsg({ type: 'err', text: 'تکرار رمز عبور مطابقت ندارد.' });
      return;
    }
    setPassBusy(true);
    try {
      await cloudSyncService.updatePassword(newPass);
      setNewPass('');
      setConfirmPass('');
      setPassMsg({ type: 'ok', text: 'رمز عبور با موفقیت تغییر یافت!' });
    } catch (err) {
      setPassMsg({ type: 'err', text: err instanceof Error ? err.message : 'خطا در تغییر رمز عبور' });
    } finally {
      setPassBusy(false);
    }
  };

  const handleExportData = () => {
    const jsonStr = storageService.exportAllData();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `4000_words_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const success = storageService.importAllData(content);
        if (success) {
          setImportMessage('پشتیبان با موفقیت بازیابی شد! در حال بارگذاری مجدد...');
          cloudSyncService.pushToCloud().catch(() => {});
          setTimeout(() => window.location.reload(), 1200);
        } else {
          setImportMessage('خطا: فرمت فایل پشتیبان نامعتبر است.');
        }
      }
    };
    reader.readAsText(file);
  };

  const handleResetData = () => {
    if (window.confirm('آیا مطمئن هستید؟ تمام پیشرفت شما پاک خواهد شد.')) {
      storageService.resetProgress();
      setTimeout(() => window.location.reload(), 300);
    }
  };

  const updateGoal = (delta: number) => {
    const newGoal = Math.max(10, Math.min(60, user.dailyGoalMinutes + delta));
    onUpdateUser({ dailyGoalMinutes: newGoal });
  };

  const goalPercent = Math.min(100, Math.round((user.dailyMinutesSpent / user.dailyGoalMinutes) * 100));
  const avatarLetter = cloudAccount?.username ? cloudAccount.username[0].toUpperCase() : null;

  return (
    <div className="mobile-sticky-page w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 md:py-10 flex flex-col gap-5 md:gap-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <h1 className="mobile-sticky-header text-xl sm:text-2xl md:text-3xl font-bold text-app-main">
          Profile & Settings
        </h1>
        <p className="text-xs sm:text-sm text-app-muted font-persian" dir="rtl">
          حساب کاربری، آمار یادگیری ۴۰۰۰ لغت و تنظیمات ظاهر
        </p>
      </div>

      {/* User Card + Daily Goal */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-5 sm:p-6 rounded-2xl bg-app-card border border-app flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm overflow-hidden">
          <div className="flex items-center gap-3.5 min-w-0">
            {avatarLetter ? (
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[var(--accent)] text-white font-mono text-xl sm:text-2xl font-bold flex items-center justify-center shrink-0 shadow-sm">
                {avatarLetter}
              </div>
            ) : (
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                <UserCircle2 className="w-7 h-7 sm:w-8 sm:h-8" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-lg font-bold text-app-main font-persian truncate">
                {cloudAccount ? `@${cloudAccount.username}` : 'کاربر مهمان'}
              </h2>
              <p className="text-xs text-app-muted mt-0.5 truncate">
                {cloudAccount ? cloudAccount.email : 'فقط ذخیره محلی در این مرورگر'}
              </p>
              {syncMessage && (
                <p className="text-xs text-emerald-500 font-persian mt-1" dir="rtl">
                  {syncMessage}
                </p>
              )}
            </div>
          </div>

          {!authLoading && (
            cloudAccount ? (
              <div className="flex items-center gap-2 font-persian shrink-0 self-end sm:self-auto" dir="rtl">
                <button
                  type="button"
                  onClick={handleManualSync}
                  disabled={syncing}
                  className="p-2.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-white transition-all cursor-pointer disabled:opacity-50"
                  title="همگام‌سازی الان"
                >
                  <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowChangePassword((v) => !v);
                    setPassMsg(null);
                  }}
                  className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                    showChangePassword
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]'
                      : 'bg-app-elevated hover-app-elevated border-app text-app-muted hover:text-app-main'
                  }`}
                  title="تغییر رمز عبور"
                >
                  <KeyRound className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="p-2.5 rounded-xl bg-app-elevated hover-app-elevated border border-app text-app-muted hover:text-rose-500 transition-colors cursor-pointer"
                  title="خروج از حساب"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 font-persian"
                dir="rtl"
              >
                <LogIn className="w-4 h-4" />
                <span>ورود / ثبت‌نام</span>
              </button>
            )
          )}
        </div>

        <div className="p-5 sm:p-6 rounded-2xl bg-app-card border border-app flex flex-col gap-3 justify-center shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-app-muted text-sm font-semibold">
              <Clock className="w-4 h-4 text-[var(--accent-text)]" />
              <span>Daily Goal</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => updateGoal(-5)}
                className="p-1.5 rounded-lg bg-app-elevated hover-app-elevated text-app-main transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-app-main font-mono font-bold w-12 text-center text-base">
                {user.dailyGoalMinutes}m
              </span>
              <button
                onClick={() => updateGoal(5)}
                className="p-1.5 rounded-lg bg-app-elevated hover-app-elevated text-app-main transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="w-full h-2.5 bg-app-elevated rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-500 rounded-full"
              style={{ width: `${goalPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-app">
            <span className="text-xs text-app-muted font-persian">سرعت پخش صوت</span>
            <div className="flex items-center gap-1">
              {[0.75, 1, 1.25].map((rate) => {
                const active = (user.settings.ttsRate ?? 1) === rate;
                return (
                  <button
                    key={rate}
                    type="button"
                    onClick={() =>
                      onUpdateUser({ settings: { ...user.settings, ttsRate: rate } })
                    }
                    className={`px-2 py-1 rounded-lg font-mono text-[11px] font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-white'
                        : 'bg-app-elevated text-app-muted hover:text-app-main'
                    }`}
                  >
                    {rate}x
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-app">
            <span className="text-xs text-app-muted font-persian">ساعت شروع روز مرور</span>
            <select
              value={user.settings.reviewRolloverHour ?? 4}
              onChange={(e) => {
                const newHour = Number(e.target.value);
                onUpdateUser({
                  settings: { ...user.settings, reviewRolloverHour: newHour },
                });
                vocabProgressService.rescheduleFutureReviews(newHour);
                cloudSyncService.scheduleAutoPush();
              }}
              className="px-2.5 py-1 rounded-lg bg-app-elevated border border-app text-app-main font-mono text-[11px] font-semibold outline-none focus:border-[var(--accent)] cursor-pointer"
              aria-label="ساعت شروع روز مرور"
            >
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, '0')}:00
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Change Password Panel */}
      {cloudAccount && showChangePassword && (
        <form
          onSubmit={handleChangePassword}
          className="p-5 sm:p-6 rounded-2xl bg-app-card border border-[var(--accent)]/40 shadow-sm space-y-4 font-persian"
          dir="rtl"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-app-main font-bold text-sm sm:text-base">
              <KeyRound className="w-4 h-4 text-[var(--accent-text)]" />
              <span>تغییر رمز عبور حساب</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowChangePassword(false);
                setPassMsg(null);
              }}
              className="text-xs text-app-muted hover:text-app-main cursor-pointer"
            >
              بستن
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="password"
              required
              minLength={6}
              placeholder="رمز عبور جدید (حداقل ۶ کاراکتر)"
              dir="ltr"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              className="px-4 py-2.5 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="تکرار رمز عبور جدید"
              dir="ltr"
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              className="px-4 py-2.5 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={passBusy}
              className="py-2.5 px-5 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white text-sm font-semibold transition-all cursor-pointer disabled:opacity-50"
            >
              {passBusy ? 'در حال ذخیره...' : 'ثبت رمز جدید'}
            </button>
          </div>

          {passMsg && (
            <p className={`text-xs font-medium ${passMsg.type === 'ok' ? 'text-emerald-500' : 'text-rose-500'}`}>
              {passMsg.text}
            </p>
          )}
        </form>
      )}

      {/* Stats Row */}
      <div className="space-y-2.5">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            className="px-3.5 py-2 rounded-xl bg-app-card border border-app hover:border-[var(--accent)]/60 text-app-main text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer font-persian"
            dir="rtl"
          >
            <HelpCircle className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
            <span>راهنمای جعبه مرور</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            mode: 'studied' as const,
            label: 'Studied',
            faLabel: 'مطالعه‌شده',
            value: vocabData.studied,
            suffix: '/ 4000',
            icon: Book,
            colorVar: 'var(--stat-1)',
            softVar: 'var(--stat-1-soft)',
          },
          {
            mode: 'mastered' as const,
            label: 'Mastered',
            faLabel: 'تسلط کامل',
            value: vocabData.mastered,
            suffix: 'کلمه',
            icon: Target,
            colorVar: 'var(--stat-2)',
            softVar: 'var(--stat-2-soft)',
          },
          {
            mode: 'due' as const,
            label: 'Due Now',
            faLabel: 'آماده مرور',
            value: vocabData.due,
            suffix: 'کلمه',
            icon: Cloud,
            colorVar: 'var(--stat-3)',
            softVar: 'var(--stat-3-soft)',
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <button
              key={stat.mode}
              type="button"
              onClick={() => setWordListMode(stat.mode)}
              className="p-4 sm:p-5 rounded-2xl bg-app-card border border-app hover:border-[var(--accent)]/60 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] text-left transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                    style={{ backgroundColor: stat.softVar, color: stat.colorVar }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-app-main">
                    {stat.label}
                  </span>
                </div>
                <span className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-full bg-app-elevated text-app-muted group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent-text)] transition-colors text-[11px] font-persian">
                  <ChevronLeft className="w-3 h-3 transition-transform group-hover:-translate-x-0.5" />
                  <span>{stat.faLabel}</span>
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div
                  className="text-2xl sm:text-3xl font-bold font-mono"
                  style={{ color: stat.colorVar }}
                >
                  {stat.value}{' '}
                  <span className="text-xs font-normal text-app-muted font-persian">
                    {stat.suffix}
                  </span>
                </div>
                <span className="text-[11px] text-app-muted group-hover:text-[var(--accent-text)] transition-colors font-persian">
                  مشاهده لیست
                </span>
              </div>
            </button>
          );
        })}
        </div>
      </div>

      {/* Theme & Backup */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        <div className="p-5 sm:p-6 rounded-2xl bg-app-card border border-app shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold text-app-main">App Theme</h2>
            <span className="text-xs text-app-muted font-persian" dir="rtl">
              انتخاب تم روشن یا تیره
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {THEMES.map((t) => {
              const currentTheme = user.settings.appTheme || 'light-warm';
              const isSelected =
                currentTheme === t.id ||
                (currentTheme === 'default' && t.id === 'dark-midnight') ||
                (currentTheme === 'light' && t.id === 'light-clean');

              return (
                <button
                  key={t.id}
                  onClick={() => onUpdateUser({ settings: { ...user.settings, appTheme: t.id } })}
                  className={`p-3 rounded-xl border text-sm font-semibold transition-all flex items-center justify-between cursor-pointer ${
                    t.id === 'light-rose' ? 'col-span-2' : ''
                  } ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-app bg-app-elevated hover-app-elevated text-app-main'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-4 h-4 rounded-full border border-black/20 shrink-0 flex items-center justify-center"
                      style={{ backgroundColor: t.bg }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: t.accent }} />
                    </span>
                    <span className="text-xs sm:text-sm">{t.label}</span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-5 sm:p-6 rounded-2xl bg-app-card border border-app shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-bold text-app-main">Local Backup</h2>
              <span className="text-xs text-app-muted font-persian" dir="rtl">
                ذخیره در مرورگر
              </span>
            </div>
            <p className="text-xs text-app-muted font-persian leading-relaxed text-right" dir="rtl">
              داده‌های شما علاوه بر ابر، در مرورگر هم ذخیره می‌شوند و می‌توانید خروجی بگیرید.
            </p>
            {importMessage && (
              <p className="text-xs font-semibold text-[var(--accent-text)] font-persian text-right" dir="rtl">
                {importMessage}
              </p>
            )}
          </div>

          <div
            className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-app-elevated/55 border border-app font-persian"
            dir="rtl"
          >
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] text-app-muted">لغات ذخیره‌شده</span>
              <span className="text-xs sm:text-sm font-bold text-app-main font-mono">
                {vocabData.studied} <span className="text-[11px] font-normal font-persian">کلمه</span>
              </span>
            </div>
            <div className="flex flex-col gap-0.5 border-r border-app pr-3">
              <span className="text-[11px] text-app-muted">وضعیت همگام‌سازی</span>
              <span className="text-xs sm:text-sm font-bold text-[var(--accent-text)]">
                {cloudAccount ? 'ابری + مرورگر' : 'محلی (مرورگر)'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <button
              onClick={handleExportData}
              className="py-3 px-3 rounded-xl bg-app-elevated hover-app-elevated border border-app text-app-main text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
              <span>Export</span>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="py-3 px-3 rounded-xl bg-app-elevated hover-app-elevated border border-app text-app-main text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Restore</span>
            </button>
            <input ref={fileInputRef} type="file" accept=".json" onChange={handleImportFile} className="hidden" />
            <button
              onClick={handleResetData}
              className="py-3 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-500 text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Support Creator */}
      <div
        className="p-5 sm:p-6 rounded-2xl bg-app-card border border-app shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 font-persian"
        dir="rtl"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
              <Heart className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-app-main">حمایت از سازنده</h2>
          </div>
          <p className="text-xs sm:text-sm text-app-muted leading-relaxed">
            اگه این برنامه برات مفید بوده خوشحال میشم ازم حمایت کنی
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 shrink-0 md:w-auto w-full">
          <a
            href="https://t.me/Alizjahan"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-3 rounded-xl bg-app-elevated/70 hover:bg-[var(--accent-soft)] border border-app hover:border-[var(--accent)]/50 text-app-main transition-all flex items-center justify-between gap-3 group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5 text-[var(--accent-text)] shrink-0 transition-transform group-hover:scale-105"
                aria-hidden="true"
              >
                <path d="M21.5 4.5 2.5 12l7 2.5L18 7.5l-6.5 8.5 6.5 4.5 3.5-16Z" />
                <path d="M9.5 14.5v5l3-3" />
              </svg>
              <div className="min-w-0 text-right">
                <div className="text-xs sm:text-sm font-bold text-app-main truncate">کانال تلگرام</div>
                <div className="text-[11px] text-app-muted font-mono truncate" dir="ltr">
                  @Alizjahan
                </div>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-app-muted group-hover:text-[var(--accent-text)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all shrink-0" />
          </a>

          <a
            href="https://github.com/Alizjahan"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-3 rounded-xl bg-app-elevated/70 hover:bg-[var(--accent-soft)] border border-app hover:border-[var(--accent)]/50 text-app-main transition-all flex items-center justify-between gap-3 group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5 text-[var(--accent-text)] shrink-0 transition-transform group-hover:scale-105"
                aria-hidden="true"
              >
                <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
                <path d="M9 18c-4.51 2-5-2-7-2" />
              </svg>
              <div className="min-w-0 text-right">
                <div className="text-xs sm:text-sm font-bold text-app-main truncate">گیت‌هاب</div>
                <div className="text-[11px] text-app-muted font-mono truncate" dir="ltr">
                  @Alizjahan
                </div>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-app-muted group-hover:text-[var(--accent-text)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all shrink-0" />
          </a>
        </div>
      </div>

      <StudiedWordsModal
        isOpen={wordListMode !== null}
        mode={wordListMode ?? 'studied'}
        onClose={() => setWordListMode(null)}
        onStartReview={onStartReview}
      />

      <LeitnerGuideModal
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
      />
    </div>
  );
};
