export type PartOfSpeechCode =
  | 'n'
  | 'v'
  | 'adj'
  | 'adv'
  | 'prep'
  | 'conj'
  | 'pron'
  | 'interj'
  | 'phrase';

export interface WordLexiconEntry {
  pos: PartOfSpeechCode;
  syn: string[];
  ant: string[];
}

export const POS_LABELS: Record<PartOfSpeechCode, string> = {
  v: 'فعل · verb',
  n: 'اسم · noun',
  adj: 'صفت · adj',
  adv: 'قید · adv',
  prep: 'حرف اضافه · prep',
  conj: 'حرف ربط · conj',
  pron: 'ضمیر · pron',
  interj: 'حرف ندا · interj',
  phrase: 'عبارت · phrase',
};

const bookCache = new Map<number, Record<string, WordLexiconEntry>>();
const inflightRequests = new Map<number, Promise<Record<string, WordLexiconEntry>>>();

export function getBookNumberFromWordId(wordId: string): number | null {
  const match = /^eew-b([1-6])-/.exec(wordId);
  if (!match) return null;
  return Number(match[1]);
}

export function getPosLabel(pos?: string): string {
  if (!pos) return '';
  return POS_LABELS[pos as PartOfSpeechCode] ?? pos;
}

export const wordLexiconService = {
  async loadBook(bookNum: number): Promise<Record<string, WordLexiconEntry>> {
    if (bookCache.has(bookNum)) {
      return bookCache.get(bookNum)!;
    }
    if (inflightRequests.has(bookNum)) {
      return inflightRequests.get(bookNum)!;
    }

    const baseUrl = import.meta.env.BASE_URL || './';
    const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    const url = `${normalizedBase}data/lexicon-book-${bookNum}.json`;

    const promise = fetch(url)
      .then(async (res) => {
        if (!res.ok) return {};
        const data = (await res.json()) as Record<string, WordLexiconEntry>;
        bookCache.set(bookNum, data);
        return data;
      })
      .catch(() => ({}))
      .finally(() => {
        inflightRequests.delete(bookNum);
      });

    inflightRequests.set(bookNum, promise);
    return promise;
  },

  async getLexiconForWord(wordId: string): Promise<WordLexiconEntry | null> {
    const bookNum = getBookNumberFromWordId(wordId);
    if (!bookNum) return null;
    const bookData = await this.loadBook(bookNum);
    return bookData[wordId] ?? null;
  },

  getCachedLexiconForWord(wordId: string): WordLexiconEntry | null {
    const bookNum = getBookNumberFromWordId(wordId);
    if (!bookNum) return null;
    return bookCache.get(bookNum)?.[wordId] ?? null;
  },

  async loadBooksForWordIds(wordIds: string[]): Promise<void> {
    const bookNums = new Set<number>();
    for (const id of wordIds) {
      const b = getBookNumberFromWordId(id);
      if (b !== null) bookNums.add(b);
    }
    await Promise.all(Array.from(bookNums).map((b) => this.loadBook(b)));
  },
};
