export interface VocabProgress {
  wordId: string;
  box: number; // 1=Hard/Unknown, 2=Medium, 3=Easy, 4=2w, 5+=Mastered
  lastSeenAt: number;
  nextReviewAt: number;
  timesSeen: number;
  timesCorrect: number;
}

export type Rating = 'unknown' | 'hard' | 'medium' | 'easy';

const STORAGE_KEY = 'te_vocab_progress';
const DAY_MS = 24 * 60 * 60 * 1000;

export const vocabProgressService = {
  getAllProgress(): Record<string, VocabProgress> {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  },

  saveProgress(data: Record<string, VocabProgress>) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },

  getProgress(wordId: string): VocabProgress | null {
    const all = this.getAllProgress();
    return all[wordId] || null;
  },

  rateWord(wordId: string, rating: Rating, accuracy: number) {
    const all = this.getAllProgress();
    const now = Date.now();
    const current: VocabProgress = all[wordId] ?? {
      wordId,
      box: 0,
      lastSeenAt: 0,
      nextReviewAt: 0,
      timesSeen: 0,
      timesCorrect: 0,
    };

    current.timesSeen += 1;
    if (accuracy >= 80 && rating !== 'unknown') {
      current.timesCorrect += 1;
    }
    current.lastSeenAt = now;

    if (rating === 'unknown') {
      // Reset to Box 1 and mark immediately due so it stays in the Leitner queue
      current.box = 1;
      current.nextReviewAt = now;
    } else if (rating === 'hard') {
      current.box = 1;
      current.nextReviewAt = now + 1 * DAY_MS;
    } else if (rating === 'medium') {
      current.box = Math.min(Math.max(2, current.box), 3);
      current.nextReviewAt = now + 3 * DAY_MS;
    } else if (rating === 'easy') {
      current.box = Math.max(3, current.box + 1);
      // Box 3: 7d, Box 4: 14d, Box 5: 30d, Box 6: 60d, Box 7+: 120d
      const daysByBox: Record<number, number> = {
        3: 7,
        4: 14,
        5: 30,
        6: 60,
      };
      const days = daysByBox[current.box] ?? 120;
      current.nextReviewAt = now + days * DAY_MS;
    }

    all[wordId] = current;
    this.saveProgress(all);
    import('./cloudSyncService').then(({ cloudSyncService }) => {
      cloudSyncService.scheduleAutoPush();
    }).catch(() => {});
  },
};
