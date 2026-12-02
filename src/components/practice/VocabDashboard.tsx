import React, { useEffect, useState } from 'react';
import { BookOpen, CalendarCheck, HelpCircle, Play, Sparkles, Target } from 'lucide-react';
import { StudiedWordsModal, WordListMode } from '../common/StudiedWordsModal';
import { LeitnerGuideModal } from '../common/LeitnerGuideModal';
import {
  book1Vocab,
  book2Vocab,
  book3Vocab,
  book4Vocab,
  book5Vocab,
  book6Vocab,
  EEWWord,
} from '../../data/vocabulary/eew_books';
import { vocabProgressService, MASTERED_BOX } from '../../services/vocabProgressService';

function formatNextReviewHint(nextReviewAt: number, now: number): string {
  const diffMs = Math.max(0, nextReviewAt - now);
  const diffHours = Math.ceil(diffMs / (60 * 60 * 1000));
  const nowDate = new Date(now);
  const targetDate = new Date(nextReviewAt);
  const hh = String(targetDate.getHours()).padStart(2, '0');

  if (diffHours <= 6) {
    return `مرور بعدی: ${Math.max(1, diffHours)} ساعت دیگر`;
  }

  const startOfToday = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime();
  const startOfTarget = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()).getTime();
  const dayDiff = Math.round((startOfTarget - startOfToday) / (24 * 60 * 60 * 1000));

  if (dayDiff === 0) return `مرور بعدی: امروز ساعت ${hh}:00`;
  if (dayDiff === 1) return `مرور بعدی: فردا ساعت ${hh}:00`;
  return `مرور بعدی: ${dayDiff} روز دیگر`;
}

interface Props {
  onSelectBook: (bookId: number) => void;
  onStartReview: (reviewWords: EEWWord[]) => void;
}

const books = [
  { id: 1, title: 'Book 1', subtitle: 'Foundation', vocab: book1Vocab },
  { id: 2, title: 'Book 2', subtitle: 'Elementary', vocab: book2Vocab },
  { id: 3, title: 'Book 3', subtitle: 'Intermediate', vocab: book3Vocab },
  { id: 4, title: 'Book 4', subtitle: 'Upper-Int', vocab: book4Vocab },
  { id: 5, title: 'Book 5', subtitle: 'Advanced', vocab: book5Vocab },
  { id: 6, title: 'Book 6', subtitle: 'Mastery', vocab: book6Vocab },
];

