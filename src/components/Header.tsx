import React from 'react';
import { useAuth } from '../context/AuthContext';

export type AppView = 'workbench' | 'login' | 'signup';

interface HeaderProps {
  activeView: AppView;
  canAccessWorkbench: boolean;
  onNavigateView: (view: AppView, hashTarget?: string) => void;
  onOpenAiAnalyst: () => void;
}

export function Header({
  activeView,
  canAccessWorkbench,
  onNavigateView,
  onOpenAiAnalyst,
}: HeaderProps) {
  const { user, profile, logOut } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-6 px-6 py-3.5">
        <a
          href={canAccessWorkbench ? '#top' : '#login'}
          onClick={(e) => {
            e.preventDefault();
            if (canAccessWorkbench) {
              onNavigateView('workbench', 'top');
            } else {
              onNavigateView('login');
            }
          }}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600"
        >
          OceanPulse
        </a>

        {canAccessWorkbench ? (
          <>
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
            >
              <a
                href="#classifier"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateView('workbench', 'classifier');
                }}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Classifier
              </a>
              <a
                href="#dataset-lab"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateView('workbench', 'dataset-lab');
                }}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Dataset &amp; AI
              </a>
              <a
                href="#how-to-build"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateView('workbench', 'how-to-build');
                }}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                How to Build
              </a>
              {user ? (
                <>
                  <a
                    href="#saved-runs"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateView('workbench', 'saved-runs');
                    }}
                    className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                  >
                    {profile?.displayName ? `${profile.displayName.split(' ')[0]}'s Runs` : 'Saved Runs'}
                  </a>
                  <button
                    type="button"
                    onClick={() => logOut()}
                    className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                  >
                    Log Out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigateView('login')}
                    className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                  >
                    Log In
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateView('signup')}
                    className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                  >
                    Sign Up
                  </button>
                </>
              )}
            </nav>

            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={onOpenAiAnalyst}
                className="px-4 py-2 text-xs font-semibold text-white bg-sky-700 rounded-lg hover:bg-sky-800 active:bg-sky-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              >
                Ask AI Analyst
              </button>
            </div>
          </>
        ) : (
          <nav aria-label="Account navigation" className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateView('login')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeView === 'login'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => onNavigateView('signup')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeView === 'signup'
                  ? 'bg-sky-700 text-white'
                  : 'border border-slate-300 text-slate-800 hover:bg-slate-50'
              }`}
            >
              Sign Up
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
