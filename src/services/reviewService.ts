import { vocabProgressService } from './vocabProgressService';
import {
  book1Vocab,
  book2Vocab,
  book3Vocab,
  book4Vocab,
  book5Vocab,
  book6Vocab,
  EEWWord,
} from '../data/vocabulary/eew_books';

export type ReviewCategory = 'vocabulary';

export interface ReviewItem {
  skill: ReviewCategory;
  sourceId: string;
  reason: string;
  priority: number;
}

export const reviewService = {
  getVocabularyReviewItems(): ReviewItem[] {
    const allProgress = vocabProgressService.getAllProgress();
    const now = Date.now();
    const items: ReviewItem[] = [];

    for (const [id, p] of Object.entries(allProgress)) {
      if (p.box > 0 && p.nextReviewAt <= now) {
        items.push({
          skill: 'vocabulary',
          sourceId: id,
          reason: 'Due for review',
          priority: now - p.nextReviewAt,
        });
      } else if (p.box === 1) {
        items.push({
          skill: 'vocabulary',
          sourceId: id,
          reason: 'Hard word',
          priority: 0,
        });
      }
    }

    const unique = Array.from(new Map(items.map((i) => [i.sourceId, i])).values());
    return unique.sort((a, b) => b.priority - a.priority);
  },

  getVocabularyWordsForReview(): EEWWord[] {
    const items = this.getVocabularyReviewItems();
    const allVocab = [
      ...book1Vocab,
      ...book2Vocab,
      ...book3Vocab,
      ...book4Vocab,
      ...book5Vocab,
      ...book6Vocab,
    ];
    const vocabMap = new Map(allVocab.map((w) => [w.id, w]));
    return items.map((i) => vocabMap.get(i.sourceId)).filter((w): w is EEWWord => !!w);
  },

  getTotalReviewCount(): number {
    return this.getVocabularyReviewItems().length;
  },
};
