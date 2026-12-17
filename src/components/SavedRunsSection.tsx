import React from 'react';
import { Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DISTANCE_CLASSES, type AcousticFeatures } from '../lib/acousticClassifier';

interface SavedRunsSectionProps {
  onLoadFeatures: (features: AcousticFeatures) => void;
  onOpenLogin: () => void;
  onOpenSignup: () => void;
}

export function SavedRunsSection({
  onLoadFeatures,
  onOpenLogin,
  onOpenSignup,
}: SavedRunsSectionProps) {
  const { user, savedRuns, loadingRuns, deleteRun } = useAuth();

  return (
    <section
      id="saved-runs"
      className="mx-auto max-w-[1360px] px-6 py-8 border-t border-slate-200"
    >
      <div className="border border-slate-200 bg-white rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Saved Acoustic Classification Runs
            </h2>
            <p className="text-xs text-slate-500">
              {user
                ? `Signed in as ${user.email} · Your saved telemetry runs are synced to your account.`
                : 'Log in or sign up to save signal configurations and reload them across sessions.'}
            </p>
          </div>

          {!user && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenLogin}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={onOpenSignup}
                className="rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-800 transition-colors whitespace-nowrap"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>

        {user && !user.emailVerified && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            Please verify your email address (check your inbox for the verification link) or sign in with Google to save and view cloud runs.
          </div>
        )}

        {user && user.emailVerified && loadingRuns && (
          <div className="text-xs text-slate-500 py-4">
            Loading your saved acoustic classification runs...
          </div>
        )}

        {user && user.emailVerified && !loadingRuns && savedRuns.length === 0 && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 text-xs text-slate-600">
            No saved runs yet. Use the <span className="font-semibold text-slate-900">Save Run</span> button in the classifier above to store a signal snapshot to your OceanPulse account.
          </div>
        )}

        {user && user.emailVerified && savedRuns.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedRuns.map((run) => {
              const meta = DISTANCE_CLASSES[run.predictedClass];
              return (
                <div
                  key={run.id}
                  className="border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3 bg-slate-50/50"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {run.label}
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteRun(run.id)}
                        aria-label={`Delete ${run.label}`}
                        className="text-slate-400 hover:text-rose-600 p-1 shrink-0 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div
                      className="mt-1 text-xs font-semibold"
                      style={{ color: meta.accentHex }}
                    >
                      {meta.label} · {run.estimatedDistanceKm.toFixed(2)} km
                    </div>
                    <div className="mt-2 font-mono text-[11px] text-slate-600 tabular-nums">
                      {run.frequencyKhz} kHz · {run.snrDb} dB SNR · {run.delaySpreadMs} ms · {run.depthM} m
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onLoadFeatures({
                        frequencyKhz: run.frequencyKhz,
                        snrDb: run.snrDb,
                        delaySpreadMs: run.delaySpreadMs,
                        dopplerHz: run.dopplerHz,
                        depthM: run.depthM,
                        temperatureC: run.temperatureC,
                        salinityPsu: run.salinityPsu,
                        seaState: run.seaState,
                      })
                    }
                    className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-50 transition-colors"
                  >
                    Load into Classifier
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
