import React, { useEffect, useState } from 'react';
import { Send, X } from 'lucide-react';
import type { AcousticFeatures, ClassificationResult } from '../lib/acousticClassifier';

interface AiAnalysisPayload {
  plainEnglishSummary: string;
  physicsInsight: string;
  aiModelNote: string;
  practicalRecommendation: string;
  directAnswer: string;
}

interface AiAnalystModalProps {
  isOpen: boolean;
  onClose: () => void;
  features: AcousticFeatures;
  result: ClassificationResult;
}

const SUGGESTED_QUESTIONS = [
  'Why did the AI classify this signal at this distance?',
  'How would I build and train this project in Python from scratch?',
  'What happens if I double the carrier frequency at this distance?',
];

export function AiAnalystModal({
  isOpen,
  onClose,
  features,
  result,
}: AiAnalystModalProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AiAnalysisPayload | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const runAnalysis = async (customQuestion?: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/analyze-signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          features,
          prediction: result,
          question: customQuestion ?? question,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to analyze acoustic signal.');
      }
      setAnalysis(data.analysis);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI analyst.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && !analysis && !loading && !error) {
      runAnalysis('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-analyst-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="ai-analyst-title" className="text-base font-bold text-slate-900">
              AI Acoustic Signal Analyst
            </h2>
            <p className="text-xs font-mono text-slate-500 tabular-nums">
              Analyzing {features.frequencyKhz} kHz · {features.snrDb} dB SNR → {result.meta.label} ({result.estimatedDistanceKm} km)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI analyst"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Quick Questions */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700">
              Ask about this signal or how the system works
            </div>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setQuestion(q);
                    runAnalysis(q);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 hover:bg-sky-50 hover:border-sky-200 hover:text-sky-900 transition-colors text-left"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAnalysis(question);
            }}
            className="flex gap-2"
          >
            <label htmlFor="ai-question-input" className="sr-only">
              Ask a question about underwater acoustic distance classification
            </label>
            <input
              id="ai-question-input"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask anything (e.g., How do I collect real hydrophone data?)..."
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{loading ? 'Analyzing...' : 'Analyze'}</span>
            </button>
          </form>

          {loading && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
              Evaluating Thorp absorption, link budget, and model decision boundaries...
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900 leading-relaxed"
            >
              <div className="font-semibold">AI Analyst Unavailable</div>
              <div className="mt-1">{error}</div>
            </div>
          )}

          {!loading && analysis && (
            <div className="space-y-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs font-mono uppercase tracking-wider text-sky-700 font-semibold">
                  Plain-English Summary
                </div>
                <p className="mt-1.5 text-sm text-slate-800 leading-relaxed">
                  {analysis.plainEnglishSummary}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="text-xs font-mono uppercase tracking-wider text-slate-500">
                    Ocean Physics Insight
                  </div>
                  <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">
                    {analysis.physicsInsight}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="text-xs font-mono uppercase tracking-wider text-slate-500">
                    How the AI Decides
                  </div>
                  <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">
                    {analysis.aiModelNote}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="text-xs font-mono uppercase tracking-wider text-slate-500">
                  Engineering Tip &amp; Key Takeaway
                </div>
                <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">
                  {analysis.practicalRecommendation}
                </p>
                {analysis.directAnswer && (
                  <p className="mt-2 pt-2 border-t border-slate-100 text-xs font-medium text-slate-900 leading-relaxed">
                    {analysis.directAnswer}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
