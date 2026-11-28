import React from 'react';
import { BookOpen, UserCircle2 } from 'lucide-react';
import { NavigationTab } from '../../types';

interface Props {
  currentTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  avatarLetter?: string | null;
}

export const BottomNav: React.FC<Props> = ({ currentTab, onSelectTab, avatarLetter }) => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-app-card/95 backdrop-blur-xl border-t border-app z-50">
      <div className="flex items-center justify-center gap-4 px-4 py-2.5 max-w-md mx-auto w-full">
        <button
          onClick={() => onSelectTab('practice')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-sm transition-all duration-200 cursor-pointer ${
            currentTab === 'practice'
              ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] shadow-sm'
              : 'text-app-muted hover:text-app-main hover-app-elevated'
          }`}
        >
          <BookOpen className="w-5 h-5" />
          <span>Practice</span>
        </button>

        <button
          onClick={() => onSelectTab('profile')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-sm transition-all duration-200 cursor-pointer ${
            currentTab === 'profile'
              ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] shadow-sm'
              : 'text-app-muted hover:text-app-main hover-app-elevated'
          }`}
        >
          {avatarLetter ? (
            <span className="w-5 h-5 rounded-full bg-[var(--accent)] text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
              {avatarLetter}
            </span>
          ) : (
            <UserCircle2 className="w-5 h-5" />
          )}
          <span>Profile</span>
        </button>
      </div>
    </nav>
  );
};
