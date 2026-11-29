import React, { useState, useRef, useMemo, useEffect } from 'react';
import { User, UserProgress } from '../../types';
import { storageService } from '../../services/storageService';
import { vocabProgressService } from '../../services/vocabProgressService';
import { cloudSyncService, CloudAccountInfo } from '../../services/cloudSyncService';
import { VocabularyMediaService } from '../../services/vocabularyMediaService';
import {
  book1Vocab,
  book2Vocab,
  book3Vocab,
  book4Vocab,
  book5Vocab,
  book6Vocab,
  EEWWord,
} from '../../data/vocabulary/eew_books';
import { WORD_TRANSLATIONS_FA } from '../../data/vocabulary/word_translations_fa';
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
  X,
  Volume2,
  Search,
} from 'lucide-react';

interface ProfileScreenProps {
  user: User;
  progress: UserProgress;
  onUpdateUser: (partial: Partial<User>) => void;
  onOpenPlacementTest: () => void;
  onOpenAuthModal?: () => void;
  onCloudSyncComplete?: () => void;
}

const THEMES = [
  { id: 'dark-midnight', label: 'Dark Midnight', bg: '#090b10', accent: '#06b6d4' },
  { id: 'dark-slate', label: 'Dark Slate', bg: '#0f172a', accent: '#6366f1' },
  { id: 'light-clean', label: 'Light Clean', bg: '#f3f6fa', accent: '#0284c7' },
  { id: 'light-warm', label: 'Light Warm', bg: '#f4efe6', accent: '#0d9488' },
] as const;

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  user,
  onUpdateUser,
  onOpenAuthModal,
  onCloudSyncComplete,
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
  const [showStudiedModal, setShowStudiedModal] = useState(false);
  const [studiedSearch, setStudiedSearch] = useState('');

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

  const studiedWordsList = useMemo(() => {
    if (!showStudiedModal) return [];
    const all = vocabProgressService.getAllProgress();
    const allBooks = [
      ...book1Vocab,
      ...book2Vocab,
      ...book3Vocab,
      ...book4Vocab,
      ...book5Vocab,
      ...book6Vocab,
    ];
    const wordMap = new Map<string, EEWWord>(allBooks.map((w) => [w.id, w]));
    return Object.values(all)
      .filter((p) => p.box > 0 && wordMap.has(p.wordId))
      .sort((a, b) => (b.lastSeenAt || 0) - (a.lastSeenAt || 0))
      .map((p) => ({
        word: wordMap.get(p.wordId)!,
        progress: p,
        fa: WORD_TRANSLATIONS_FA[wordMap.get(p.wordId)!.word] ?? '',
      }));
  }, [showStudiedModal]);

  const filteredStudiedWords = useMemo(() => {
    const q = studiedSearch.trim().toLowerCase();
    if (!q) return studiedWordsList;
    return studiedWordsList.filter(
      (item) =>
        item.word.word.toLowerCase().includes(q) ||
        item.fa.includes(q)
    );
  }, [studiedWordsList, studiedSearch]);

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
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex flex-col gap-6 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-app-main">Profile & Settings</h1>
        <p className="text-sm text-app-muted font-persian" dir="rtl">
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setShowStudiedModal(true)}
          className="p-4 sm:p-5 rounded-2xl bg-app-card border border-app hover:border-[var(--accent)] shadow-sm text-left transition-all cursor-pointer group active:scale-[0.99]"
        >
          <div className="flex items-center justify-between text-app-muted text-xs mb-2">
            <div className="flex items-center gap-1.5">
              <Book className="w-4 h-4 text-[var(--accent-text)]" />
              <span>Studied</span>
            </div>
            <span className="text-[11px] text-[var(--accent-text)] opacity-80 group-hover:opacity-100 font-persian">
              مشاهده لیست
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-app-main font-mono">
            {vocabData.studied} <span className="text-xs font-normal text-app-muted">/ 4000</span>
          </div>
        </button>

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
            <Cloud className="w-4 h-4 text-amber-500" />
            <span>Due Now</span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-amber-500 font-mono">
            {vocabData.due}
          </div>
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

      {/* Studied Words Modal */}
      {showStudiedModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setShowStudiedModal(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[82vh] rounded-3xl bg-app-card border border-app shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 border-b border-app flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center">
                  <Book className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-app-main font-persian" dir="rtl">
                    لغات مطالعه‌شده ({studiedWordsList.length})
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowStudiedModal(false)}
                className="p-2 rounded-full text-app-muted hover:text-app-main hover-app-elevated transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search */}
            <div className="px-5 py-3 border-b border-app">
              <div className="relative">
                <Search className="w-4 h-4 text-app-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="جستجو به انگلیسی یا فارسی..."
                  value={studiedSearch}
                  onChange={(e) => setStudiedSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)] font-persian"
                />
              </div>
            </div>

            {/* Words List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {filteredStudiedWords.length === 0 ? (
                <div className="text-center py-10 text-sm text-app-muted font-persian" dir="rtl">
                  لغتی یافت نشد.
                </div>
              ) : (
                filteredStudiedWords.map(({ word, progress, fa }) => (
                  <div
                    key={word.id}
                    className="p-3 rounded-2xl bg-app-elevated/60 border border-app flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          VocabularyMediaService.unlockAudio();
                          VocabularyMediaService.playWord(word.audio, word.word);
                        }}
                        className="p-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-white transition-colors shrink-0 cursor-pointer"
                        title="پخش تلفظ"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="font-bold text-sm sm:text-base text-app-main truncate">
                            {word.word}
                          </span>
                          <span className="text-xs font-mono text-app-muted">/{word.ipa}/</span>
                        </div>
                        <p className="text-xs sm:text-sm text-[var(--accent-text)] font-persian truncate" dir="rtl">
                          {fa}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                        progress.box >= 5
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-app-card text-app-muted border border-app'
                      }`}
                    >
                      {progress.box >= 5 ? 'Mastered' : `Box ${progress.box}`}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
