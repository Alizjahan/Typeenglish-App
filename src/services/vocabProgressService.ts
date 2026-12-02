export interface VocabProgress {
  wordId: string;
  box: number; // 0=New, 1=1d, 2=3d, 3=7d, 4=14d, 5=30d, 6=60d (Mastered), 7+=120d
  lastSeenAt: number;
  nextReviewAt: number;
  timesSeen: number;
  timesCorrect: number;
}

export type Rating = 'unknown' | 'hard' | 'medium' | 'easy';

export const MASTERED_BOX = 6;

export const BOX_INTERVALS_DAYS: Record<number, number> = {
  1: 1,
  2: 3,
  3: 7,
  4: 14,
  5: 30,
  6: 60,
};

const STORAGE_KEY = 'te_vocab_progress';
const USER_STORAGE_KEY = 'type_english_user';

export function getNextBoxAndDays(currentBox: number, rating: Rating): { nextBox: number; days: number } {
  if (rating === 'unknown') {
    return { nextBox: 1, days: 0 };
  }
  if (rating === 'hard') {
    const nextBox = currentBox <= 1 ? 1 : Math.max(1, currentBox - 1);
    return { nextBox, days: BOX_INTERVALS_DAYS[nextBox] ?? 120 };
  }
  if (rating === 'medium') {
    const nextBox = Math.min(Math.max(1, currentBox) + 1, 6);
    return { nextBox, days: BOX_INTERVALS_DAYS[nextBox] ?? 60 };
  }
  // 'easy'
  const nextBox = currentBox === 0 ? 3 : Math.min(currentBox + 2, 7);
  return { nextBox, days: BOX_INTERVALS_DAYS[nextBox] ?? 120 };
}

export function calculateNextReviewTimestamp(
  days: number,
  rolloverHour: number = 4,
  nowMs: number = Date.now()
): number {
  if (days === 0) return nowMs;
  const safeHour = Math.min(23, Math.max(0, Math.floor(rolloverHour)));
  const base = new Date(nowMs);
  const target = new Date(base.getFullYear(), base.getMonth(), base.getDate(), safeHour, 0, 0, 0);
  if (base.getHours() < safeHour) {
    target.setDate(target.getDate() - 1);
  }
  target.setDate(target.getDate() + days);
  return target.getTime();
}

export function formatIntervalLabelFa(days: number): string {
  if (days === 0) return 'همین جلسه';
  if (days === 1) return '۱ روز دیگر';
  if (days === 3) return '۳ روز دیگر';
  if (days === 7) return '۷ روز دیگر';
  if (days === 14) return '۱۴ روز دیگر';
  if (days === 30) return '۱ ماه دیگر';
  if (days === 60) return '۲ ماه دیگر';
  if (days >= 120) return '۴ ماه دیگر';
  return `${days} روز دیگر`;
}

function getStoredRolloverHour(): number {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return 4;
    const parsed = JSON.parse(raw);
    const hour = parsed?.settings?.reviewRolloverHour;
    return typeof hour === 'number' && hour >= 0 && hour <= 23 ? hour : 4;
  } catch {
    return 4;
  }
}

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
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('vocab-progress-updated'));
    }
  },

  getProgress(wordId: string): VocabProgress | null {
    const all = this.getAllProgress();
    return all[wordId] || null;
  },

  rateWord(wordId: string, rating: Rating, accuracy: number, rolloverHour?: number) {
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

    const { nextBox, days } = getNextBoxAndDays(current.box, rating);
    const effectiveRolloverHour = rolloverHour ?? getStoredRolloverHour();
    current.box = nextBox;
    current.nextReviewAt = calculateNextReviewTimestamp(days, effectiveRolloverHour, now);

    all[wordId] = current;
    this.saveProgress(all);
    import('./cloudSyncService').then(({ cloudSyncService }) => {
      cloudSyncService.scheduleAutoPush();
    }).catch(() => {});
  },

  rescheduleFutureReviews(newRolloverHour: number) {
    const safeHour = Math.min(23, Math.max(0, Math.floor(newRolloverHour)));
    const all = this.getAllProgress();
    const now = Date.now();
    let changed = false;

    for (const p of Object.values(all)) {
      if (p.nextReviewAt > now) {
        const target = new Date(p.nextReviewAt);
        target.setHours(safeHour, 0, 0, 0);
        const updatedTs = target.getTime();
        if (updatedTs !== p.nextReviewAt) {
          p.nextReviewAt = updatedTs;
          changed = true;
        }
      }
    }

    if (changed) {
      this.saveProgress(all);
    }

    import('./cloudSyncService').then(({ cloudSyncService }) => {
      cloudSyncService.scheduleAutoPush();
    }).catch(() => {});
  },
};
