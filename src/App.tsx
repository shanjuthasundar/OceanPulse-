/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  CLASS_ORDER,
  DEFAULT_MODEL,
  DISTANCE_CLASSES,
  OCEAN_PRESETS,
  classifyWithModel,
  generateAcousticDataset,
  trainDistanceModel,
  type AcousticFeatures,
  type TrainedAcousticModel,
} from './lib/acousticClassifier';
import { useAuth } from './context/AuthContext';
import { Header, type AppView } from './components/Header';
import { ClassifierWorkspace } from './components/ClassifierWorkspace';
import { DatasetModelLab } from './components/DatasetModelLab';
import { HowToBuildGuide } from './components/HowToBuildGuide';
import { SavedRunsSection } from './components/SavedRunsSection';
import { AuthPage } from './components/AuthPages';
import { AiAnalystModal } from './components/AiAnalystModal';

const INITIAL_PRESET = OCEAN_PRESETS[1]; // Coastal Shelf Array (Medium Range)

export default function App() {
  const { authReady, user, profile, saveRun, logOut, resendVerification, refreshAuthUser } = useAuth();
  const [isAutostart] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  });

  const [activeView, setActiveView] = useState<AppView>(() => {
    if (typeof window !== 'undefined') {
      if (new URLSearchParams(window.location.search).get('autostart') === '1') {
        return 'workbench';
      }
      if (window.location.hash === '#signup') return 'signup';
    }
    return 'login';
  });

  const [model, setModel] = useState<TrainedAcousticModel>(DEFAULT_MODEL);
  const [features, setFeatures] = useState<AcousticFeatures>(INITIAL_PRESET.features);
  const [activePresetId, setActivePresetId] = useState<string | null>(INITIAL_PRESET.id);
  const [analystOpen, setAnalystOpen] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);

  const canAccessWorkbench = Boolean(user) || isAutostart;

  const result = useMemo(
    () => classifyWithModel(features, model),
    [features, model]
  );

  // Redirect automatically to main workbench when authenticated, or back to login when signed out
  useEffect(() => {
    if (!authReady) return;
    if (user) {
      setActiveView((prev) => {
        if (prev === 'login' || prev === 'signup') {
          if (window.location.hash === '#login' || window.location.hash === '#signup') {
            window.history.replaceState(null, '', '/');
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return 'workbench';
        }
        return prev;
      });
    } else if (!isAutostart) {
      setActiveView((prev) => (prev === 'workbench' ? 'login' : prev));
    }
  }, [authReady, user, isAutostart]);

  useEffect(() => {
    const onHashChange = () => {
      if (!user && !isAutostart) {
        if (window.location.hash === '#signup') setActiveView('signup');
        else setActiveView('login');
        return;
      }
      if (window.location.hash === '#login') setActiveView('login');
      else if (window.location.hash === '#signup') setActiveView('signup');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [user, isAutostart]);

  const navigateView = (view: AppView, hashTarget?: string) => {
    if (view === 'workbench' && !user && !isAutostart) {
      setActiveView('login');
      window.history.replaceState(null, '', '#login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setActiveView(view);
    if (view === 'login') {
      window.history.replaceState(null, '', '#login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (view === 'signup') {
      window.history.replaceState(null, '', '#signup');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const nextHash = hashTarget ? `#${hashTarget}` : '';
    window.history.replaceState(null, '', nextHash || (isAutostart ? '?autostart=1' : '/'));
    if (hashTarget) {
      setTimeout(() => {
        const el = document.getElementById(hashTarget);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleChangeFeature = <K extends keyof AcousticFeatures>(
    key: K,
    value: AcousticFeatures[K]
  ) => {
    setActivePresetId(null);
    setFeatures((prev) => ({ ...prev, [key]: value }));
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = OCEAN_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setFeatures({ ...preset.features });
  };

  const handleReset = () => {
    setActivePresetId(INITIAL_PRESET.id);
    setFeatures({ ...INITIAL_PRESET.features });
  };

  const handleRetrain = (sampleCount: number, seed: number) => {
    const ds = generateAcousticDataset(sampleCount, seed);
    const nextModel = trainDistanceModel(ds);
    setModel(nextModel);
  };

  const handleLoadSample = (sample: AcousticFeatures) => {
    setActivePresetId(null);
    setFeatures({
      frequencyKhz: sample.frequencyKhz,
      snrDb: sample.snrDb,
      delaySpreadMs: sample.delaySpreadMs,
      dopplerHz: sample.dopplerHz,
      depthM: sample.depthM,
      temperatureC: sample.temperatureC,
      salinityPsu: sample.salinityPsu,
      seaState: sample.seaState,
    });
    navigateView('workbench', 'classifier');
  };

  const handleSaveRun = async (): Promise<string | null> => {
    if (!user) {
      navigateView('login');
      return null;
    }
    const presetName = OCEAN_PRESETS.find((p) => p.id === activePresetId)?.name;
    const label = presetName || `${result.meta.label} (${features.frequencyKhz} kHz)`;
    await saveRun(label, features, result);
    return 'Saved to your OceanPulse account';
  };

  const handleResendVerification = async () => {
    try {
      await resendVerification();
      setVerifyNotice('Verification email sent. Check your inbox and click Refresh Status once verified.');
    } catch (err) {
      setVerifyNotice(err instanceof Error ? err.message : 'Unable to send verification email right now.');
    }
  };

  const handleRefreshVerified = async () => {
    const verified = await refreshAuthUser();
    setVerifyNotice(
      verified
        ? 'Email verified! Cloud run saving is now unlocked.'
        : 'Email is not verified yet. Please click the link in your verification email first.'
    );
  };

  const showAuthScreen = !canAccessWorkbench || activeView === 'login' || activeView === 'signup';

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Header
        activeView={activeView}
        canAccessWorkbench={canAccessWorkbench}
        onNavigateView={navigateView}
        onOpenAiAnalyst={() => setAnalystOpen(true)}
      />

      {!authReady && !isAutostart ? (
        <main className="flex-1 flex items-center justify-center px-6 py-16">
          <div role="status" className="text-sm text-slate-600 font-medium">
            Loading OceanPulse session...
          </div>
        </main>
      ) : showAuthScreen ? (
        <div className="flex-1">
          <AuthPage
            mode={activeView === 'signup' ? 'signup' : 'login'}
            onSwitchMode={(nextMode) => navigateView(nextMode)}
            onAuthSuccess={() => navigateView('workbench')}
          />
        </div>
      ) : (
        <main className="flex-1">
          {user && !user.emailVerified && (
            <div className="border-b border-amber-200 bg-amber-50">
              <div className="mx-auto max-w-[1360px] px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
                <span>
                  Welcome to OceanPulse! Verify your email address ({user.email}) to unlock cloud saving for your acoustic runs.
                  {verifyNotice ? ` ${verifyNotice}` : ''}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    className="rounded-md border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100 transition-colors"
                  >
                    Resend Email
                  </button>
                  <button
                    type="button"
                    onClick={handleRefreshVerified}
                    className="rounded-md bg-amber-900 px-2.5 py-1 font-semibold text-white hover:bg-amber-950 transition-colors"
                  >
                    Refresh Status
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Orientation Intro Band */}
          <section className="border-b border-slate-200 bg-white">
            <div className="mx-auto max-w-[1360px] px-6 py-8">
              <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-6 items-end">
                <div>
                  <div className="text-xs font-mono text-sky-700 font-semibold">
                    OceanPulse · Acoustic Oceanography &amp; ML Workbench
                  </div>
                  <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                    AI-Based Underwater Communication Distance Classification
                  </h1>
                  <p className="mt-3 max-w-2xl text-sm sm:text-base text-slate-600 leading-relaxed">
                    Since GPS and radio waves cannot travel through seawater, underwater vehicles rely on sound. Adjust the signal and ocean controls below to watch a trained ML model classify link distance from frequency attenuation, SNR, and multipath echo spread.
                  </p>

                  {/* Mobile-accessible account bar (hidden on md+ where top nav displays links) */}
                  <div className="mt-4 flex md:hidden flex-wrap items-center gap-3 text-xs">
                    {user ? (
                      <>
                        <span className="font-medium text-slate-700">
                          Signed in as {profile?.displayName || user.email}
                        </span>
                        <button
                          type="button"
                          onClick={() => logOut()}
                          className="font-semibold text-sky-700 underline underline-offset-2"
                        >
                          Log Out
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => navigateView('login')}
                          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800"
                        >
                          Log In
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateView('signup')}
                          className="rounded-md bg-slate-900 px-3 py-1.5 font-semibold text-white"
                        >
                          Sign Up
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Unboxed 4-Tier Range Legend */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-x-6 gap-y-3 border-t lg:border-t-0 pt-4 lg:pt-0 lg:pl-6 text-xs">
                  {CLASS_ORDER.map((cls) => {
                    const meta = DISTANCE_CLASSES[cls];
                    return (
                      <div key={cls} className="space-y-0.5">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                          <span
                            className="inline-block h-2 w-2 rounded-full"
                            style={{ backgroundColor: meta.accentHex }}
                          />
                          <span>{meta.shortLabel}</span>
                        </div>
                        <div className="font-mono text-slate-500 tabular-nums">
                          {meta.rangeText} · {meta.recommendedModulation}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Interactive Classifier & Channel Simulation */}
          <ClassifierWorkspace
            features={features}
            activePresetId={activePresetId}
            result={result}
            onChangeFeature={handleChangeFeature}
            onSelectPreset={handleSelectPreset}
            onReset={handleReset}
            onExplainSignal={() => setAnalystOpen(true)}
            onSaveRun={handleSaveRun}
          />

          {/* Saved Runs (Account Persistence) */}
          <SavedRunsSection
            onLoadFeatures={handleLoadSample}
            onOpenLogin={() => navigateView('login')}
            onOpenSignup={() => navigateView('signup')}
          />

          {/* Dataset, Confusion Matrix & Batch Tester */}
          <DatasetModelLab
            model={model}
            currentFeatures={features}
            onRetrain={handleRetrain}
            onLoadSample={handleLoadSample}
          />

          {/* Beginner Build Blueprint (No Python code) */}
          <HowToBuildGuide />
        </main>
      )}

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-5 text-xs text-slate-500">
          <span>
            OceanPulse · Interactive Underwater Acoustic Distance Classification Workbench
          </span>
          <div className="flex items-center gap-5">
            {canAccessWorkbench ? (
              <>
                <a
                  href="#classifier"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateView('workbench', 'classifier');
                  }}
                  className="hover:text-slate-900 transition-colors"
                >
                  Classifier
                </a>
                <a
                  href="#dataset-lab"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateView('workbench', 'dataset-lab');
                  }}
                  className="hover:text-slate-900 transition-colors"
                >
                  Dataset &amp; AI
                </a>
                <a
                  href="#how-to-build"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateView('workbench', 'how-to-build');
                  }}
                  className="hover:text-slate-900 transition-colors"
                >
                  How to Build
                </a>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigateView('login')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => navigateView('signup')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Sign Up
                </button>
              </>
            )}
          </div>
        </div>
      </footer>

      <AiAnalystModal
        isOpen={analystOpen}
        onClose={() => setAnalystOpen(false)}
        features={features}
        result={result}
      />
    </div>
  );
}
