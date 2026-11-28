import { useState, useEffect } from 'react';
import { User, UserProgress, NavigationTab } from './types';
import { storageService } from './services/storageService';
import { supabase } from './services/supabaseClient';
import { cloudSyncService } from './services/cloudSyncService';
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
  const [syncVersion, setSyncVersion] = useState(0);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  useEffect(() => {
    const theme = user.settings.appTheme || 'light-warm';
    document.documentElement.setAttribute('data-theme', theme);
  }, [user.settings.appTheme]);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session?.user && mounted) {
        await cloudSyncService.pullAndMerge(data.session.user.id);
        if (mounted) {
          setUser(storageService.getUser());
          setSyncVersion((v) => v + 1);
        }
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        setCurrentTab('profile');
      } else if (event === 'SIGNED_IN' && session?.user) {
        await cloudSyncService.pullAndMerge(session.user.id);
        if (mounted) {
          setUser(storageService.getUser());
          setSyncVersion((v) => v + 1);
        }
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleUpdateUser = (partial: Partial<User>) => {
    const updated = storageService.updateUser(partial);
    setUser(updated);
  };

  const handleSelectBook = (bookId: number) => {
    const bookWords = BOOK_MAP[bookId] || [];
    const raw = localStorage.getItem('te_vocab_progress');
    const allProgress = raw ? JSON.parse(raw) : {};
    const unstudied = bookWords.filter((w) => !allProgress[w.id] || allProgress[w.id].box === 0);
    setActiveWords(unstudied.length > 0 ? unstudied : bookWords);
    setIsReviewMode(false);
  };

  const handleStartReview = (words: EEWWord[]) => {
    setActiveWords(words);
    setIsReviewMode(true);
  };

  return (
    <div
      data-theme={user.settings.appTheme || 'light-warm'}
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
                  key={syncVersion}
                  onSelectBook={handleSelectBook}
                  onStartReview={handleStartReview}
                />
              )
            )}

            {currentTab === 'profile' && (
              <ProfileScreen
                key={syncVersion}
                user={user}
                progress={progress}
                onUpdateUser={handleUpdateUser}
                onOpenPlacementTest={() => {}}
                isPasswordRecovery={isPasswordRecovery}
                onClearPasswordRecovery={() => setIsPasswordRecovery(false)}
                onCloudSyncComplete={() => {
                  setUser(storageService.getUser());
                  setSyncVersion((v) => v + 1);
                }}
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
