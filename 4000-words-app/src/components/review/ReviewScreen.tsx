import React, { useState, useEffect } from 'react';
import { Book, ChevronRight, CheckCircle2 } from 'lucide-react';
import { reviewService, ReviewItem } from '../../services/reviewService';
import { VocabularyPlayer } from '../practice/VocabularyPlayer';

export const ReviewScreen: React.FC = () => {
  const [reviewItems, setReviewItems] = useState<ReviewItem[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    setReviewItems(reviewService.getVocabularyReviewItems());
  }, [refreshKey]);

  if (isPlaying) {
    const words = reviewService.getVocabularyWordsForReview();
    if (words.length > 0) {
      return (
        <VocabularyPlayer
          words={words}
          onBack={() => {
            setIsPlaying(false);
            setRefreshKey((k) => k + 1);
          }}
        />
      );
    }
    setIsPlaying(false);
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">مرور لغات (Review)</h1>
        <p className="text-sm text-zinc-400 mt-1">
          مرور لغات زمان‌بندی‌شده و لغات سخت از مجموعه ۴۰۰۰ لغت ضروری
        </p>
      </div>

      {reviewItems.length === 0 ? (
        <div className="rounded-2xl bg-white/5 border border-white/10 p-8 text-center space-y-3">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
          <h2 className="text-lg font-semibold text-white">همه لغات مرور شده‌اند!</h2>
          <p className="text-sm text-zinc-400">
            در حال حاضر هیچ لغتی برای مرور وجود ندارد. می‌توانید از بخش تمرین کتاب‌های جدید را مطالعه کنید.
          </p>
        </div>
      ) : (
        <button
          onClick={() => setIsPlaying(true)}
          className="w-full flex items-center justify-between p-5 rounded-2xl bg-gradient-to-r from-purple-600/20 to-indigo-600/20 border border-purple-500/30 hover:border-purple-400/50 transition-all text-left group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center text-purple-300">
              <Book className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">شروع مرور ۴۰۰۰ لغت</h3>
              <p className="text-sm text-zinc-400">
                {reviewItems.length} لغت آماده مرور
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-zinc-400 group-hover:text-white group-hover:translate-x-1 transition-all" />
        </button>
      )}
    </div>
  );
};
