import { useState, useEffect } from 'react';
import { User, UserProgress, NavigationTab } from './types';
import { storageService } from './services/storageService';
import { BottomNav } from './components/common/BottomNav';
import { VocabDashboard } from './components/practice/VocabDashboard';
import { VocabularyPlayer } from './components/practice/VocabularyPlayer';
import { ReviewScreen } from './components/review/ReviewScreen';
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
  const [selectedBookId, setSelectedBookId] = useState<number | null>(null);
  const [reviewWords, setReviewWords] = useState<EEWWord[] | null>(null);

  useEffect(() => {
    const theme = user.settings.appTheme || 'default';
    document.documentElement.setAttribute('data-theme', theme);
  }, [user.settings.appTheme]);

  const handleUpdateUser = (partial: Partial<User>) => {
    const updated = storageService.updateUser(partial);
    setUser(updated);
  };

  const activeWords = reviewWords ?? (selectedBookId ? BOOK_MAP[selectedBookId] : null);

  return (
    <div
      data-theme={user.settings.appTheme || 'default'}
      className={`min-h-[100dvh] transition-colors duration-300 ${user.settings.appTheme || 'default'}`}
    >
      <div className="flex flex-col min-h-[100dvh] max-w-[1200px] mx-auto w-full bg-app-bg text-white relative shadow-2xl overflow-hidden font-sans border-x border-white/5 selection:bg-purple-500/30">
        
        {/* Abstract Background Gradients */}
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="flex-1 flex flex-col relative z-10 overflow-y-auto overflow-x-hidden scroll-smooth">
          <main className="flex-1 pb-24">
            {currentTab === 'practice' && (
              activeWords ? (
                <VocabularyPlayer
                  words={activeWords}
                  onBack={() => {
                    setSelectedBookId(null);
                    setReviewWords(null);
                  }}
                />
              ) : (
                <VocabDashboard
                  onBack={() => {}}
                  onSelectBook={(bookId) => setSelectedBookId(bookId)}
                  onStartReview={(words) => setReviewWords(words)}
                />
              )
            )}

            {currentTab === 'review' && (
              <ReviewScreen />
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
            currentTab={currentTab}
            onSelectTab={(tab) => {
              setCurrentTab(tab);
              setSelectedBookId(null);
              setReviewWords(null);
            }}
          />
        </div>
      </div>
    </div>
  );
}
