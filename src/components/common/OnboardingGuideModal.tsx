import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Keyboard,
  Layers,
  Sparkles,
  X,
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onComplete: () => void;
}

export const OnboardingGuideModal: React.FC<Props> = ({ isOpen, onComplete }) => {
  const [step, setStep] = useState<1 | 2>(1);

  useEffect(() => {
    if (isOpen) setStep(1);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onComplete();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onComplete]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-4 bg-black/55 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onComplete}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] rounded-3xl bg-app-card border border-app shadow-2xl flex flex-col overflow-hidden font-persian"
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-app flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-app-main">
                خوش آمدید به 4000 Words!
              </h3>
              <p className="text-[11px] text-app-muted">قدم {step} از ۲</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onComplete}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-app-muted hover:text-app-main hover-app-elevated transition-colors cursor-pointer"
            >
              رد کردن
            </button>
            <button
              type="button"
              onClick={onComplete}
              className="p-2 rounded-full text-app-muted hover:text-app-main hover-app-elevated transition-colors cursor-pointer"
              aria-label="بستن"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Step Indicator */}
        <div className="px-5 pt-3 flex items-center gap-2 shrink-0">
          <div
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              step >= 1 ? 'bg-[var(--accent)]' : 'bg-app-elevated'
            }`}
          />
          <div
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              step >= 2 ? 'bg-[var(--accent)]' : 'bg-app-elevated'
            }`}
          />
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-right">
          {step === 1 ? (
            <div className="space-y-4">
              <h4 className="text-sm sm:text-base font-bold text-app-main">
                قدم ۱ — چطور با اپلیکیشن 4000-Words کار کنیم؟
              </h4>

              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-app-elevated/55 border border-app flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-xs sm:text-sm font-bold text-app-main">
                      ۶ کتاب ۴۰۰۰ لغت ضروری
                    </div>
                    <p className="text-xs text-app-muted leading-relaxed">
                      در تب Practice کتاب مناسب سطح خودتان را انتخاب کنید و لغات هر درس را مرحله‌به‌مرحله یاد بگیرید.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-app-elevated/55 border border-app flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                    <Keyboard className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-xs sm:text-sm font-bold text-app-main">
                      یادگیری فعال با تلفظ و تایپ
                    </div>
                    <p className="text-xs text-app-muted leading-relaxed">
                      برای هر لغت، تصویر، معنی فارسی، مثال کاربردی و تلفظ صوتی را می‌بینید و با تایپ کردن لغت، املا و حافظه‌تان را تثبیت می‌کنید.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-app-elevated/55 border border-app flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                    <Cloud className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-xs sm:text-sm font-bold text-app-main">
                      ذخیره خودکار و همگام‌سازی ابری
                    </div>
                    <p className="text-xs text-app-muted leading-relaxed">
                      تمام پیشرفت شما به‌صورت خودکار در حساب کاربری ذخیره می‌شود و بین گوشی و کامپیوتر همگام می‌ماند.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h4 className="text-sm sm:text-base font-bold text-app-main">
                قدم ۲ — آموزش سریع جعبه لایتنر (مرور هوشمند)
              </h4>

              <div className="p-3.5 rounded-2xl bg-app-elevated/55 border border-app space-y-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-app-main">
                  <Layers className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
                  <span>۶ جعبه با فاصله ۱ تا ۶۰ روز</span>
                </div>
                <p className="text-xs text-app-muted leading-relaxed">
                  لغات از جعبه ۱ (۱ روز) شروع می‌شوند و با یادآوری موفق به جعبه‌های ۲ (۳ روز)، ۳ (۷ روز)، ۴ (۱۴ روز)، ۵ (۳۰ روز) و ۶ (۶۰ روز / تسلط کامل) می‌روند.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { n: '1', t: 'اصلاً بلد نبودم', d: 'تکرار همین جلسه', c: 'var(--rate-1)', s: 'var(--rate-1-soft)' },
                  { n: '2', t: 'سخت بود', d: '۱ جعبه عقب', c: 'var(--rate-2)', s: 'var(--rate-2-soft)' },
                  { n: '3', t: 'متوسط بود', d: '۱ جعبه جلو', c: 'var(--rate-3)', s: 'var(--rate-3-soft)' },
                  { n: '4', t: 'خیلی راحت بود', d: '۲ جعبه جلو', c: 'var(--rate-4)', s: 'var(--rate-4-soft)' },
                ].map((r) => (
                  <div
                    key={r.n}
                    className="p-3 rounded-2xl bg-app-elevated/45 border border-app flex items-center gap-2.5"
                  >
                    <span
                      style={{ backgroundColor: r.s, color: r.c }}
                      className="w-6 h-6 rounded-lg border border-current/25 font-sans text-xs font-bold tabular-nums leading-none inline-flex items-center justify-center shrink-0"
                    >
                      {r.n}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-app-main truncate">{r.t}</div>
                      <div className="text-[11px] text-app-muted truncate">{r.d}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--accent-soft)]/50 border border-[var(--accent)]/30 text-xs text-app-muted leading-relaxed space-y-1">
                <p>
                  می‌توانید <strong className="text-app-main">«ساعت شروع روز مرور»</strong> (پیش‌فرض ۰۴:۰۰ صبح) را از تب <strong className="text-app-main">Profile</strong> تنظیم کنید.
                </p>
                <p>
                  هر زمان خواستید، می‌توانید از دکمه <strong className="text-app-main">«راهنمای جعبه مرور»</strong> در تب Practice یا Profile دوباره این راهنما را ببینید.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-app bg-app-card flex items-center justify-between gap-3 shrink-0">
          {step === 2 ? (
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-4 py-2.5 rounded-xl bg-app-elevated hover-app-elevated border border-app text-app-main font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
              <span>قبلی</span>
            </button>
          ) : (
            <div />
          )}

          {step === 1 ? (
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-6 py-2.5 rounded-xl bg-[var(--accent)] hover:opacity-90 active:scale-[0.98] text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span>بعدی</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onComplete}
              className="px-6 py-2.5 rounded-xl bg-[var(--accent)] hover:opacity-90 active:scale-[0.98] text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span>شروع یادگیری!</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