export const VocabDashboard: React.FC<Props> = ({ onSelectBook, onStartReview }) => {
  const [wordListMode, setWordListMode] = useState<WordListMode | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [, setProgressVersion] = useState(0);

  useEffect(() => {
    const onUpdated = () => setProgressVersion((v) => v + 1);
    window.addEventListener('vocab-progress-updated', onUpdated);
    return () => window.removeEventListener('vocab-progress-updated', onUpdated);
  }, []);

  const allProgress = vocabProgressService.getAllProgress();
  const now = Date.now();

  const reviewWords: EEWWord[] = [];
  let totalStudied = 0;
  let totalMastered = 0;
  let nearestFutureReviewAt: number | null = null;

  books.forEach((book) => {
    book.vocab.forEach((w) => {
      const p = allProgress[w.id];
      if (p && p.box > 0) {
        totalStudied++;
        if (p.box >= MASTERED_BOX) totalMastered++;
        if (p.nextReviewAt <= now) {
          reviewWords.push(w);
        } else if (nearestFutureReviewAt === null || p.nextReviewAt < nearestFutureReviewAt) {
          nearestFutureReviewAt = p.nextReviewAt;
        }
      }
    });
  });

  // Sort review words so oldest/most overdue come first
  reviewWords.sort((a, b) => {
    const pa = allProgress[a.id]?.nextReviewAt ?? 0;
    const pb = allProgress[b.id]?.nextReviewAt ?? 0;
    return pa - pb;
  });

  return (
    <div className="mobile-sticky-page w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 md:py-10 space-y-6 md:space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 md:gap-4">
        <div className="mobile-sticky-header">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-app-main truncate">
            4000 Essential English Words
          </h1>
          <p className="hidden md:block text-sm text-app-muted font-persian mt-1" dir="rtl">
            یادگیری، تایپ و مرور لغات ضروری انگلیسی با سیستم لایتنر
          </p>
        </div>

        <p className="md:hidden text-xs text-app-muted font-persian" dir="rtl">
          یادگیری، تایپ و مرور لغات ضروری انگلیسی با سیستم لایتنر
        </p>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setWordListMode('studied')}
            className="px-3.5 py-2 rounded-xl bg-app-card border border-app hover:border-[var(--accent)] text-xs font-semibold flex items-center gap-2 cursor-pointer transition-all active:scale-95"
            title="مشاهده لغات مطالعه‌شده"
          >
            <Sparkles className="w-4 h-4" style={{ color: 'var(--stat-1)' }} />
            <span className="text-app-muted">Studied:</span>
            <span className="font-mono font-bold" style={{ color: 'var(--stat-1)' }}>
              {totalStudied}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setWordListMode('mastered')}
            className="px-3.5 py-2 rounded-xl bg-app-card border border-app hover:border-[var(--accent)] text-xs font-semibold flex items-center gap-2 cursor-pointer transition-all active:scale-95"
            title="مشاهده لغات تسلط کامل"
          >
            <Target className="w-4 h-4" style={{ color: 'var(--stat-2)' }} />
            <span className="text-app-muted">Mastered:</span>
            <span className="font-mono font-bold" style={{ color: 'var(--stat-2)' }}>
              {totalMastered}
            </span>
          </button>
        </div>
      </div>

      {/* Leitner Review Card */}
      <div
        className="p-5 sm:p-6 rounded-2xl bg-app-card border border-app flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 shadow-sm"
        dir="rtl"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
            <CalendarCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-app-main">مرور روزانه (جعبه لایتنر)</h2>
            <p className="text-xs sm:text-sm text-app-muted mt-0.5">
              {reviewWords.length > 0
                ? `${reviewWords.length} لغت به زمان مرور رسیده‌اند`
                : nearestFutureReviewAt !== null
                  ? `در حال حاضر لغتی برای مرور نیست • ${formatNextReviewHint(nearestFutureReviewAt, now)}`
                  : 'در حال حاضر هیچ لغتی برای مرور وجود ندارد'}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            className="px-4 py-3 rounded-xl bg-app-elevated hover-app-elevated border border-app text-app-main font-semibold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
            <span>راهنمای جعبه مرور</span>
          </button>
          <button
            disabled={reviewWords.length === 0}
            onClick={() => onStartReview(reviewWords)}
            className={`px-6 py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 shrink-0 ${
              reviewWords.length > 0
                ? 'bg-[var(--accent)] hover:opacity-90 active:scale-[0.98] text-white shadow-md cursor-pointer'
                : 'bg-app-elevated text-app-muted opacity-60 cursor-not-allowed'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>شروع مرور ({reviewWords.length})</span>
          </button>
        </div>
      </div>

      {/* 6 Books Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between" dir="rtl">
          <h3 className="text-base sm:text-lg font-bold text-app-main font-persian">
            انتخاب کتاب برای یادگیری
          </h3>
          <span className="text-xs text-app-muted font-persian">۶ کتاب • ۴۰۰۰ لغت</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {books.map((book) => {
            let studied = 0;
            let mastered = 0;
            let due = 0;

            book.vocab.forEach((w) => {
              const p = allProgress[w.id];
              if (p && p.box > 0) {
                studied++;
                if (p.box >= MASTERED_BOX) mastered++;
                if (p.nextReviewAt <= now) due++;
              }
            });

            const pct = Math.round((studied / book.vocab.length) * 100);

            return (
              <button
                key={book.id}
                onClick={() => onSelectBook(book.id)}
                className="p-5 rounded-2xl bg-app-card border border-app hover:border-[var(--accent)] transition-all text-left group cursor-pointer flex flex-col gap-4 shadow-sm hover:shadow-md active:scale-[0.99]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-bold text-base text-app-main group-hover:text-[var(--accent-text)] transition-colors">
                        {book.title}
                      </div>
                      <div className="text-xs text-app-muted">
                        {book.subtitle} • {book.vocab.length} words
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-app-elevated text-[var(--accent-text)]">
                    {pct}%
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-2 rounded-full bg-app-elevated overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent)] rounded-full transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-app-muted pt-0.5">
                  <span>
                    New: <strong className="text-app-main font-mono">{book.vocab.length - studied}</strong>
                  </span>
                  <span>
                    Due:{' '}
                    <strong className="font-mono" style={{ color: 'var(--stat-3)' }}>
                      {due}
                    </strong>
                  </span>
                  <span>
                    Mastered:{' '}
                    <strong className="font-mono" style={{ color: 'var(--stat-2)' }}>
                      {mastered}
                    </strong>
                  </span>
                </div>
              </button>
            );
          })}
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
