import React, { useMemo } from 'react';
import { BookOpen, CalendarCheck } from 'lucide-react';
import {
  book1Vocab,
  book2Vocab,
  book3Vocab,
  book4Vocab,
  book5Vocab,
  book6Vocab,
  EEWWord,
} from '../../data/vocabulary/eew_books';
import { vocabProgressService } from '../../services/vocabProgressService';

interface Props {
  onBack: () => void;
  onSelectBook: (bookId: number) => void;
  onStartReview: (reviewWords: EEWWord[]) => void;
}

const books = [
  { id: 1, title: 'Book 1', vocab: book1Vocab },
  { id: 2, title: 'Book 2', vocab: book2Vocab },
  { id: 3, title: 'Book 3', vocab: book3Vocab },
  { id: 4, title: 'Book 4', vocab: book4Vocab },
  { id: 5, title: 'Book 5', vocab: book5Vocab },
  { id: 6, title: 'Book 6', vocab: book6Vocab },
];

export const VocabDashboard: React.FC<Props> = ({ onSelectBook, onStartReview }) => {
  const allProgress = useMemo(() => vocabProgressService.getAllProgress(), []);

  const now = Date.now();
  const reviewWords: EEWWord[] = [];

  books.forEach((book) => {
    book.vocab.forEach((w) => {
      const p = allProgress[w.id];
      if (p && p.box > 0 && p.nextReviewAt <= now) {
        reviewWords.push(w);
      }
    });
  });

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
      {/* Header */}
      <div className="text-center space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          4000 Essential English Words
        </h1>
        <p className="text-sm text-zinc-400 font-persian" dir="rtl">
          یادگیری و تایپ ۴۰۰۰ لغت ضروری انگلیسی با سیستم مرور لایتنر
        </p>
      </div>

      {/* Compact Leitner Review Banner */}
      <div
        className="p-5 sm:p-6 rounded-2xl bg-app-card border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm"
        dir="rtl"
      >
        <div className="flex items-center gap-4 text-center sm:text-right">
          <div className="w-12 h-12 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center shrink-0">
            <CalendarCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold">مرور روزانه (لایتنر)</h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
              {reviewWords.length > 0
                ? `${reviewWords.length} لغت آماده مرور است`
                : 'همه لغات مرور شده‌اند!'}
            </p>
          </div>
        </div>

        <button
          disabled={reviewWords.length === 0}
          onClick={() => onStartReview(reviewWords)}
          className={`w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${
            reviewWords.length > 0
              ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-md'
              : 'bg-white/5 text-zinc-500 cursor-not-allowed'
          }`}
        >
          شروع مرور ({reviewWords.length})
        </button>
      </div>

      {/* 6-Book Grid */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold font-persian text-right" dir="rtl">
          کتاب‌های ۴۰۰۰ لغت
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {books.map((book) => {
            let studied = 0;
            let mastered = 0;
            let due = 0;

            book.vocab.forEach((w) => {
              const p = allProgress[w.id];
              if (p && p.box > 0) {
                studied++;
                if (p.box >= 4) mastered++;
                if (p.nextReviewAt <= now) due++;
              }
            });

            const pct = Math.round((studied / book.vocab.length) * 100);

            return (
              <button
                key={book.id}
                onClick={() => onSelectBook(book.id)}
                className="p-5 rounded-2xl bg-app-card border border-white/10 hover:border-cyan-500/40 transition-all text-left group cursor-pointer flex flex-col gap-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-bold text-base group-hover:text-cyan-400 transition-colors">
                        {book.title}
                      </div>
                      <div className="text-xs text-zinc-400">{book.vocab.length} words</div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-semibold text-cyan-400">{pct}%</span>
                </div>

                {/* Progress bar */}
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-cyan-500 rounded-full transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-zinc-400 pt-1">
                  <span>Studied: <strong className="text-white font-mono">{studied}</strong></span>
                  <span>Due: <strong className="text-amber-400 font-mono">{due}</strong></span>
                  <span>Mastered: <strong className="text-emerald-400 font-mono">{mastered}</strong></span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
