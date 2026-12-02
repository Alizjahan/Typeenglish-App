import React, { useEffect, useMemo, useState } from 'react';
import { Book, Cloud, Play, Search, Target, Volume2, X } from 'lucide-react';
import { vocabProgressService, MASTERED_BOX } from '../../services/vocabProgressService';
import { VocabularyMediaService } from '../../services/vocabularyMediaService';
import { wordLexiconService, getPosLabel } from '../../services/wordLexiconService';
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

export type WordListMode = 'studied' | 'mastered' | 'due';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  mode?: WordListMode;
  onStartReview?: (reviewWords: EEWWord[]) => void;
}

const MODE_META: Record<
  WordListMode,
  { title: string; emptyText: string; icon: React.ComponentType<{ className?: string }>; colorVar: string; softVar: string }
> = {
  studied: {
    title: 'لغات مطالعه‌شده',
    emptyText: 'هنوز لغتی مطالعه نشده است.',
    icon: Book,
    colorVar: 'var(--stat-1)',
    softVar: 'var(--stat-1-soft)',
  },
  mastered: {
    title: 'لغات تسلط کامل',
    emptyText: 'هنوز لغتی به سطح تسلط کامل (جعبه ۶) نرسیده است.',
    icon: Target,
    colorVar: 'var(--stat-2)',
    softVar: 'var(--stat-2-soft)',
  },
  due: {
    title: 'لغات آماده مرور',
    emptyText: 'در حال حاضر لغتی آماده مرور نیست.',
    icon: Cloud,
    colorVar: 'var(--stat-3)',
    softVar: 'var(--stat-3-soft)',
  },
};

export const StudiedWordsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  mode = 'studied',
  onStartReview,
}) => {
  const [search, setSearch] = useState('');
  const [, setLexiconTick] = useState(0);

  useEffect(() => {
    if (isOpen) setSearch('');
  }, [isOpen, mode]);

  const studiedWordsList = useMemo(() => {
    if (!isOpen) return [];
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
    const now = Date.now();
    return Object.values(all)
      .filter((p) => {
        if (!wordMap.has(p.wordId)) return false;
        if (mode === 'mastered') return p.box >= MASTERED_BOX;
        if (mode === 'due') return p.box > 0 && p.nextReviewAt <= now;
        return p.box > 0;
      })
      .sort((a, b) =>
        mode === 'due'
          ? (a.nextReviewAt || 0) - (b.nextReviewAt || 0)
          : (b.lastSeenAt || 0) - (a.lastSeenAt || 0)
      )
      .map((p) => ({
        word: wordMap.get(p.wordId)!,
        progress: p,
        fa: WORD_TRANSLATIONS_FA[wordMap.get(p.wordId)!.word] ?? '',
      }));
  }, [isOpen, mode]);

  const filteredWords = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return studiedWordsList;
    return studiedWordsList.filter(
      (item) => item.word.word.toLowerCase().includes(q) || item.fa.includes(q)
    );
  }, [studiedWordsList, search]);

  useEffect(() => {
    if (!isOpen || studiedWordsList.length === 0) return;
    let active = true;
    wordLexiconService
      .loadBooksForWordIds(studiedWordsList.map((item) => item.word.id))
      .then(() => {
        if (active) setLexiconTick((t) => t + 1);
      });
    return () => {
      active = false;
    };
  }, [isOpen, studiedWordsList]);

  if (!isOpen) return null;

  const meta = MODE_META[mode];
  const HeaderIcon = meta.icon;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[82vh] rounded-3xl bg-app-card border border-app shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-app flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: meta.softVar, color: meta.colorVar }}
            >
              <HeaderIcon className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-app-main font-persian" dir="rtl">
              {meta.title} ({studiedWordsList.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-app-muted hover:text-app-main hover-app-elevated transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-app">
          <div className="relative">
            <Search className="w-4 h-4 text-app-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="جستجو به انگلیسی یا فارسی..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-app-elevated border border-app text-app-main text-sm outline-none focus:border-[var(--accent)] font-persian"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filteredWords.length === 0 ? (
            <div className="text-center py-10 text-sm text-app-muted font-persian" dir="rtl">
              {search.trim() ? 'لغتی با این جستجو یافت نشد.' : meta.emptyText}
            </div>
          ) : (
            filteredWords.map(({ word, progress, fa }) => {
              const posLabel = getPosLabel(wordLexiconService.getCachedLexiconForWord(word.id)?.pos);
              return (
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
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-bold text-sm sm:text-base text-app-main truncate">
                        {word.word}
                      </span>
                      <span
                        className="text-xs text-app-muted tracking-normal"
                        style={{ fontFamily: "'Noto Sans', system-ui, -apple-system, sans-serif" }}
                      >
                        /{word.ipa}/
                      </span>
                      <span
                        className="text-xs sm:text-sm font-semibold text-[var(--accent-text)] font-persian"
                        dir="rtl"
                      >
                        {fa}
                      </span>
                    </div>
                    {posLabel && (
                      <div className="mt-1">
                        <span
                          className="inline-block px-1.5 py-0.5 rounded-md border text-[11px] font-medium leading-tight font-persian"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent-text)',
                            borderColor: 'color-mix(in srgb, var(--accent) 35%, transparent)',
                          }}
                          dir="rtl"
                        >
                          {posLabel}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <span
                  className={`text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                    progress.box >= MASTERED_BOX
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'bg-app-card text-app-muted border border-app'
                  }`}
                >
                  {progress.box >= MASTERED_BOX ? 'Mastered' : `Box ${progress.box}`}
                </span>
              </div>
              );
            })
          )}
        </div>

        {mode === 'due' && studiedWordsList.length > 0 && onStartReview && (
          <div className="p-4 border-t border-app bg-app-card flex justify-center">
            <button
              type="button"
              onClick={() => {
                const wordsToReview = studiedWordsList.map((item) => item.word);
                onClose();
                onStartReview(wordsToReview);
              }}
              className="w-full sm:w-auto px-7 py-3 rounded-xl bg-[var(--accent)] hover:opacity-90 active:scale-[0.98] text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer font-persian"
              dir="rtl"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>شروع مرور ({studiedWordsList.length})</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
