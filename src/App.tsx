import { useState, useEffect } from 'react';
import { User, UserProgress, NavigationTab } from './types';
import { storageService } from './services/storageService';
import { vocabProgressService } from './services/vocabProgressService';
import { BottomNav } from './components/common/BottomNav';
import { VocabDashboard } from './components/practice/VocabDashboard';
import { VocabularyPlayer } from './components/practice/VocabularyPlayer';
import { ProfileScreen } from './components/profile/ProfileScreen';
import {
  book1Vocab,
  book2Vocab,
  book3Vocab,
  book4Vocab,
  book5Vocab,
  book6Vocab,
  EEWWord,
} from './data/vocabulary/eew_books';

const BOOK_MAP: Record<number, EEWWord[]> = {
  1: book1Vocab,
  2: book2Vocab,
  3: book3Vocab,
  4: book4Vocab,
  5: book5Vocab,
  6: book6Vocab,
};

export default function App() {
  const [user, setUser] = useState<User>(() => storageService.getUser());
  const [progress] = useState<UserProgress>(() => storageService.getProgress());
  const [currentTab, setCurrentTab] = useState<NavigationTab>('practice');
  const [activeWords, setActiveWords] = useState<EEWWord[] | null>(null);
  const [isReviewMode, setIsReviewMode] = useState(false);

  useEffect(() => {
    const theme = user.settings.appTheme || 'dark-midnight';
    document.documentElement.setAttribute('data-theme', theme);
  }, [user.settings.appTheme]);

  const handleUpdateUser = (partial: Partial<User>) => {
    const updated = storageService.updateUser(partial);
    setUser(updated);
  };

  const handleSelectBook = (bookId: number) => {
    const bookWords = BOOK_MAP[bookId] || [];
    const allProgress = vocabProgressService.getAllProgress();
    const unstudied = bookWords.filter((w) => !allProgress[w.id] || allProgress[w.id].box === 0);
    // Start with unstudied words first; if all studied, allow full book practice
    setActiveWords(unstudied.length > 0 ? unstudied : bookWords);
    setIsReviewMode(false);
  };

  const handleStartReview = (words: EEWWord[]) => {
    setActiveWords(words);
    setIsReviewMode(true);
  };

  return (
    <div
      data-theme={user.settings.appTheme || 'dark-midnight'}
      className="min-h-[100dvh] transition-colors duration-250 bg-app-bg text-app-main"
    >
      <div className="flex flex-col min-h-[100dvh] w-full bg-app-bg relative overflow-hidden font-sans selection:bg-cyan-500/30">
        <div className="flex-1 flex flex-col relative z-10 overflow-y-auto overflow-x-hidden scroll-smooth">
          <main className="flex-1 pb-24">
            {currentTab === 'practice' && (
              activeWords ? (
                <VocabularyPlayer
                  words={activeWords}
                  isReviewMode={isReviewMode}
                  onBack={() => {
                    setActiveWords(null);
                    setIsReviewMode(false);
                  }}
                />
              ) : (
                <VocabDashboard
                  onSelectBook={handleSelectBook}
                  onStartReview={handleStartReview}
                />
              )
            )}

            {currentTab === 'profile' && (
              <ProfileScreen
                user={user}
                progress={progress}
                onUpdateUser={handleUpdateUser}
                onOpenPlacementTest={() => {}}
              />
            )}
          </main>

          <BottomNav
            currentTab={currentTab === 'review' ? 'practice' : currentTab}
            onSelectTab={(tab) => {
              setCurrentTab(tab);
              setActiveWords(null);
              setIsReviewMode(false);
            }}
          />
        </div>
      </div>
    </div>
  );
}
