import React, { useState } from 'react';
import { Cloud, KeyRound, X } from 'lucide-react';
import { cloudSyncService } from '../../services/cloudSyncService';

interface Props {
  isOpen: boolean;
  isPasswordRecovery?: boolean;
  onSuccess: (info?: { isNewSignUp?: boolean }) => void;
  onContinueAsGuest: () => void;
  onClearRecovery?: () => void;
}

type AuthMode = 'signin' | 'signup' | 'forgot';

export const AuthModal: React.FC<Props> = ({
  isOpen,
  isPasswordRecovery = false,
  onSuccess,
  onContinueAsGuest,
  onClearRecovery,
}) => {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  if (!isOpen && !isPasswordRecovery) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);

    try {
      if (mode === 'signin') {
        await cloudSyncService.signIn(identifier, password);
        onSuccess({ isNewSignUp: false });
      } else if (mode === 'signup') {
        const res = await cloudSyncService.signUp(username, email, password);
        if (res.needsEmailConfirm) {
          localStorage.setItem('te_pending_onboarding', '1');
          setMessage('ثبت‌نام انجام شد! لطفاً ایمیل خود را تایید کنید و سپس وارد شوید.');
          setMode('signin');
        } else {
          onSuccess({ isNewSignUp: true });
        }
      } else if (mode === 'forgot') {
        await cloudSyncService.sendPasswordReset(email);
        setMessage('لینک بازیابی رمز عبور به ایمیل پشتیبان شما ارسال شد.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ارتباط با سرور');
    } finally {
      setBusy(false);
    }
  };

  const handleRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await cloudSyncService.updatePassword(newPassword);
      setNewPassword('');
      onClearRecovery?.();
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در تغییر رمز عبور');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-md rounded-3xl bg-app-card border border-app shadow-2xl p-6 sm:p-7 space-y-5 font-persian relative"
        dir="rtl"
      >
        {!isPasswordRecovery && (
          <button
            type="button"
            onClick={onContinueAsGuest}
            className="absolute top-5 left-5 p-1.5 rounded-full text-app-muted hover:text-app-main hover-app-elevated transition-colors cursor-pointer"
            title="ادامه بدون ورود"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {isPasswordRecovery ? (
          <form onSubmit={handleRecoverySubmit} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-app-main">تعیین رمز عبور جدید</h2>
                <p className="text-xs text-app-muted">رمز عبور جدید خود را وارد کنید</p>
              </div>
            </div>

            <input
              type="password"
              required
              minLength={6}
              placeholder="رمز عبور جدید (حداقل ۶ کاراکتر)"
              dir="ltr"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
            />

            {error && <p className="text-xs text-rose-500">{error}</p>}
            {message && <p className="text-xs text-emerald-500">{message}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white text-sm font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              {busy ? 'در حال ذخیره...' : 'ذخیره رمز جدید'}
            </button>
          </form>
        ) : (
          <>
            {/* Header */}
            <div className="flex flex-col items-center text-center gap-2 pt-1">
              <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center">
                <Cloud className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-app-main">4000 Essential Words</h2>
              <p className="text-xs text-app-muted">
                برای ذخیره و همگام‌سازی پیشرفت در گوشی و لپ‌تاپ وارد شوید
              </p>
            </div>

            {/* Mode Tabs */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-app-elevated">
              {([
                { id: 'signin', label: 'ورود' },
                { id: 'signup', label: 'ثبت‌نام' },
                { id: 'forgot', label: 'فراموشی رمز' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    setError('');
                    setMessage('');
                  }}
                  className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    mode === tab.id
                      ? 'bg-app-card text-[var(--accent-text)] shadow-sm'
                      : 'text-app-muted hover:text-app-main'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'signin' && (
                <>
                  <input
                    type="text"
                    required
                    placeholder="نام کاربری یا ایمیل"
                    dir="ltr"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
                  />
                  <input
                    type="password"
                    required
                    placeholder="رمز عبور"
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-3 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white text-sm font-bold transition-all cursor-pointer disabled:opacity-50"
                  >
                    {busy ? 'در حال ورود...' : 'ورود به حساب'}
                  </button>
                </>
              )}

              {mode === 'signup' && (
                <>
                  <input
                    type="text"
                    required
                    minLength={3}
                    placeholder="نام کاربری (انگلیسی، مثلاً ali_24)"
                    dir="ltr"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
                  />
                  <input
                    type="email"
                    required
                    placeholder="ایمیل پشتیبان (برای بازیابی رمز)"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="رمز عبور (حداقل ۶ کاراکتر)"
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-3 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white text-sm font-bold transition-all cursor-pointer disabled:opacity-50"
                  >
                    {busy ? 'در حال ساخت حساب...' : 'ثبت‌نام و شروع'}
                  </button>
                </>
              )}

              {mode === 'forgot' && (
                <>
                  <input
                    type="email"
                    required
                    placeholder="ایمیل پشتیبان خود را وارد کنید"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-3 rounded-xl bg-[var(--accent)] hover:opacity-90 text-white text-sm font-bold transition-all cursor-pointer disabled:opacity-50"
                  >
                    {busy ? 'در حال ارسال...' : 'ارسال لینک بازیابی'}
                  </button>
                </>
              )}
            </form>

            {error && <p className="text-xs text-rose-500 text-center font-medium">{error}</p>}
            {message && <p className="text-xs text-emerald-500 text-center font-medium">{message}</p>}

            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={onContinueAsGuest}
                className="text-xs text-app-muted hover:text-app-main underline underline-offset-4 cursor-pointer"
              >
                ادامه بدون حساب کاربری (فقط ذخیره در این مرورگر)
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
