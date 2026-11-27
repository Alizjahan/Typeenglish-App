import React, { useState, useEffect } from 'react';
import { Volume2, ArrowLeft, Image as ImageIcon, ChevronLeft, ChevronRight, Lightbulb } from 'lucide-react';
import { EEWWord } from '../../data/vocabulary/eew_books';
import { TypingEngine } from '../typing/TypingEngine';
import { vocabProgressService, Rating } from '../../services/vocabProgressService';
import { VocabularyMediaService } from '../../services/vocabularyMediaService';
import { sfxEngine } from '../../utils/audioService';

const extractWordMeaning = (meaningFa: string) => {
  if (!meaningFa) return '';
  const s = meaningFa
    .replace(/<[^>]*>?/gm, '')
    .replace(/^یک\s+/, '')
    .replace(/^(?:«|")([^»"]+)(?:»|")/, '$1')
    .trim();

  // Handle conditional definitions like "اگر چیزی وحشتناک باشد..." or "وقتی یک نفر نگران است..."
  const condMatch = s.match(
    /^(?:اگر|وقتی|هنگامی|زمانی که|هرگاه)\s+(?:که\s+)?(?:یک\s+)?(?:چیزی|کسی|نفر|صدایی|مردم|افراد|شخصی|شخص|چیز|مکانی|جایی)\s+([^،.]+?)\s+(?:باشد|است|باشند|هست|هستند|شود|می‌شود|اتفاق بیفتد|اتفاق می‌افتد)/
  );
  if (condMatch && condMatch[1]) {
    const candidate = condMatch[1].trim();
    if (candidate.split(' ').length <= 3) {
      return candidate;
    }
  }

  // Handle relative definitions like "چیزی که مُدی است، ..."
  const relMatch = s.match(/^(?:چیزی|کسی|شخصی|مکانی)\s+که\s+([^،.]+?)\s+(?:است|باشد)/);
  if (relMatch && relMatch[1]) {
    const candidate = relMatch[1].trim();
    if (candidate.split(' ').length <= 3) {
      return candidate;
    }
  }

  const cues = [
    'یعنی', 'به معنای', 'به معنی', 'عبارت است', 'گفته می‌شود', 'توصیف می‌کند', 'نشان می‌دهد',
    'نوعی', 'یکی از', 'کسی است', 'شخصی است', 'فردی است', 'چیزی است', 'وسیله‌ای است',
    'ماده‌ای است', 'ساختمانی است', 'حالتی است', 'احساسی است', 'صدایی است', 'مکانی است',
    'جایی است', 'زمانی است', 'کاری است', 'عملی است', 'روشی است', 'راهی است', 'پولی است',
    'گروهی است', 'بخشی است', 'حیوانی است', 'گیاهی است', 'غذایی است', 'کلمه‌ای است',
    'شهری است', 'ماه ', 'وعده ', 'یک چیز', 'نصف ', 'به کسی', 'به چیزی', 'به مکانی', 'به حالتی'
  ];

  let earliestIdx = -1;
  for (const cue of cues) {
    const idx = s.indexOf(' ' + cue);
    if (idx > 0 && idx < 40 && (earliestIdx === -1 || idx < earliestIdx)) {
      earliestIdx = idx;
    }
  }

  if (earliestIdx !== -1) {
    return s.substring(0, earliestIdx).trim();
  }

  const estIdx = s.indexOf(' است');
  if (estIdx > 0 && estIdx < 25) {
    return s.substring(0, estIdx).trim();
  }

  return s.split(' ').slice(0, 2).join(' ');
};

interface Props {
  words: EEWWord[];
  onBack: () => void;
  isReviewMode?: boolean;
}

type Step = 'typing' | 'reveal' | 'rating';

export const VocabularyPlayer: React.FC<Props> = ({ words, onBack, isReviewMode = false }) => {
  const [sessionWords, setSessionWords] = useState<EEWWord[]>(words);
  const [requeuedIds, setRequeuedIds] = useState<Record<string, boolean>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [step, setStep] = useState<Step>('typing');
  const [typingStats, setTypingStats] = useState<{ accuracy: number; wpm: number } | null>(null);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setSessionWords(words);
    setRequeuedIds({});
    setCurrentIndex(0);
  }, [words]);

  const word = sessionWords[currentIndex];

  useEffect(() => {
    setStep('typing');
    setTypingStats(null);
    setImageError(false);

    if (!word) return;

    VocabularyMediaService.playWord(word.audio, word.word);

    return () => {
      VocabularyMediaService.stop();
    };
  }, [currentIndex, word]);

  const handleTypingComplete = (stats: { accuracy: number; wpm: number; mistakesCount: number; timeSpentSeconds: number }) => {
    sfxEngine.play('success');
    setTypingStats({ accuracy: stats.accuracy, wpm: stats.wpm });
    setStep('reveal');
  };

  const handleRate = (rating: Rating) => {
    if (word && typingStats) {
      vocabProgressService.rateWord(word.id, rating, typingStats.accuracy);

      // Re-queue unknown words once at the end of the current session
      if (rating === 'unknown' && !requeuedIds[word.id]) {
        setRequeuedIds((prev) => ({ ...prev, [word.id]: true }));
        setSessionWords((prev) => [...prev, word]);
        setCurrentIndex((prev) => prev + 1);
        return;
      }
    }

    if (currentIndex < sessionWords.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      onBack();
    }
  };

  if (!word) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 min-h-[60vh]">
        <h2 className="text-2xl sm:text-3xl font-bold text-app-main mb-4 font-persian" dir="rtl">
          مرور امروزت کامل شده
        </h2>
        <button
          onClick={onBack}
          className="px-6 py-3 bg-[var(--accent)] text-white font-semibold rounded-xl hover:opacity-90 transition-all cursor-pointer font-persian"
        >
          بازگشت به لیست کتاب‌ها
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8 flex flex-col gap-5">
      {/* Top Navigation Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => {
            VocabularyMediaService.stop();
            onBack();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-app-card/80 border border-app text-app-muted hover:text-app-main hover-app-elevated transition-all text-xs sm:text-sm font-medium cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isReviewMode ? 'Dashboard' : 'Books'}</span>
        </button>

        <div className="flex items-center gap-1.5 font-persian" dir="rtl">
          <button
            onClick={() => {
              if (currentIndex < sessionWords.length - 1) {
                VocabularyMediaService.stop();
                setCurrentIndex(currentIndex + 1);
              }
            }}
            disabled={currentIndex === sessionWords.length - 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-app-card/80 border border-app text-app-muted hover:text-app-main hover-app-elevated disabled:opacity-35 disabled:cursor-not-allowed transition-all text-xs font-medium cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
            <span>بعدی</span>
          </button>
          <button
            onClick={() => {
              if (currentIndex > 0) {
                VocabularyMediaService.stop();
                setCurrentIndex(currentIndex - 1);
              }
            }}
            disabled={currentIndex === 0}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-app-card/80 border border-app text-app-muted hover:text-app-main hover-app-elevated disabled:opacity-35 disabled:cursor-not-allowed transition-all text-xs font-medium cursor-pointer"
          >
            <span>قبلی</span>
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-2 bg-app-elevated rounded-full overflow-hidden">
          <div
            className="h-full bg-[var(--accent)] rounded-full transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / sessionWords.length) * 100}%` }}
          />
        </div>
        <span className="text-xs font-mono font-semibold text-app-muted shrink-0">
          {currentIndex + 1} / {sessionWords.length}
        </span>
      </div>

      {/* Main Word Card */}
      <div className="flex flex-col md:flex-row gap-5">
        {/* Image Section */}
        <div className="w-full md:w-1/3">
          <div className="aspect-square max-w-[260px] md:max-w-none mx-auto bg-app-card rounded-2xl border border-app overflow-hidden flex items-center justify-center relative shadow-sm">
            {word.image && !imageError ? (
              <img
                key={word.image}
                src={VocabularyMediaService.resolveImage(word.image)}
                alt={word.word}
                className="w-full h-full object-cover"
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 text-app-muted p-4">
                <ImageIcon className="w-10 h-10 opacity-40" />
                <span className="text-xs opacity-60 font-mono">{word.word}</span>
              </div>
            )}
          </div>
        </div>

        {/* Content Section */}
        <div className="w-full md:w-2/3">
          <div className="bg-app-card rounded-2xl border border-app p-5 sm:p-6 shadow-sm h-full flex flex-col gap-5">
            {/* Word + IPA + Audio */}
            <div className="flex justify-between items-start gap-4">
              <div>
                <h2 className="text-3xl sm:text-4xl font-bold text-app-main tracking-tight">
                  {word.word}
                </h2>
                <p className="text-[var(--accent-text)] font-mono text-base sm:text-lg mt-1">
                  /{word.ipa}/
                </p>
              </div>
              <button
                onClick={() => {
                  VocabularyMediaService.unlockAudio();
                  VocabularyMediaService.playWord(word.audio, word.word);
                }}
                className="p-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-white transition-all cursor-pointer shrink-0 active:scale-95"
                title="Play Pronunciation"
              >
                <Volume2 className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>

            {/* Definitions & Hint */}
            <div className="space-y-2.5">
              {word.hint && (
                <div className="rounded-xl bg-amber-500/8 border border-amber-500/20 px-4 py-2.5 flex gap-2.5 items-start">
                  <Lightbulb className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                  <p
                    className="text-app-main text-xs sm:text-sm leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: word.hint }}
                  />
                </div>
              )}

              <div className="rounded-xl bg-app-elevated/70 border border-app px-4 py-3 space-y-1.5">
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-500">
                  Definition
                </span>
                <p
                  className="text-app-main text-sm sm:text-base leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: word.definitionEn }}
                />
              </div>

              <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/20 px-4 py-3 flex justify-between items-start gap-3">
                <div className="space-y-1.5">
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[var(--accent)]/15 text-[var(--accent-text)]">
                    Example
                  </span>
                  <p
                    className="text-app-main text-sm sm:text-base italic leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: word.exampleEn }}
                  />
                </div>
                <button
                  onClick={() => {
                    VocabularyMediaService.unlockAudio();
                    VocabularyMediaService.playExample(word.exampleAudio, word.exampleEn);
                  }}
                  className="p-2 shrink-0 rounded-full bg-app-card/80 border border-app text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-white transition-all cursor-pointer active:scale-95"
                  title="Play Example"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Untouched Typing Engine + Bottom Keyboard */}
            <div className="mt-auto pt-2">
              <TypingEngine
                key={`${word.id}-${currentIndex}`}
                targetText={word.word}
                onComplete={handleTypingComplete}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Reveal & Leitner Rating Section */}
      <div className="w-full flex flex-col items-center">
        {step === 'reveal' && (
          <div className="w-full max-w-sm flex flex-col items-center gap-2.5 py-2">
            <p className="text-xs text-app-muted font-persian" dir="rtl">
              معنی کلمه رو یادت میاد؟
            </p>
            <button
              onClick={() => setStep('rating')}
              className="w-full py-3 px-6 rounded-full bg-[var(--accent)] hover:opacity-90 active:scale-[0.98] text-white font-semibold text-sm sm:text-base transition-all shadow-sm font-persian cursor-pointer"
              dir="rtl"
            >
              نمایش معنی و ثبت در لایتنر
            </button>
          </div>
        )}

        {step === 'rating' && (
          <div className="w-full space-y-4">
            {/* Headword Meaning */}
            <div
              className="w-full bg-app-card border border-app rounded-2xl px-5 py-4 text-right font-persian shadow-sm flex items-center justify-between gap-4"
              dir="rtl"
            >
              <span className="text-xs font-bold text-app-muted shrink-0">ترجمه کلمه</span>
              <h3 className="text-xl sm:text-2xl font-bold text-app-main">
                {extractWordMeaning(word.meaningFa)}
              </h3>
            </div>

            {/* Paired Definition & Example Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Definition Pair */}
              <div className="bg-app-card border border-app rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-500">
                    Definition
                  </span>
                  <span className="text-xs font-semibold text-indigo-500 font-persian">توضیح</span>
                </div>
                <p
                  className="text-sm text-app-muted leading-relaxed"
                  dir="ltr"
                  dangerouslySetInnerHTML={{ __html: word.definitionEn }}
                />
                <div className="w-full h-px bg-app-elevated" />
                <p
                  className="text-sm sm:text-base font-medium text-app-main leading-relaxed text-right font-persian"
                  dir="rtl"
                  dangerouslySetInnerHTML={{ __html: word.meaningFa }}
                />
              </div>

              {/* Example Pair */}
              <div className="bg-app-card border border-app rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent-text)]">
                    Example
                  </span>
                  <span className="text-xs font-semibold text-[var(--accent-text)] font-persian">مثال</span>
                </div>
                <p
                  className="text-sm italic text-app-muted leading-relaxed"
                  dir="ltr"
                  dangerouslySetInnerHTML={{ __html: word.exampleEn }}
                />
                <div className="w-full h-px bg-app-elevated" />
                <p
                  className="text-sm sm:text-base font-medium text-app-main leading-relaxed text-right font-persian"
                  dir="rtl"
                  dangerouslySetInnerHTML={{ __html: word.exampleFa }}
                />
              </div>
            </div>

            {/* 4-Level Leitner Rating Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-persian" dir="rtl">
              <button
                onClick={() => handleRate('unknown')}
                className="py-3 px-3 rounded-2xl bg-app-card hover:bg-rose-500/10 border border-app hover:border-rose-500/40 text-app-main transition-all cursor-pointer active:scale-[0.98] flex flex-col items-center gap-1"
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <span className="font-semibold text-sm">اصلاً بلد نبودم</span>
                </div>
                <span className="text-[11px] text-app-muted">همین جلسه</span>
              </button>

              <button
                onClick={() => handleRate('hard')}
                className="py-3 px-3 rounded-2xl bg-app-card hover:bg-amber-500/10 border border-app hover:border-amber-500/40 text-app-main transition-all cursor-pointer active:scale-[0.98] flex flex-col items-center gap-1"
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="font-semibold text-sm">سخت بود</span>
                </div>
                <span className="text-[11px] text-app-muted">۱ روز دیگر</span>
              </button>

              <button
                onClick={() => handleRate('medium')}
                className="py-3 px-3 rounded-2xl bg-app-card hover:bg-sky-500/10 border border-app hover:border-sky-500/40 text-app-main transition-all cursor-pointer active:scale-[0.98] flex flex-col items-center gap-1"
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-sky-500" />
                  <span className="font-semibold text-sm">متوسط بود</span>
                </div>
                <span className="text-[11px] text-app-muted">۳ روز دیگر</span>
              </button>

              <button
                onClick={() => handleRate('easy')}
                className="py-3 px-3 rounded-2xl bg-app-card hover:bg-emerald-500/10 border border-app hover:border-emerald-500/40 text-app-main transition-all cursor-pointer active:scale-[0.98] flex flex-col items-center gap-1"
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-sm">خیلی راحت بود</span>
                </div>
                <span className="text-[11px] text-app-muted">۷+ روز دیگر</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
