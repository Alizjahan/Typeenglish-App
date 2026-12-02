import { useState, useEffect } from 'react';
import { User, UserProgress, NavigationTab } from './types';
import { storageService } from './services/storageService';
import { supabase } from './services/supabaseClient';
import { cloudSyncService } from './services/cloudSyncService';
import { VocabularyMediaService } from './services/vocabularyMediaService';
import { BottomNav } from './components/common/BottomNav';
import { VocabDashboard } from './components/practice/VocabDashboard';
import { VocabularyPlayer } from './components/practice/VocabularyPlayer';
import { ProfileScreen } from './components/profile/ProfileScreen';
import { AuthModal } from './components/auth/AuthModal';
import { OnboardingGuideModal } from './components/common/OnboardingGuideModal';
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
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

const THEME_BAR_COLORS: Record<string, string> = {
  'dark-midnight': '#181411',
  default: '#181411',
  'dark-slate': '#13131d',
  'light-clean': '#edf2ef',
  light: '#edf2ef',
  'light-warm': '#f4efe6',
  'light-rose': '#f8eff2',
};

  useEffect(() => {
    const theme = user.settings.appTheme || 'light-warm';
    document.documentElement.setAttribute('data-theme', theme);
    const barColor = THEME_BAR_COLORS[theme] || '#f4efe6';
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', barColor);
    }
    document.body.style.backgroundColor = barColor;
  }, [user.settings.appTheme]);

  useEffect(() => {
    VocabularyMediaService.setRate(user.settings.ttsRate ?? 1);
  }, [user.settings.ttsRate]);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      if (data.session?.user) {
        setIsLoggedIn(true);
        setShowAuthModal(false);
        await cloudSyncService.pullAndMerge(data.session.user.id);
        if (mounted) {
          setUser(storageService.getUser());
          setSyncVersion((v) => v + 1);
        }
      } else {
        setIsLoggedIn(false);
        setShowAuthModal(true);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        setShowAuthModal(true);
      } else if (event === 'SIGNED_IN' && session?.user) {
        setIsLoggedIn(true);
        setShowAuthModal(false);
        await cloudSyncService.pullAndMerge(session.user.id);
        if (mounted) {
          setUser(storageService.getUser());
          setSyncVersion((v) => v + 1);
        }
      } else if (event === 'SIGNED_OUT') {
        setIsLoggedIn(false);
        setUser(storageService.getUser());
        setSyncVersion((v) => v + 1);
        setShowAuthModal(true);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Re-sync from cloud whenever the tab/app regains focus so phone & laptop stay in sync
  useEffect(() => {
    if (!isLoggedIn) return;
    const syncOnFocus = async () => {
      if (document.visibilityState === 'hidden') return;
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        await cloudSyncService.pullAndMerge(data.session.user.id);
        setUser(storageService.getUser());
        setSyncVersion((v) => v + 1);
      }
    };
    window.addEventListener('focus', syncOnFocus);
    document.addEventListener('visibilitychange', syncOnFocus);
    return () => {
      window.removeEventListener('focus', syncOnFocus);
      document.removeEventListener('visibilitychange', syncOnFocus);
    };
  }, [isLoggedIn]);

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
    setCurrentTab('practice');
  };

  const avatarLetter =
    isLoggedIn && user.name && user.name !== 'Learner'
      ? user.name.trim()[0].toUpperCase()
      : null;

  return (
    <div
      data-theme={user.settings.appTheme || 'light-warm'}
      className="min-h-[100dvh] transition-colors duration-250 bg-app-bg text-app-main"
    >
      <AuthModal
        isOpen={showAuthModal}
        isPasswordRecovery={isPasswordRecovery}
        onSuccess={(info) => {
          setShowAuthModal(false);
          setIsLoggedIn(true);
          const currentUser = storageService.getUser();
          setUser(currentUser);
          setSyncVersion((v) => v + 1);
          const pendingOnboarding = localStorage.getItem('te_pending_onboarding') === '1';
          if ((info?.isNewSignUp || pendingOnboarding) && !currentUser.settings.hasSeenOnboarding) {
            localStorage.removeItem('te_pending_onboarding');
            setShowOnboardingModal(true);
          }
        }}
        onContinueAsGuest={() => setShowAuthModal(false)}
        onClearRecovery={() => setIsPasswordRecovery(false)}
      />

      <OnboardingGuideModal
        isOpen={showOnboardingModal}
        onComplete={() => {
          localStorage.removeItem('te_pending_onboarding');
          handleUpdateUser({ settings: { ...user.settings, hasSeenOnboarding: true } });
          cloudSyncService.scheduleAutoPush();
          setShowOnboardingModal(false);
        }}
      />

      <div className="flex flex-col min-h-[100dvh] w-full bg-app-bg relative overflow-hidden font-sans selection:bg-cyan-500/30">
        <div className="flex-1 flex flex-col relative z-10 overflow-y-auto overflow-x-hidden scroll-smooth">
          <main className="flex-1 pb-24">
            {currentTab === 'practice' && (
              activeWords ? (
                <VocabularyPlayer
                  words={activeWords}
                  isReviewMode={isReviewMode}
                  ttsRate={user.settings.ttsRate ?? 1}
                  onChangeTtsRate={(rate) =>
                    handleUpdateUser({ settings: { ...user.settings, ttsRate: rate } })
                  }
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
                onOpenAuthModal={() => setShowAuthModal(true)}
                onStartReview={handleStartReview}
                onCloudSyncComplete={() => {
                  setUser(storageService.getUser());
                  setSyncVersion((v) => v + 1);
                }}
              />
            )}
          </main>

          <BottomNav
            currentTab={currentTab === 'review' ? 'practice' : currentTab}
            avatarLetter={avatarLetter}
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
