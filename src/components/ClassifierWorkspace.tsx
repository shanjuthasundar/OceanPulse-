import React, { useState } from 'react';
import { Bookmark, RotateCcw } from 'lucide-react';
import {
  CLASS_ORDER,
  DISTANCE_CLASSES,
  OCEAN_PRESETS,
  type AcousticFeatures,
  type ClassificationResult,
} from '../lib/acousticClassifier';
import { OceanChannelCanvas } from './OceanChannelCanvas';
import { ThorpSpectrumChart } from './ThorpSpectrumChart';

interface ClassifierWorkspaceProps {
  features: AcousticFeatures;
  activePresetId: string | null;
  result: ClassificationResult;
  onChangeFeature: <K extends keyof AcousticFeatures>(key: K, value: AcousticFeatures[K]) => void;
  onSelectPreset: (presetId: string) => void;
  onReset: () => void;
  onExplainSignal: () => void;
  onSaveRun: () => Promise<string | null>;
}

interface SliderConfig {
  key: keyof AcousticFeatures;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  hint: string;
}

const SIGNAL_SLIDERS: SliderConfig[] = [
  {
    key: 'frequencyKhz',
    label: 'Carrier Frequency',
    unit: 'kHz',
    min: 0.8,
    max: 80,
    step: 0.2,
    hint: 'High frequency carries faster data but fades quickly in seawater.',
  },
  {
    key: 'snrDb',
    label: 'Received SNR',
    unit: 'dB',
    min: -10,
    max: 40,
    step: 0.5,
    hint: 'Signal strength relative to ocean ambient noise at the hydrophone.',
  },
  {
    key: 'delaySpreadMs',
    label: 'Multipath Delay Spread',
    unit: 'ms',
    min: 1.5,
    max: 120,
    step: 0.5,
    hint: 'Time gap between direct wave and surface/seabed echoes.',
  },
  {
    key: 'dopplerHz',
    label: 'Doppler Spread',
    unit: 'Hz',
    min: 0.5,
    max: 30,
    step: 0.5,
    hint: 'Frequency shift caused by AUV motion and moving ocean waves.',
  },
];

const OCEAN_SLIDERS: SliderConfig[] = [
  {
    key: 'depthM',
    label: 'Water Depth',
    unit: 'm',
    min: 15,
    max: 4000,
    step: 10,
    hint: 'Shallow water traps echoes; deep water spreads energy spherically.',
  },
  {
    key: 'temperatureC',
    label: 'Water Temperature',
    unit: '°C',
    min: 1,
    max: 28,
    step: 0.5,
    hint: 'Warmer water increases sound velocity (~4.5 m/s per °C).',
  },
  {
    key: 'salinityPsu',
    label: 'Salinity',
    unit: 'PSU',
    min: 30,
    max: 40,
    step: 0.1,
    hint: 'Dissolved magnesium sulfate drives mid-frequency sound absorption.',
  },
  {
    key: 'seaState',
    label: 'Sea State (Wind/Waves)',
    unit: 'level',
    min: 0,
    max: 6,
    step: 1,
    hint: 'Rough seas raise ambient background noise across acoustic bands.',
  },
];

