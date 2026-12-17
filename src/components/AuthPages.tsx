import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { FocusArea } from '../lib/firebase';
import { CLASS_ORDER, DISTANCE_CLASSES } from '../lib/acousticClassifier';

interface AuthPageProps {
  mode: 'login' | 'signup';
  onSwitchMode: (mode: 'login' | 'signup') => void;
  onAuthSuccess: () => void;
}

function formatAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). You can use "Continue with Google" right away, or enable Email/Password in your Firebase console.';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Try logging in instead.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Please choose a stronger password with at least 6 characters.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Sign-in popup was closed before completing authentication.';
  }
  return raw;
}

export function AuthPage({ mode, onSwitchMode, onAuthSuccess }: AuthPageProps) {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [focusArea, setFocusArea] = useState<FocusArea>('researcher');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSignup = mode === 'signup';

  const handleModeChange = (nextMode: 'login' | 'signup') => {
    setError(null);
    onSwitchMode(nextMode);
  };

  const handleGoogleAuth = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle(focusArea);
      onAuthSuccess();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    if (isSignup && !displayName.trim()) {
      setError('Please enter your full name to create an account.');
      return;
    }
    if (isSignup && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (isSignup) {
        await signUpWithEmail(displayName, email, password, focusArea);
      } else {
        await signInWithEmail(email, password);
      }
      onAuthSuccess();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-[1360px] px-6 py-8 sm:py-12">
      <div className="mx-auto max-w-5xl grid grid-cols-1 lg:grid-cols-[1.15fr_420px] gap-10 items-start">
        {/* Left Context Column */}
        <div className="space-y-6 pt-1">
          <div>
            <div className="text-xs font-mono font-semibold text-sky-700">
              OceanPulse · Acoustic Oceanography &amp; ML Workbench
            </div>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              AI-Based Underwater Communication Distance Classification
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
              {isSignup
                ? 'Create your OceanPulse account to launch the interactive underwater acoustic classifier, train synthetic ocean datasets, and save telemetry runs.'
                : 'Log in to OceanPulse to open the interactive underwater acoustic distance classifier, ocean channel simulator, and AI signal analyst.'}
            </p>
          </div>

          <figure className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <img
              src="/src/assets/images/underwater_acoustic_channel_diagram_1797516172238.jpg"
              alt="Diagram of underwater acoustic signal transmission, seawater absorption, and multipath propagation"
              className="w-full h-48 sm:h-56 object-cover"
            />
            <figcaption className="px-4 py-2.5 border-t border-slate-200 text-xs text-slate-600">
              Classify underwater acoustic links from frequency attenuation, SNR, delay spread, and ocean depth.
            </figcaption>
          </figure>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
            {CLASS_ORDER.map((cls) => {
              const meta = DISTANCE_CLASSES[cls];
              return (
                <div key={cls} className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 space-y-0.5">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                    <span
                      className="inline-block h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: meta.accentHex }}
                    />
                    <span className="truncate">{meta.shortLabel}</span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {meta.rangeText}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Form Card */}
        <div className="border border-slate-200 bg-white rounded-xl p-6 space-y-5">
          {/* Segmented Log In / Sign Up Switcher */}
          <div
            role="tablist"
            aria-label="Account mode"
            className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isSignup}
              onClick={() => handleModeChange('login')}
              className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                !isSignup
                  ? 'bg-white text-slate-900 border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isSignup}
              onClick={() => handleModeChange('signup')}
              className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                isSignup
                  ? 'bg-white text-slate-900 border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign Up
            </button>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isSignup ? 'Create your OceanPulse account' : 'Log in to OceanPulse'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isSignup
                ? 'Sign up to access the classifier and save runs'
                : 'Sign in to enter the main OceanPulse workbench'}
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleAuth}
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>{isSignup ? 'Sign up with Google' : 'Continue with Google'}</span>
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200" />
            <span className="mx-3 text-[11px] font-mono uppercase tracking-wider text-slate-400">
              or
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 leading-relaxed"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="auth-name" className="block text-xs font-medium text-slate-800">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="auth-focus" className="block text-xs font-medium text-slate-800">
                    Role / Focus
                  </label>
                  <select
                    id="auth-focus"
                    value={focusArea}
                    onChange={(e) => setFocusArea(e.target.value as FocusArea)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  >
                    <option value="researcher">Marine / AI Researcher</option>
                    <option value="student">Student / Learner</option>
                    <option value="engineer">Acoustic / Robotics Engineer</option>
                  </select>
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-800">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-password" className="block text-xs font-medium text-slate-800">
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSignup ? 'Minimum 6 characters' : 'Enter your password'}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 pr-10 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50 transition-colors"
            >
              {loading
                ? isSignup
                  ? 'Creating account...'
                  : 'Logging in...'
                : isSignup
                  ? 'Create Account'
                  : 'Log In'}
            </button>
          </form>

          <div className="border-t border-slate-200 pt-4 text-center text-xs text-slate-600">
            {isSignup ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => handleModeChange('login')}
                  className="font-semibold text-sky-700 hover:text-sky-900 hover:underline"
                >
                  Log In
                </button>
              </>
            ) : (
              <>
                Need an OceanPulse account?{' '}
                <button
                  type="button"
                  onClick={() => handleModeChange('signup')}
                  className="font-semibold text-sky-700 hover:text-sky-900 hover:underline"
                >
                  Sign Up
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
