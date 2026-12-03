import React, { useState, useEffect } from 'react';
import { Volume2, ArrowLeft, Image as ImageIcon, ChevronLeft, ChevronRight, Lightbulb } from 'lucide-react';
import { EEWWord } from '../../data/vocabulary/eew_books';
import { WORD_TRANSLATIONS_FA } from '../../data/vocabulary/word_translations_fa';
import { TypingEngine } from '../typing/TypingEngine';
import {
  vocabProgressService,
  Rating,
  getNextBoxAndDays,
} from '../../services/vocabProgressService';
import { VocabularyMediaService } from '../../services/vocabularyMediaService';
import {
  wordLexiconService,
  WordLexiconEntry,
  getPosLabel,
} from '../../services/wordLexiconService';
import { sfxEngine } from '../../utils/audioService';

interface Props {
  words: EEWWord[];
  onBack: () => void;
  isReviewMode?: boolean;
  ttsRate?: number;
  onChangeTtsRate?: (rate: number) => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25];

type Step = 'typing' | 'reveal' | 'rating';

const RATING_OPTIONS: {
  rating: Rating;
  keyNum: string;
  label: string;
  interval: string;
  colorVar: string;
  softVar: string;
}[] = [
  {
    rating: 'unknown',
    keyNum: '1',
    label: 'اصلاً بلد نبودم',
    interval: 'همین جلسه',
    colorVar: 'var(--rate-1)',
    softVar: 'var(--rate-1-soft)',
  },
  {
    rating: 'hard',
    keyNum: '2',
    label: 'سخت بود',
    interval: '۱ روز دیگر',
    colorVar: 'var(--rate-2)',
    softVar: 'var(--rate-2-soft)',
  },
  {
    rating: 'medium',
    keyNum: '3',
    label: 'متوسط بود',
    interval: '۳ روز دیگر',
    colorVar: 'var(--rate-3)',
    softVar: 'var(--rate-3-soft)',
  },
  {
    rating: 'easy',
    keyNum: '4',
    label: 'خیلی راحت بود',
    interval: '۷+ روز دیگر',
    colorVar: 'var(--rate-4)',
    softVar: 'var(--rate-4-soft)',
  },
];

