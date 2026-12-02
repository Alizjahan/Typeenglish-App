import React, { useEffect } from 'react';
import { BookOpen, Clock, HelpCircle, Layers, X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const RATING_GUIDE = [
  {
    keyNum: '1',
    title: 'اصلاً بلد نبودم',
    desc: 'برگشت به جعبه ۱ و تکرار دوباره در همین جلسه.',
    colorVar: 'var(--rate-1)',
    softVar: 'var(--rate-1-soft)',
  },
  {
    keyNum: '2',
    title: 'سخت بود',
    desc: 'بدون افتادن به اول کار، فقط ۱ جعبه عقب می‌رود (در جعبه ۱، همان‌جا می‌ماند) تا زودتر مرورش کنید.',
    colorVar: 'var(--rate-2)',
    softVar: 'var(--rate-2-soft)',
  },
  {
    keyNum: '3',
    title: 'متوسط بود',
    desc: 'مسیر اصلی یادگیری؛ ۱ جعبه جلو می‌رود و بازه مرور بعدی بیشتر می‌شود.',
    colorVar: 'var(--rate-3)',
    softVar: 'var(--rate-3-soft)',
  },
  {
    keyNum: '4',
    title: 'خیلی راحت بود',
    desc: 'برای لغت‌های آشنا؛ ۲ جعبه جلو می‌پرد (لغت جدید مستقیم به جعبه ۳ یعنی ۷ روز بعد می‌رود).',
    colorVar: 'var(--rate-4)',
    softVar: 'var(--rate-4-soft)',
  },
];

const BOX_PATH = [
  { box: 'جعبه ۱', interval: '۱ روز', note: 'شروع یا فراموش‌شده' },
  { box: 'جعبه ۲', interval: '۳ روز', note: 'آشنایی اولیه' },
  { box: 'جعبه ۳', interval: '۷ روز', note: 'در حال تثبیت' },
  { box: 'جعبه ۴', interval: '۱۴ روز', note: 'حافظه میان‌مدت' },
  { box: 'جعبه ۵', interval: '۳۰ روز', note: 'حافظه بلندمدت' },
  { box: 'جعبه ۶', interval: '۶۰ روز', note: 'تسلط کامل (سپس ۱۲۰ روز)' },
];

export const LeitnerGuideModal: React.FC<Props> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[105] flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[86vh] rounded-3xl bg-app-card border border-app shadow-2xl flex flex-col overflow-hidden font-persian"
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-app flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-app-main">
                راهنمای جعبه مرور (لایتنر)
              </h3>
              <p className="text-[11px] text-app-muted">
                مرور هوشمند لغات برای ماندگاری در حافظه بلندمدت
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-app-muted hover:text-app-main hover-app-elevated transition-colors cursor-pointer"
            aria-label="بستن"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-right">
          {/* How it works */}
          <div className="p-4 rounded-2xl bg-app-elevated/60 border border-app space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-app-main">
              <BookOpen className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
              <span>جعبه مرور چطور کار می‌کند؟</span>
            </div>
            <p className="text-xs sm:text-sm text-app-muted leading-relaxed">
              هر لغت بر اساس میزان تسلط شما در یکی از ۶ جعبه قرار می‌گیرد؛ هرچه بهتر به یاد بیاورید، فاصله مرور بعدی بیشتر می‌شود تا لغت وارد حافظه بلندمدت شود.
            </p>
          </div>

          {/* 4 Rating buttons */}
          <div className="space-y-2.5">
            <h4 className="text-sm font-bold text-app-main">هر گزینه (۱ تا ۴) چه کاری انجام می‌دهد؟</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {RATING_GUIDE.map((item) => (
                <div
                  key={item.keyNum}
                  className="p-3.5 rounded-2xl bg-app-elevated/45 border border-app flex items-start gap-3"
                >
                  <span
                    style={{ backgroundColor: item.softVar, color: item.colorVar }}
                    className="w-7 h-7 rounded-lg border border-current/25 font-sans text-xs font-bold tabular-nums leading-none inline-flex items-center justify-center shrink-0 mt-0.5"
                  >
                    {item.keyNum}
                  </span>
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-app-main">{item.title}</div>
                    <p className="text-[11px] sm:text-xs text-app-muted leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 6 Boxes Path */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-bold text-app-main">
              <Layers className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
              <span>مسیر ۶ جعبه مرور</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {BOX_PATH.map((b) => (
                <div
                  key={b.box}
                  className="p-3 rounded-2xl bg-app-elevated/45 border border-app flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-app-main">{b.box}</span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)]">
                      {b.interval}
                    </span>
                  </div>
                  <span className="text-[11px] text-app-muted">{b.note}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Rollover Hour */}
          <div className="p-4 rounded-2xl bg-[var(--accent-soft)]/50 border border-[var(--accent)]/30 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-app-main">
              <Clock className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
              <span>ساعت آمدن لغت‌های مرور</span>
            </div>
            <p className="text-xs sm:text-sm text-app-muted leading-relaxed">
              لغات هر روز بر اساس «ساعت شروع روز مرور» (پیش‌فرض ۰۴:۰۰ صبح به وقت محلی) آماده می‌شوند تا حتی اگر دیشب دیروقت تمرین کرده باشید، فردا صبح مرورهایتان آماده باشد. ساعت شروع روز مرور از تب{' '}
              <strong className="text-app-main">Profile</strong> قابل تغییر است.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-app bg-app-card flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-[var(--accent)] hover:opacity-90 active:scale-[0.98] text-white font-bold text-xs sm:text-sm transition-all cursor-pointer"
          >
            متوجه شدم
          </button>
        </div>
      </div>
    </div>
  );
};