export function ClassifierWorkspace({
  features,
  activePresetId,
  result,
  onChangeFeature,
  onSelectPreset,
  onReset,
  onExplainSignal,
  onSaveRun,
}: ClassifierWorkspaceProps) {
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const handleSaveClick = async () => {
    setSaving(true);
    setSaveMessage(null);
    try {
      const msg = await onSaveRun();
      if (msg) {
        setSaveMessage(msg);
        setTimeout(() => setSaveMessage(null), 3000);
      }
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Could not save run.');
    } finally {
      setSaving(false);
    }
  };
  const qualityTone =
    result.linkQualityLabel === 'Nominal'
      ? 'text-emerald-700'
      : result.linkQualityLabel === 'Marginal'
        ? 'text-amber-700'
        : 'text-rose-700';

  const qualityGlyph =
    result.linkQualityLabel === 'Nominal'
      ? '●'
      : result.linkQualityLabel === 'Marginal'
        ? '▲'
        : '✖';

  return (
    <section id="classifier" className="mx-auto max-w-[1360px] px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">
        {/* Left Control & Parameter Column */}
        <aside className="border border-slate-200 bg-white rounded-xl p-5 space-y-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Signal &amp; Ocean Controls
              </h2>
              <p className="text-xs text-slate-500">
                Pick a real-world scenario or tune acoustic parameters
              </p>
            </div>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Ocean Scenario Presets */}
          <div>
            <div className="text-xs font-semibold text-slate-700 mb-2">
              Scenario Presets
            </div>
            <div className="grid grid-cols-1 gap-2">
              {OCEAN_PRESETS.map((preset) => {
                const isActive = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset.id)}
                    aria-pressed={isActive}
                    className={`w-full text-left rounded-lg border px-3 py-2.5 transition-colors ${
                      isActive
                        ? 'border-sky-600 bg-sky-50/70 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{preset.name}</span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                        {DISTANCE_CLASSES[preset.expectedClass].rangeText}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                      {preset.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Acoustic Signal Features */}
          <div className="border-t border-slate-200 pt-4 space-y-4">
            <h3 className="text-xs font-semibold text-slate-700">
              Received Acoustic Signal Features
            </h3>
            {SIGNAL_SLIDERS.map((cfg) => (
              <ParameterSlider
                key={cfg.key}
                config={cfg}
                value={features[cfg.key]}
                onChange={(val) => onChangeFeature(cfg.key, val)}
              />
            ))}
          </div>

          {/* Ocean Environment Parameters */}
          <div className="border-t border-slate-200 pt-4 space-y-4">
            <h3 className="text-xs font-semibold text-slate-700">
              Ocean Channel Environment
            </h3>
            {OCEAN_SLIDERS.map((cfg) => (
              <ParameterSlider
                key={cfg.key}
                config={cfg}
                value={features[cfg.key]}
                onChange={(val) => onChangeFeature(cfg.key, val)}
              />
            ))}
          </div>
        </aside>

        {/* Main Stage */}
        <div className="space-y-6 min-w-0">
          {/* Primary Prediction Readout */}
          <div
            className="border border-slate-200 bg-white rounded-xl p-6"
            data-testid="prediction-readout"
          >
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6 border-b border-slate-200 pb-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500">
                  <span>AI CLASSIFICATION RESULT</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-semibold ${qualityTone}`}>
                    {qualityGlyph} Link {result.linkQualityLabel}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-baseline gap-3">
                  <h2
                    className="text-3xl font-bold tracking-tight text-slate-900"
                    style={{ color: result.meta.accentHex }}
                  >
                    {result.meta.label}
                  </h2>
                  <span className="font-mono text-base font-semibold text-slate-600 tabular-nums">
                    ({result.meta.rangeText})
                  </span>
                </div>

                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {result.meta.summary}
                </p>
              </div>

              <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
                <div className="text-left sm:text-right">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    Estimated Distance
                  </div>
                  <div className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
                    {result.estimatedDistanceKm < 1
                      ? `${Math.round(result.estimatedDistanceKm * 1000)} m`
                      : `${result.estimatedDistanceKm.toFixed(2)} km`}
                  </div>
                  <div className="font-mono text-xs text-slate-500 tabular-nums">
                    Model confidence: {(result.confidence * 100).toFixed(1)}%
                  </div>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveClick}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>{saving ? 'Saving...' : 'Save Run'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExplainSignal}
                    className="px-3.5 py-2 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors whitespace-nowrap"
                  >
                    Explain This Classification with AI
                  </button>
                </div>
                {saveMessage && (
                  <div className="text-[11px] font-medium text-sky-800">
                    {saveMessage}
                  </div>
                )}
              </div>
            </div>

            {/* 4-Class Probability Distribution */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {CLASS_ORDER.map((clsId) => {
                const meta = DISTANCE_CLASSES[clsId];
                const prob = result.probabilities[clsId] * 100;
                const isWinner = result.predictedClass === clsId;
                return (
                  <div
                    key={clsId}
                    className={`rounded-lg border p-3 ${
                      isWinner
                        ? 'border-slate-300 bg-slate-50'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          isWinner ? 'text-slate-900' : 'text-slate-600'
                        }`}
                      >
                        {meta.shortLabel}
                      </span>
                      <span className="font-mono text-slate-700 tabular-nums font-medium">
                        {prob.toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-slate-500 tabular-nums">
                      {meta.rangeText}
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{
                          width: `${Math.max(2, prob)}%`,
                          backgroundColor: meta.accentHex,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Key Telemetry Metrics Strip */}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-slate-200 pt-4">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                  Recommended Modem Mode
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {result.meta.recommendedModulation}
                </div>
                <div className="text-xs font-mono text-slate-500 tabular-nums">
                  {result.meta.typicalBitrate}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                  Total Path Loss
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {result.totalTransmissionLossDb.toFixed(1)}{' '}
                  <span className="text-xs font-normal text-slate-500">dB</span>
                </div>
                <div className="text-xs font-mono text-slate-500 tabular-nums">
                  {result.spreadingLossDb.toFixed(1)} spread + {result.absorptionLossDb.toFixed(1)} absorb
                </div>
              </div>

              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                  Thorp Absorption
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {result.absorptionDbPerKm.toFixed(2)}{' '}
                  <span className="text-xs font-normal text-slate-500">dB/km</span>
                </div>
                <div className="text-xs font-mono text-slate-500 tabular-nums">
                  Noise floor: {result.ambientNoiseDb.toFixed(1)} dB
                </div>
              </div>

              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                  Primary Limiting Factor
                </div>
                <div className="mt-1 text-xs font-medium text-slate-800 leading-snug">
                  {result.dominantLimitingFactor}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Underwater Channel Visualization */}
          <OceanChannelCanvas features={features} result={result} />

          {/* Thorp Absorption Spectrum */}
          <ThorpSpectrumChart
            frequencyKhz={features.frequencyKhz}
            temperatureC={features.temperatureC}
          />
        </div>
      </div>
    </section>
  );
}

function ParameterSlider({
  config,
  value,
  onChange,
}: {
  config: SliderConfig;
  value: number;
  onChange: (val: number) => void;
}) {
  const inputId = `slider-${config.key}`;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-xs font-medium text-slate-800">
          {config.label}
        </label>
        <span className="font-mono text-xs font-semibold text-sky-700 tabular-nums">
          {Number.isInteger(config.step) ? value.toFixed(0) : value.toFixed(1)}{' '}
          <span className="text-slate-500 font-normal">{config.unit}</span>
        </span>
      </div>
      <input
        id={inputId}
        type="range"
        min={config.min}
        max={config.max}
        step={config.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="lab-slider w-full"
      />
      <p className="text-[11px] text-slate-500 leading-snug">{config.hint}</p>
    </div>
  );
}
