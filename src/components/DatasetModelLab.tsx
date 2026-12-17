import React, { useMemo, useState } from 'react';
import { RefreshCw, Play } from 'lucide-react';
import {
  CLASS_ORDER,
  DISTANCE_CLASSES,
  parseAndClassifyCsv,
  type AcousticFeatures,
  type AcousticSample,
  type DistanceClassId,
  type TrainedAcousticModel,
} from '../lib/acousticClassifier';

interface DatasetModelLabProps {
  model: TrainedAcousticModel;
  currentFeatures: AcousticFeatures;
  onRetrain: (sampleCount: number, seed: number) => void;
  onLoadSample: (sample: AcousticFeatures) => void;
}

const DEFAULT_CSV = `frequencyKhz,snrDb,delaySpreadMs,dopplerHz,depthM,temperatureC,salinityPsu,seaState
46.5,27.2,5.8,2.1,32,18.5,34.4,1
17.4,13.6,19.5,5.8,160,13.5,35.0,2
6.2,4.8,44.0,10.2,720,7.5,35.1,3
2.4,-1.9,76.5,14.8,2650,3.2,34.8,4`;

export function DatasetModelLab({
  model,
  currentFeatures,
  onRetrain,
  onLoadSample,
}: DatasetModelLabProps) {
  const [sampleSize, setSampleSize] = useState<number>(model.sampleCount);
  const [seedCounter, setSeedCounter] = useState<number>(42);
  const [classFilter, setClassFilter] = useState<DistanceClassId | 'all'>('all');
  const [yAxisMetric, setYAxisMetric] = useState<'snrDb' | 'delaySpreadMs'>('snrDb');
  const [csvInput, setCsvInput] = useState<string>(DEFAULT_CSV);
  const [csvRan, setCsvRan] = useState<boolean>(false);

  const filteredSamples = useMemo(() => {
    const list =
      classFilter === 'all'
        ? model.dataset
        : model.dataset.filter((s) => s.trueClass === classFilter);
    return list.slice(0, 12);
  }, [model.dataset, classFilter]);

  const batchResult = useMemo(() => {
    if (!csvRan) return null;
    return parseAndClassifyCsv(csvInput, model);
  }, [csvRan, csvInput, model]);

  const handleRetrainClick = (count = sampleSize) => {
    const nextSeed = seedCounter + 17;
    setSeedCounter(nextSeed);
    setSampleSize(count);
    onRetrain(count, nextSeed);
  };

  return (
    <section
      id="dataset-lab"
      className="mx-auto max-w-[1360px] px-6 py-10 border-t border-slate-200"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            AI Dataset &amp; Model Inspector
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            See how the classifier learns from underwater acoustic measurements. Each dot below is a labeled ocean link generated from Thorp absorption and multipath physics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
            {[120, 160, 320].map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => handleRetrainClick(cnt)}
                className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap ${
                  sampleSize === cnt
                    ? 'bg-sky-700 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {cnt} samples
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => handleRetrainClick(sampleSize)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Regenerate &amp; Retrain</span>
          </button>
        </div>
      </div>

      {/* Model Evaluation Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="border border-slate-200 bg-white rounded-xl p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Held-Out Accuracy
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {model.accuracy.toFixed(1)}%
          </div>
          <div className="mt-0.5 text-xs font-mono text-slate-500 tabular-nums">
            {model.trainCount} train / {model.testCount} test split
          </div>
        </div>

        <div className="border border-slate-200 bg-white rounded-xl p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Top Feature Signal
          </div>
          <div className="mt-1 text-sm font-semibold text-slate-900">
            {model.featureWeights[0]?.label}
          </div>
          <div className="mt-0.5 text-xs font-mono text-sky-700 tabular-nums">
            {model.featureWeights[0]?.importancePct}% discriminative weight
          </div>
        </div>

        <div className="border border-slate-200 bg-white rounded-xl p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Algorithm Type
          </div>
          <div className="mt-1 text-sm font-semibold text-slate-900">
            Gaussian Likelihood Classifier
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Z-score standardized 6-feature space
          </div>
        </div>

        <div className="border border-slate-200 bg-white rounded-xl p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Dataset Balance
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {model.sampleCount}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            4 equal distance classes
          </div>
        </div>
      </div>

      {/* Scatter Plot + Confusion Matrix & Feature Importance */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-6 mb-6">
        {/* Interactive Feature Space Scatter Plot */}
        <div className="border border-slate-200 bg-white rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Feature Space Separation
              </h3>
              <p className="text-xs text-slate-500">
                Click any sample dot to load it into the live classifier above
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setYAxisMetric('snrDb')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  yAxisMetric === 'snrDb'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Freq vs SNR
              </button>
              <button
                type="button"
                onClick={() => setYAxisMetric('delaySpreadMs')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  yAxisMetric === 'delaySpreadMs'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Freq vs Delay Spread
              </button>
            </div>
          </div>

          <FeatureScatterSvg
            samples={model.dataset}
            currentFeatures={currentFeatures}
            yMetric={yAxisMetric}
            onSelectSample={onLoadSample}
          />

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
            {CLASS_ORDER.map((cls) => (
              <span key={cls} className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: DISTANCE_CLASSES[cls].accentHex }}
                />
                <span>
                  {DISTANCE_CLASSES[cls].shortLabel} ({DISTANCE_CLASSES[cls].rangeText})
                </span>
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
              <span className="inline-block h-2.5 w-2.5 rotate-45 border-2 border-slate-900 bg-white" />
              <span>Your Live Input</span>
            </span>
          </div>
        </div>

        {/* Confusion Matrix & Feature Importance */}
        <div className="border border-slate-200 bg-white rounded-xl p-5 space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Test Split Confusion Matrix ({model.testCount} samples)
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              Diagonal cells show correct distance-class predictions
            </p>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs font-mono tabular-nums">
                <thead>
                  <tr className="text-slate-500">
                    <th className="py-1.5 pr-2 text-left font-medium">True \ Pred</th>
                    {CLASS_ORDER.map((cls) => (
                      <th key={cls} className="py-1.5 px-2 text-center font-medium">
                        {DISTANCE_CLASSES[cls].shortLabel}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {CLASS_ORDER.map((trueCls, rIdx) => (
                    <tr key={trueCls} className="border-t border-slate-100">
                      <td className="py-2 pr-2 font-medium text-slate-700">
                        {DISTANCE_CLASSES[trueCls].shortLabel}
                      </td>
                      {CLASS_ORDER.map((predCls, cIdx) => {
                        const val = model.confusionMatrix[rIdx]?.[cIdx] ?? 0;
                        const isDiag = rIdx === cIdx;
                        return (
                          <td
                            key={predCls}
                            className={`py-2 px-2 text-center rounded ${
                              isDiag
                                ? 'bg-sky-50 font-bold text-sky-900'
                                : val > 0
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'text-slate-400'
                            }`}
                          >
                            {val}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Feature Importance Ranking
            </h3>
            <div className="space-y-2">
              {model.featureWeights.map((fw) => (
                <div key={fw.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700">{fw.label}</span>
                    <span className="font-mono text-slate-900 font-medium tabular-nums">
                      {fw.importancePct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-sky-600"
                      style={{ width: `${Math.min(100, fw.importancePct * 2.2)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Dataset Table + Batch CSV Tester */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-6">
        {/* Sample Explorer Table */}
        <div className="border border-slate-200 bg-white rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Sample Ocean Telemetry Records
              </h3>
              <p className="text-xs text-slate-500">
                Filter by range band and inspect individual acoustic pings
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setClassFilter('all')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  classFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All
              </button>
              {CLASS_ORDER.map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setClassFilter(cls)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    classFilter === cls
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {DISTANCE_CLASSES[cls].shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-mono">
                  <th className="py-2 pr-3 font-medium">ID</th>
                  <th className="py-2 pr-3 font-medium">True Range</th>
                  <th className="py-2 pr-3 font-medium">Freq</th>
                  <th className="py-2 pr-3 font-medium">SNR</th>
                  <th className="py-2 pr-3 font-medium">Delay</th>
                  <th className="py-2 pr-3 font-medium">Class</th>
                  <th className="py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {filteredSamples.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-2 pr-3 text-slate-500">{s.id}</td>
                    <td className="py-2 pr-3 font-semibold text-slate-900">
                      {s.trueDistanceKm.toFixed(2)} km
                    </td>
                    <td className="py-2 pr-3 text-slate-700">{s.frequencyKhz.toFixed(1)} kHz</td>
                    <td className="py-2 pr-3 text-slate-700">{s.snrDb.toFixed(1)} dB</td>
                    <td className="py-2 pr-3 text-slate-700">{s.delaySpreadMs.toFixed(1)} ms</td>
                    <td
                      className="py-2 pr-3 font-sans font-semibold"
                      style={{ color: DISTANCE_CLASSES[s.trueClass].accentHex }}
                    >
                      {DISTANCE_CLASSES[s.trueClass].shortLabel}
                    </td>
                    <td className="py-2 text-right font-sans">
                      <button
                        type="button"
                        onClick={() => onLoadSample(s)}
                        className="text-xs font-medium text-sky-700 hover:text-sky-900 hover:underline whitespace-nowrap"
                      >
                        Load
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Batch CSV Classifier */}
        <div className="border border-slate-200 bg-white rounded-xl p-5 flex flex-col">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Batch CSV Classifier
            </h3>
            <p className="text-xs text-slate-500">
              Paste telemetry rows (<code className="font-mono text-[11px]">freq, snr, delayMs, dopplerHz</code>) to classify multiple links at once.
            </p>
          </div>

          <label htmlFor="batch-csv-input" className="sr-only">
            Batch CSV telemetry input
          </label>
          <textarea
            id="batch-csv-input"
            rows={5}
            value={csvInput}
            onChange={(e) => setCsvInput(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-sky-600 focus:bg-white focus:outline-none"
          />

          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setCsvInput(DEFAULT_CSV);
                setCsvRan(false);
              }}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline"
            >
              Reset Example CSV
            </button>
            <button
              type="button"
              onClick={() => setCsvRan(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Classify Batch</span>
            </button>
          </div>

          {batchResult && (
            <div className="mt-4 border-t border-slate-200 pt-3 space-y-2" data-testid="batch-csv-results">
              {batchResult.errors.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {batchResult.errors.join(' ')}
                </div>
              )}

              {batchResult.rows.length > 0 && (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {batchResult.rows.map((row) => (
                    <div
                      key={row.rowIndex}
                      className="flex items-center justify-between gap-2 rounded-md border border-slate-200 px-3 py-1.5 text-xs"
                    >
                      <span className="font-mono text-slate-500 tabular-nums">
                        Row {row.rowIndex} · {row.features.frequencyKhz} kHz / {row.features.snrDb} dB
                      </span>
                      <span
                        className="font-semibold tabular-nums"
                        style={{ color: row.result.meta.accentHex }}
                      >
                        {row.result.meta.shortLabel} ({row.result.estimatedDistanceKm} km)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function FeatureScatterSvg({
  samples,
  currentFeatures,
  yMetric,
  onSelectSample,
}: {
  samples: AcousticSample[];
  currentFeatures: AcousticFeatures;
  yMetric: 'snrDb' | 'delaySpreadMs';
  onSelectSample: (s: AcousticSample) => void;
}) {
  const width = 560;
  const height = 270;
  const padL = 46;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xForFreq = (f: number) => {
    const clamped = Math.min(80, Math.max(0.8, f));
    const norm = (Math.log10(clamped) - Math.log10(0.8)) / (Math.log10(80) - Math.log10(0.8));
    return padL + norm * plotW;
  };

  const yForVal = (v: number) => {
    if (yMetric === 'snrDb') {
      const norm = (Math.min(40, Math.max(-10, v)) + 10) / 50;
      return padT + plotH - norm * plotH;
    }
    const norm = Math.min(120, Math.max(0, v)) / 120;
    return padT + plotH - norm * plotH;
  };

  const yTicks = yMetric === 'snrDb' ? [-10, 0, 10, 20, 30, 40] : [0, 30, 60, 90, 120];
  const liveX = xForFreq(currentFeatures.frequencyKhz);
  const liveY = yForVal(currentFeatures[yMetric]);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto select-none"
      role="img"
      aria-label="Scatter plot of underwater acoustic samples by frequency and signal feature"
    >
      {yTicks.map((tick) => {
        const y = yForVal(tick);
        return (
          <g key={tick}>
            <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="#E2E8F0" strokeWidth={1} />
            <text
              x={padL - 6}
              y={y + 3}
              textAnchor="end"
              className="fill-slate-500 font-mono text-[10px]"
            >
              {tick}
            </text>
          </g>
        );
      })}

      {[1, 2, 5, 10, 25, 50, 80].map((tick) => {
        const x = xForFreq(tick);
        return (
          <g key={tick}>
            <line x1={x} y1={padT} x2={x} y2={padT + plotH} stroke="#F1F5F9" strokeWidth={1} />
            <text
              x={x}
              y={padT + plotH + 16}
              textAnchor="middle"
              className="fill-slate-500 font-mono text-[10px]"
            >
              {tick}k
            </text>
          </g>
        );
      })}

      {samples.map((s) => (
        <circle
          key={s.id}
          cx={xForFreq(s.frequencyKhz)}
          cy={yForVal(s[yMetric])}
          r={3.8}
          fill={DISTANCE_CLASSES[s.trueClass].accentHex}
          fillOpacity={0.78}
          stroke="#FFFFFF"
          strokeWidth={0.8}
          className="cursor-pointer transition-opacity hover:opacity-100"
          onClick={() => onSelectSample(s)}
        >
          <title>
            {`${s.id}: ${s.trueDistanceKm} km · ${s.frequencyKhz} kHz · ${s.snrDb} dB SNR`}
          </title>
        </circle>
      ))}

      {/* Current Live Input Diamond Marker */}
      <g transform={`translate(${liveX}, ${liveY})`}>
        <rect
          x={-5.5}
          y={-5.5}
          width={11}
          height={11}
          transform="rotate(45)"
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth={2.2}
        />
      </g>

      <text
        x={padL + plotW / 2}
        y={height - 2}
        textAnchor="middle"
        className="fill-slate-500 font-mono text-[10px]"
      >
        Carrier Frequency (kHz, log scale)
      </text>
      <text
        x={12}
        y={padT + plotH / 2}
        textAnchor="middle"
        transform={`rotate(-90 12 ${padT + plotH / 2})`}
        className="fill-slate-500 font-mono text-[10px]"
      >
        {yMetric === 'snrDb' ? 'SNR (dB)' : 'Delay Spread (ms)'}
      </text>
    </svg>
  );
}
