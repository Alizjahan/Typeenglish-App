import React, { useState, useRef, useMemo, useEffect } from 'react';
import { User, UserProgress } from '../../types';
import { storageService } from '../../services/storageService';
import { vocabProgressService } from '../../services/vocabProgressService';
import { cloudSyncService, CloudAccountInfo } from '../../services/cloudSyncService';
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
  KeyRound,
} from 'lucide-react';

interface ProfileScreenProps {
  user: User;
  progress: UserProgress;
  onUpdateUser: (partial: Partial<User>) => void;
  onOpenPlacementTest: () => void;
  isPasswordRecovery?: boolean;
  onClearPasswordRecovery?: () => void;
  onCloudSyncComplete?: () => void;
}

const THEMES = [
  { id: 'dark-midnight', label: 'Dark Midnight', bg: '#090b10', accent: '#06b6d4' },
  { id: 'dark-slate', label: 'Dark Slate', bg: '#0f172a', accent: '#6366f1' },
  { id: 'light-clean', label: 'Light Clean', bg: '#f3f6fa', accent: '#0284c7' },
  { id: 'light-warm', label: 'Light Warm', bg: '#f4efe6', accent: '#0d9488' },
] as const;

type AuthMode = 'signin' | 'signup' | 'forgot';

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  user,
  onUpdateUser,
  isPasswordRecovery = false,
  onClearPasswordRecovery,
  onCloudSyncComplete,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMessage, setImportMessage] = useState<string>('');

  // Cloud Auth State
  const [cloudAccount, setCloudAccount] = useState<CloudAccountInfo | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [syncing, setSyncing] = useState(false);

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
      if (p.box >= 5) mastered++;
      if (p.box > 0 && p.nextReviewAt <= now) due++;
    }
    return { studied, mastered, due };
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setAuthBusy(true);

    try {
      if (authMode === 'signin') {
        await cloudSyncService.signIn(identifier, password);
        const acc = await cloudSyncService.getCurrentAccount();
        setCloudAccount(acc);
        setAuthSuccess('با موفقیت وارد شدید و اطلاعات همگام‌سازی شد.');
        onCloudSyncComplete?.();
      } else if (authMode === 'signup') {
        const res = await cloudSyncService.signUp(username, email, password);
        if (res.needsEmailConfirm) {
          setAuthSuccess('ثبت‌نام انجام شد! لطفاً ایمیل خود را تایید کنید و سپس وارد شوید.');
          setAuthMode('signin');
        } else {
          const acc = await cloudSyncService.getCurrentAccount();
          setCloudAccount(acc);
          setAuthSuccess('حساب شما ساخته شد و پیشرفت فعلی ذخیره گردید.');
          onCloudSyncComplete?.();
        }
      } else if (authMode === 'forgot') {
        await cloudSyncService.sendPasswordReset(email);
        setAuthSuccess('لینک تغییر رمز عبور به ایمیل پشتیبان شما ارسال شد.');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'خطا در ارتباط با سرور');
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setAuthBusy(true);
    try {
      await cloudSyncService.updatePassword(newPassword);
      setAuthSuccess('رمز عبور با موفقیت تغییر یافت!');
      setNewPassword('');
      onClearPasswordRecovery?.();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'خطا در تغییر رمز عبور');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleManualSync = async () => {
    if (!cloudAccount) return;
    setSyncing(true);
    setAuthError('');
    setAuthSuccess('');
    try {
      await cloudSyncService.pullAndMerge(cloudAccount.id);
      await cloudSyncService.pushToCloud(cloudAccount.id);
      const updated = await cloudSyncService.getCurrentAccount();
      setCloudAccount(updated);
      setAuthSuccess('همگام‌سازی کامل شد!');
      onCloudSyncComplete?.();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'خطا در همگام‌سازی');
    } finally {
      setSyncing(false);
    }
  };

  const handleSignOut = async () => {
    await cloudSyncService.signOut();
    setCloudAccount(null);
    setAuthSuccess('');
    setAuthError('');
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

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex flex-col gap-6 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-app-main">Profile & Settings</h1>
        <p className="text-sm text-app-muted font-persian" dir="rtl">
          حساب ابری، آمار یادگیری ۴۰۰۰ لغت و تنظیمات ظاهر
        </p>
      </div>

      {/* Password Recovery Modal/Card */}
      {isPasswordRecovery && (
        <form
          onSubmit={handlePasswordUpdate}
          className="p-5 sm:p-6 rounded-2xl bg-app-card border border-[var(--accent)] shadow-sm space-y-4 font-persian"
          dir="rtl"
        >
          <div className="flex items-center gap-2 text-[var(--accent-text)] font-bold">
            <KeyRound className="w-5 h-5" />
            <span>تعیین رمز عبور جدید</span>
          </div>
          <input
            type="password"
            required
            minLength={6}
            placeholder="رمز عبور جدید (حداقل ۶ کاراکتر)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
          />
          {authError && <p className="text-xs text-rose-500">{authError}</p>}
          {authSuccess && <p className="text-xs text-emerald-500">{authSuccess}</p>}
          <button
            type="submit"
            disabled={authBusy}
            className="px-5 py-2.5 rounded-xl bg-[var(--accent)] text-white text-sm font-semibold cursor-pointer hover:opacity-90 disabled:opacity-50"
          >
            {authBusy ? 'در حال ثبت...' : 'ذخیره رمز جدید'}
          </button>
        </form>
      )}

      {/* Cloud Account & Sync Card */}
      <div className="p-5 sm:p-6 rounded-2xl bg-app-card border border-app shadow-sm">
        {authLoading ? (
          <div className="text-sm text-app-muted font-persian text-center py-4" dir="rtl">
            در حال بررسی حساب کاربری...
          </div>
        ) : cloudAccount ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                <Cloud className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-app-main">@{cloudAccount.username}</h2>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-persian">
                    متصل به ابر
                  </span>
                </div>
                <p className="text-xs text-app-muted font-mono mt-0.5">{cloudAccount.email}</p>
                {authSuccess && (
                  <p className="text-xs text-emerald-500 font-persian mt-1" dir="rtl">{authSuccess}</p>
                )}
                {authError && (
                  <p className="text-xs text-rose-500 font-persian mt-1" dir="rtl">{authError}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 font-persian" dir="rtl">
              <button
                type="button"
                onClick={handleManualSync}
                disabled={syncing}
                className="px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'در حال سینک...' : 'همگام‌سازی الان'}</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2.5 rounded-xl bg-app-elevated hover-app-elevated border border-app text-app-muted hover:text-app-main text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>خروج</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 font-persian" dir="rtl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                  <Cloud className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-app-main">ورود و همگام‌سازی ابری</h2>
                  <p className="text-xs text-app-muted">
                    برای ذخیره پیشرفت روی گوشی و لپ‌تاپ وارد شوید یا حساب بسازید
                  </p>
                </div>
              </div>

              {/* Mode Switcher */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-app-elevated self-start sm:self-auto">
                {([
                  { id: 'signin', label: 'ورود' },
                  { id: 'signup', label: 'ثبت‌نام' },
                  { id: 'forgot', label: 'فراموشی رمز' },
                ] as const).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setAuthMode(tab.id);
                      setAuthError('');
                      setAuthSuccess('');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      authMode === tab.id
                        ? 'bg-app-card text-[var(--accent-text)] shadow-sm'
                        : 'text-app-muted hover:text-app-main'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleAuthSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {authMode === 'signin' && (
                <>
                  <input
                    type="text"
                    required
                    placeholder="نام کاربری یا ایمیل"
                    dir="ltr"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="px-4 py-2.5 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
                  />
                  <input
                    type="password"
                    required
                    placeholder="رمز عبور"
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="px-4 py-2.5 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="py-2.5 px-5 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white text-sm font-semibold transition-all cursor-pointer disabled:opacity-50"
                  >
                    {authBusy ? 'در حال ورود...' : 'ورود به حساب'}
                  </button>
                </>
              )}

              {authMode === 'signup' && (
                <>
                  <input
                    type="text"
                    required
                    minLength={3}
                    placeholder="نام کاربری (انگلیسی، مثلاً ali_24)"
                    dir="ltr"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="px-4 py-2.5 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
                  />
                  <input
                    type="email"
                    required
                    placeholder="ایمیل پشتیبان (برای فراموشی رمز)"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="px-4 py-2.5 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
                  />
                  <div className="flex gap-2">
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="رمز عبور (حداقل ۶ کاراکتر)"
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
                    />
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white text-sm font-semibold transition-all cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      {authBusy ? '...' : 'ثبت‌نام'}
                    </button>
                  </div>
                </>
              )}

              {authMode === 'forgot' && (
                <>
                  <input
                    type="email"
                    required
                    placeholder="ایمیل پشتیبان خود را وارد کنید"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="sm:col-span-2 px-4 py-2.5 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="py-2.5 px-5 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white text-sm font-semibold transition-all cursor-pointer disabled:opacity-50"
                  >
                    {authBusy ? 'در حال ارسال...' : 'ارسال لینک بازیابی'}
                  </button>
                </>
              )}
            </form>

            {authError && <p className="text-xs text-rose-500 font-medium">{authError}</p>}
            {authSuccess && <p className="text-xs text-emerald-500 font-medium">{authSuccess}</p>}
          </div>
        )}
      </div>

      {/* User & Daily Goal */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-5 sm:p-6 rounded-2xl bg-app-card border border-app flex items-center gap-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
            <UserCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-app-main">
              {cloudAccount ? `@${cloudAccount.username}` : user.name}
            </h2>
            <p className="text-xs text-app-muted font-persian mt-0.5" dir="rtl">
              مسیر یادگیری ۴۰۰۰ لغت ضروری انگلیسی
            </p>
          </div>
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
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 sm:p-5 rounded-2xl bg-app-card border border-app shadow-sm">
          <div className="flex items-center gap-1.5 text-app-muted text-xs mb-2">
            <Book className="w-4 h-4 text-[var(--accent-text)]" />
            <span>Studied</span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-app-main font-mono">
            {vocabData.studied} <span className="text-xs font-normal text-app-muted">/ 4000</span>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-app-card border border-app shadow-sm">
          <div className="flex items-center gap-1.5 text-app-muted text-xs mb-2">
            <Target className="w-4 h-4 text-emerald-500" />
            <span>Mastered</span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-emerald-500 font-mono">
            {vocabData.mastered}
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-app-card border border-app shadow-sm">
          <div className="flex items-center gap-1.5 text-app-muted text-xs mb-2">
            <Clock className="w-4 h-4 text-amber-500" />
            <span>Due Now</span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-amber-500 font-mono">
            {vocabData.due}
          </div>
        </div>
      </div>

      {/* Theme & Backup */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        {/* 4 Themes (2 Dark + 2 Light) */}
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

        {/* Backup & Restore */}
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
    </div>
  );
};