export const VocabularyPlayer: React.FC<Props> = ({
  words,
  onBack,
  isReviewMode = false,
  ttsRate = 1,
  onChangeTtsRate,
}) => {
  const [sessionWords, setSessionWords] = useState<EEWWord[]>(words);
  const [requeuedIds, setRequeuedIds] = useState<Record<string, boolean>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [step, setStep] = useState<Step>('typing');
  const [selectedRatingIdx, setSelectedRatingIdx] = useState<number | null>(null);
  const [typingStats, setTypingStats] = useState<{ accuracy: number; wpm: number } | null>(null);
  const [imageError, setImageError] = useState(false);
  const [, setLexiconTick] = useState(0);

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

    // Preload current example + next 3 words (images & audio) into RAM for instant playback
    VocabularyMediaService.preload(word.image, word.audio, word.exampleAudio);
    for (let offset = 1; offset <= 3; offset++) {
      const nextWord = sessionWords[currentIndex + offset];
      if (nextWord) {
        VocabularyMediaService.preload(nextWord.image, nextWord.audio, nextWord.exampleAudio);
      }
    }

    VocabularyMediaService.playWord(word.audio, word.word);

    return () => {
      VocabularyMediaService.stop();
    };
  }, [currentIndex, word]);

  useEffect(() => {
    if (!word) return;
    if (wordLexiconService.getCachedLexiconForWord(word.id)) return;
    let active = true;
    wordLexiconService.getLexiconForWord(word.id).then(() => {
      if (active) setLexiconTick((t) => t + 1);
    });
    return () => {
      active = false;
    };
  }, [word?.id]);

  useEffect(() => {
    if (step === 'reveal') {
      const handleRevealKey = (e: KeyboardEvent) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          setSelectedRatingIdx(null);
          setStep('rating');
        }
      };
      window.addEventListener('keydown', handleRevealKey);
      return () => window.removeEventListener('keydown', handleRevealKey);
    }

    if (step === 'rating') {
      const handleRatingKey = (e: KeyboardEvent) => {
        if (e.key >= '1' && e.key <= '4') {
          e.preventDefault();
          const opt = RATING_OPTIONS[Number(e.key) - 1];
          if (opt) handleRate(opt.rating);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setSelectedRatingIdx((prev) => (prev === null ? 0 : (prev + 1) % RATING_OPTIONS.length));
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          setSelectedRatingIdx((prev) =>
            prev === null ? RATING_OPTIONS.length - 1 : (prev - 1 + RATING_OPTIONS.length) % RATING_OPTIONS.length
          );
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (selectedRatingIdx !== null) {
            const opt = RATING_OPTIONS[selectedRatingIdx];
            if (opt) handleRate(opt.rating);
          }
        }
      };
      window.addEventListener('keydown', handleRatingKey);
      return () => window.removeEventListener('keydown', handleRatingKey);
    }
  }, [step, selectedRatingIdx, currentIndex, word, typingStats]);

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

  const lexicon = word ? wordLexiconService.getCachedLexiconForWord(word.id) : null;
  const posLabel = getPosLabel(lexicon?.pos);
  const synList = lexicon?.syn?.slice(0, 3) ?? [];
  const antList = lexicon?.ant?.slice(0, 2) ?? [];

  const renderLexiconDetails = () => {
    if (synList.length === 0 && antList.length === 0) return null;
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] leading-tight mt-1">
        {synList.length > 0 && (
          <span
            className="inline-flex items-center gap-1.5"
            dir="rtl"
            style={{ unicodeBidi: 'isolate' }}
          >
            <span
              className="text-app-muted font-persian"
              dir="rtl"
              style={{ unicodeBidi: 'isolate' }}
            >
              مترادف:
            </span>
            <span
              className="px-1.5 py-0.5 rounded-md font-medium opacity-90"
              style={{
                backgroundColor: 'var(--stat-2-soft)',
                color: 'var(--stat-2)',
                unicodeBidi: 'isolate',
              }}
              dir="ltr"
            >
              {synList.join(' · ')}
            </span>
          </span>
        )}
        {antList.length > 0 && (
          <span
            className="inline-flex items-center gap-1.5"
            dir="rtl"
            style={{ unicodeBidi: 'isolate' }}
          >
            <span
              className="text-app-muted font-persian"
              dir="rtl"
              style={{ unicodeBidi: 'isolate' }}
            >
              متضاد:
            </span>
            <span
              className="px-1.5 py-0.5 rounded-md font-medium opacity-90"
              style={{
                backgroundColor: 'var(--stat-3-soft)',
                color: 'var(--stat-3)',
                unicodeBidi: 'isolate',
              }}
              dir="ltr"
            >
              {antList.join(' · ')}
            </span>
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-2 sm:py-4 flex flex-col gap-2 sm:gap-3">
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

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-2 w-32">
            <div className="flex-1 h-1.5 bg-app-elevated rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--accent)] rounded-full transition-all duration-300"
                style={{ width: `${((currentIndex + 1) / sessionWords.length) * 100}%` }}
              />
            </div>
          </div>
          <span className="text-xs font-mono font-semibold text-app-muted">
            {currentIndex + 1} / {sessionWords.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5 font-persian" dir="rtl">
          <button
            type="button"
            onClick={() => {
              if (currentIndex > 0) {
                VocabularyMediaService.stop();
                setCurrentIndex((prev) => Math.max(0, prev - 1));
              }
            }}
            disabled={currentIndex === 0}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-app-card/80 border border-app text-app-muted hover:text-app-main hover-app-elevated disabled:opacity-35 disabled:cursor-not-allowed transition-all text-xs font-medium cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
            <span>قبلی</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (currentIndex < sessionWords.length - 1) {
                VocabularyMediaService.stop();
                setCurrentIndex((prev) => Math.min(sessionWords.length - 1, prev + 1));
              }
            }}
            disabled={currentIndex >= sessionWords.length - 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-app-card/80 border border-app text-app-muted hover:text-app-main hover-app-elevated disabled:opacity-35 disabled:cursor-not-allowed transition-all text-xs font-medium cursor-pointer"
          >
            <span>بعدی</span>
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Word Card - Wide 2-Column on Desktop to eliminate vertical scroll */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 sm:gap-4 items-start">
        {/* Left Column: Mobile Word Header + Image + Hint */}
        <div className="md:col-span-4 bg-app-card rounded-2xl border border-app p-3 sm:p-4 shadow-sm flex flex-col gap-2 sm:gap-3">
          {/* Mobile-only Word Header (above image) */}
          <div className="flex md:hidden items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <h2 className="text-2xl font-bold text-app-main tracking-tight">
                  {word.word}
                </h2>
                <span
                  className="text-[var(--accent-text)] text-sm tracking-normal"
                  style={{ fontFamily: "'Noto Sans', system-ui, -apple-system, sans-serif" }}
                >
                  /{word.ipa}/
                </span>
                {posLabel && (
                  <span
                    className="px-2 py-0.5 rounded-md border text-[11.5px] font-medium leading-tight font-persian"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-text)',
                      borderColor: 'color-mix(in srgb, var(--accent) 35%, transparent)',
                    }}
                    dir="rtl"
                  >
                    {posLabel}
                  </span>
                )}
              </div>
              {step === 'rating' && (
                <span
                  className="inline-block mt-1 px-3 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] font-bold text-base font-persian"
                  dir="rtl"
                >
                  {WORD_TRANSLATIONS_FA[word.word] ?? word.word}
                </span>
              )}
              {renderLexiconDetails()}
            </div>
            <div className="flex flex-col items-center gap-1 shrink-0">
              <button
                onClick={() => {
                  VocabularyMediaService.unlockAudio();
                  VocabularyMediaService.playWord(word.audio, word.word);
                }}
                className="p-2.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-white transition-all cursor-pointer active:scale-95"
                title="Play Pronunciation"
              >
                <Volume2 className="w-5 h-5" />
              </button>
              {onChangeTtsRate && (
                <button
                  type="button"
                  onClick={() => {
                    const idx = SPEED_OPTIONS.indexOf(ttsRate);
                    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
                    onChangeTtsRate(next);
                  }}
                  className="px-1.5 py-0.5 rounded-md bg-app-elevated border border-app text-[10px] font-mono font-semibold text-app-muted hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                  title="تغییر سرعت پخش"
                >
                  {ttsRate}x
                </button>
              )}
            </div>
          </div>

          <div className="aspect-square max-h-[136px] sm:max-h-[190px] md:max-h-[260px] w-full mx-auto bg-app-elevated/40 rounded-xl border border-app overflow-hidden flex items-center justify-center relative">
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

          {word.hint && step === 'typing' && (
            <div className="rounded-xl bg-amber-500/8 border border-amber-500/20 px-3 py-2 flex gap-2 items-start">
              <Lightbulb className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
              <p
                className="text-app-main text-xs leading-snug"
                dangerouslySetInnerHTML={{ __html: word.hint }}
              />
            </div>
          )}
        </div>

        {/* Right Column: Desktop Word Header + Definition + Example + Typing / Rating */}
        <div className="md:col-span-8">
          <div className="bg-app-card rounded-2xl border border-app p-3 sm:p-5 shadow-sm flex flex-col gap-2 sm:gap-3">
            {/* Desktop-only Word Header (to the right of image) */}
            <div className="hidden md:flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2 className="text-3xl font-bold text-app-main tracking-tight">
                    {word.word}
                  </h2>
                  <span
                    className="text-[var(--accent-text)] text-base tracking-normal"
                    style={{ fontFamily: "'Noto Sans', system-ui, -apple-system, sans-serif" }}
                  >
                    /{word.ipa}/
                  </span>
                  {posLabel && (
                    <span
                      className="px-2 py-0.5 rounded-md border text-xs font-medium leading-tight font-persian"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-text)',
                        borderColor: 'color-mix(in srgb, var(--accent) 35%, transparent)',
                      }}
                      dir="rtl"
                    >
                      {posLabel}
                    </span>
                  )}
                  {step === 'rating' && (
                    <span
                      className="px-3 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] font-bold text-lg font-persian"
                      dir="rtl"
                    >
                      {WORD_TRANSLATIONS_FA[word.word] ?? word.word}
                    </span>
                  )}
                </div>
                {renderLexiconDetails()}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {onChangeTtsRate && (
                  <button
                    type="button"
                    onClick={() => {
                      const idx = SPEED_OPTIONS.indexOf(ttsRate);
                      const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
                      onChangeTtsRate(next);
                    }}
                    className="px-2 py-1 rounded-lg bg-app-elevated border border-app text-[11px] font-mono font-semibold text-app-muted hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                    title="تغییر سرعت پخش"
                  >
                    {ttsRate}x
                  </button>
                )}
                <button
                  onClick={() => {
                    VocabularyMediaService.unlockAudio();
                    VocabularyMediaService.playWord(word.audio, word.word);
                  }}
                  className="p-2.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-white transition-all cursor-pointer active:scale-95"
                  title="Play Pronunciation"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Definitions & Example (with inline Persian when revealed) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 sm:gap-2.5">

              <div className="rounded-xl bg-app-elevated/70 border border-app px-3 py-2 sm:px-3.5 sm:py-2.5 space-y-1 sm:space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-500">
                    Definition
                  </span>
                  {step === 'rating' && (
                    <span className="text-[11px] font-semibold text-indigo-500 font-persian">توضیح</span>
                  )}
                </div>
                <p
                  className="text-app-main text-xs sm:text-sm leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: word.definitionEn }}
                />
                {step === 'rating' && (
                  <p
                    className="text-xs sm:text-sm font-semibold text-app-main leading-relaxed text-right font-persian pt-1.5 border-t border-app"
                    dir="rtl"
                    dangerouslySetInnerHTML={{ __html: word.meaningFa }}
                  />
                )}
              </div>

              <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/20 px-3 py-2 sm:px-3.5 sm:py-2.5 flex justify-between items-start gap-2.5 sm:gap-3">
                <div className="space-y-1 sm:space-y-1.5 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[var(--accent)]/15 text-[var(--accent-text)]">
                      Example
                    </span>
                    {step === 'rating' && (
                      <span className="text-[11px] font-semibold text-[var(--accent-text)] font-persian">مثال</span>
                    )}
                  </div>
                  <p
                    className="text-app-main text-xs sm:text-sm italic leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: word.exampleEn }}
                  />
                  {step === 'rating' && (
                    <p
                      className="text-xs sm:text-sm font-semibold text-app-main leading-relaxed text-right font-persian pt-1.5 border-t border-[var(--accent)]/15"
                      dir="rtl"
                      dangerouslySetInnerHTML={{ __html: word.exampleFa }}
                    />
                  )}
                </div>
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => {
                      VocabularyMediaService.unlockAudio();
                      VocabularyMediaService.playExample(word.exampleAudio, word.exampleEn);
                    }}
                    className="p-2 rounded-full bg-app-card/80 border border-app text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-white transition-all cursor-pointer active:scale-95"
                    title="Play Example"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  {onChangeTtsRate && (
                    <button
                      type="button"
                      onClick={() => {
                        const idx = SPEED_OPTIONS.indexOf(ttsRate);
                        const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
                        onChangeTtsRate(next);
                      }}
                      className="px-1.5 py-0.5 rounded-md bg-app-card/80 border border-app text-[10px] font-mono font-semibold text-app-muted hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                      title="تغییر سرعت پخش"
                    >
                      {ttsRate}x
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Step-based Action Area (Zero Scrolling!) */}
            {step === 'typing' && (
              <div className="pt-1">
                <TypingEngine
                  key={`${word.id}-${currentIndex}`}
                  targetText={word.word}
                  onComplete={handleTypingComplete}
                />
              </div>
            )}

            {step === 'reveal' && (
              <div className="w-full flex flex-col items-center gap-2.5 py-3">
                <p className="text-xs sm:text-sm text-app-muted font-persian" dir="rtl">
                  معنی کلمه رو یادت میاد؟ (کلید Enter)
                </p>
                <button
                  onClick={() => {
                    setSelectedRatingIdx(null);
                    setStep('rating');
                  }}
                  className="w-full max-w-sm py-3 px-6 rounded-full bg-[var(--accent)] hover:opacity-90 active:scale-[0.98] text-white font-semibold text-sm sm:text-base transition-all shadow-sm font-persian cursor-pointer"
                  dir="rtl"
                >
                  نمایش معنی و ثبت در لایتنر
                </button>
              </div>
            )}

            {step === 'rating' && (() => {
              const currentWordBox = vocabProgressService.getProgress(word.id)?.box ?? 0;
              const getBoxHint = (rating: Rating, nextBox: number): string => {
                if (rating === 'unknown') return 'برگرد به جعبه ۱';
                if (rating === 'hard') {
                  return currentWordBox <= 1 ? 'بمان در جعبه ۱' : `۱ جعبه عقب (جعبه ${nextBox})`;
                }
                if (rating === 'medium') {
                  return currentWordBox >= 6 ? 'بمان در جعبه ۶' : `یک جعبه برو جلو (جعبه ${nextBox})`;
                }
                return currentWordBox >= 7 ? 'بمان در جعبه ۷' : `دو جعبه برو جلو (جعبه ${nextBox})`;
              };
              return (
              <div className="space-y-2 pt-0.5 sm:pt-1 font-persian" dir="rtl">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2.5">
                  {RATING_OPTIONS.map((opt, idx) => {
                    const isSelected = selectedRatingIdx === idx;
                    const { nextBox } = getNextBoxAndDays(currentWordBox, opt.rating);
                    const boxHint = getBoxHint(opt.rating, nextBox);
                    return (
                      <button
                        key={opt.rating}
                        type="button"
                        onClick={() => handleRate(opt.rating)}
                        onMouseEnter={() => setSelectedRatingIdx(idx)}
                        onMouseLeave={() => setSelectedRatingIdx(null)}
                        onPointerDown={() => setSelectedRatingIdx(idx)}
                        style={{
                          borderColor: isSelected
                            ? opt.colorVar
                            : `color-mix(in srgb, ${opt.colorVar} 45%, transparent)`,
                          backgroundColor: isSelected ? opt.softVar : undefined,
                        }}
                        className={`py-1.5 sm:py-2.5 px-2 sm:px-2.5 rounded-2xl bg-app-elevated/50 border text-app-main transition-all cursor-pointer active:scale-[0.98] flex flex-col items-center gap-0.5 sm:gap-1 group ${
                          isSelected ? 'shadow-sm' : ''
                        }`}
                      >
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <span
                            style={{
                              backgroundColor: opt.softVar,
                              color: opt.colorVar,
                            }}
                            className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg border border-current/25 font-sans text-[11px] sm:text-xs font-bold tabular-nums leading-none inline-flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                          >
                            {opt.keyNum}
                          </span>
                          <span className="font-semibold text-xs sm:text-sm">{opt.label}</span>
                        </div>
                        <span
                          className="text-[10px] sm:text-[10.5px] font-medium leading-tight text-center"
                          style={{ color: isSelected ? opt.colorVar : 'var(--text-muted)' }}
                        >
                          {boxHint}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Compact Leitner Box Reference Path: S-snake 3+3 on Mobile, 1-row on Desktop */}
                {(() => {
                  const boxItems = [
                    { b: 1, label: 'جعبه ۱: ۱ روز' },
                    { b: 2, label: 'جعبه ۲: ۳ روز' },
                    { b: 3, label: 'جعبه ۳: ۷ روز' },
                    { b: 4, label: 'جعبه ۴: ۱۴ روز' },
                    { b: 5, label: 'جعبه ۵: ۱ ماه' },
                    { b: 6, label: 'جعبه ۶: ۲ ماه' },
                  ];
                  const renderBoxPill = (item: { b: number; label: string }) => {
                    const isCurrent = currentWordBox === item.b || (currentWordBox >= 6 && item.b === 6);
                    return (
                      <span
                        className={`px-1.5 sm:px-2 py-0.5 rounded-md border transition-colors text-center truncate w-full sm:w-auto ${
                          isCurrent
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--accent)]/30 font-semibold'
                            : 'bg-app-elevated/35 border-[var(--border-subtle)]/60 text-app-muted/80'
                        }`}
                      >
                        {item.label}
                      </span>
                    );
                  };
                  return (
                    <div className="pt-2.5 mt-0.5 border-t-2 border-app">
                      {/* Mobile S-path: 1 <- 2 <- 3 (down arrow under 3) 4 -> 5 -> 6 */}
                      <div className="sm:hidden space-y-0.5 text-[9.5px] text-app-muted/80">
                        <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1">
                          {renderBoxPill(boxItems[0])}
                          <span className="opacity-60" aria-hidden="true">←</span>
                          {renderBoxPill(boxItems[1])}
                          <span className="opacity-60" aria-hidden="true">←</span>
                          {renderBoxPill(boxItems[2])}
                        </div>
                        <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1 leading-none">
                          <span />
                          <span />
                          <span />
                          <span />
                          <span className="text-center text-[11px] opacity-65" aria-hidden="true">↓</span>
                        </div>
                        <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1">
                          {renderBoxPill(boxItems[5])}
                          <span className="opacity-60" aria-hidden="true">→</span>
                          {renderBoxPill(boxItems[4])}
                          <span className="opacity-60" aria-hidden="true">→</span>
                          {renderBoxPill(boxItems[3])}
                        </div>
                      </div>

                      {/* Desktop 1-row path */}
                      <div className="hidden sm:flex sm:flex-wrap sm:items-center sm:justify-center gap-1.5 text-[10px] text-app-muted/80">
                        {boxItems.map((item) => (
                          <div key={item.b} className="flex items-center gap-1.5">
                            {renderBoxPill(item)}
                            {item.b < 6 && (
                              <span className="text-[10px] opacity-55" aria-hidden="true">←</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
};
