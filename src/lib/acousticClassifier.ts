export type DistanceClassId = 'short' | 'medium' | 'long' | 'ultra_long';

export interface DistanceClassMeta {
  id: DistanceClassId;
  label: string;
  shortLabel: string;
  rangeText: string;
  minKm: number;
  maxKm: number;
  recommendedModulation: string;
  typicalBitrate: string;
  summary: string;
  accentHex: string;
  badgeText: string;
}

export const DISTANCE_CLASSES: Record<DistanceClassId, DistanceClassMeta> = {
  short: {
    id: 'short',
    label: 'Short Range',
    shortLabel: 'Short',
    rangeText: '< 1 km',
    minKm: 0.05,
    maxKm: 1.0,
    recommendedModulation: '16-QAM OFDM',
    typicalBitrate: '15 – 45 kbps',
    summary:
      'High-frequency acoustic waves remain strong over short spans, enabling high-throughput data links for AUV docking and diver telemetry.',
    accentHex: '#059669',
    badgeText: '● SHORT LINK',
  },
  medium: {
    id: 'medium',
    label: 'Medium Range',
    shortLabel: 'Medium',
    rangeText: '1 – 5 km',
    minKm: 1.0,
    maxKm: 5.0,
    recommendedModulation: 'QPSK OFDM',
    typicalBitrate: '2 – 12 kbps',
    summary:
      'Balanced acoustic window where moderate frequencies survive seawater absorption while supporting coastal sensor arrays and AUV control.',
    accentHex: '#0284C7',
    badgeText: '◆ MEDIUM LINK',
  },
  long: {
    id: 'long',
    label: 'Long Range',
    shortLabel: 'Long',
    rangeText: '5 – 15 km',
    minKm: 5.0,
    maxKm: 15.0,
    recommendedModulation: 'BPSK / DSSS',
    typicalBitrate: '300 – 1,800 bps',
    summary:
      'High-frequency components are heavily absorbed; lower frequencies and spread-spectrum coding are needed to overcome multipath echoes.',
    accentHex: '#D97706',
    badgeText: '▲ LONG LINK',
  },
  ultra_long: {
    id: 'ultra_long',
    label: 'Ultra-Long Range',
    shortLabel: 'Ultra-Long',
    rangeText: '> 15 km',
    minKm: 15.0,
    maxKm: 50.0,
    recommendedModulation: 'Chirp Spread Spectrum (CSS)',
    typicalBitrate: '40 – 250 bps',
    summary:
      'Deep-basin acoustic propagation relying on low-kHz carriers and SOFAR-like waveguide paths where only robust chirp pulses survive noise.',
    accentHex: '#DC2626',
    badgeText: '■ ULTRA-LONG LINK',
  },
};

export const CLASS_ORDER: DistanceClassId[] = ['short', 'medium', 'long', 'ultra_long'];

export interface AcousticFeatures {
  frequencyKhz: number;
  snrDb: number;
  delaySpreadMs: number;
  dopplerHz: number;
  depthM: number;
  temperatureC: number;
  salinityPsu: number;
  seaState: number;
}

export interface OceanPreset {
  id: string;
  name: string;
  subtitle: string;
  expectedClass: DistanceClassId;
  features: AcousticFeatures;
}

export const OCEAN_PRESETS: OceanPreset[] = [
  {
    id: 'harbor',
    name: 'Shallow Harbor Docking',
    subtitle: '420 m · High-rate 48 kHz AUV telemetry',
    expectedClass: 'short',
    features: {
      frequencyKhz: 48,
      snrDb: 28.5,
      delaySpreadMs: 5.5,
      dopplerHz: 2.2,
      depthM: 28,
      temperatureC: 19,
      salinityPsu: 34.5,
      seaState: 1,
    },
  },
  {
    id: 'coastal',
    name: 'Coastal Shelf Array',
    subtitle: '3.1 km · 16 kHz moored buoy relay',
    expectedClass: 'medium',
    features: {
      frequencyKhz: 16,
      snrDb: 14.2,
      delaySpreadMs: 18.0,
      dopplerHz: 5.4,
      depthM: 140,
      temperatureC: 14,
      salinityPsu: 35.0,
      seaState: 2,
    },
  },
  {
    id: 'slope',
    name: 'Continental Slope Patrol',
    subtitle: '9.8 km · 6.5 kHz long-endurance glider',
    expectedClass: 'long',
    features: {
      frequencyKhz: 6.5,
      snrDb: 5.4,
      delaySpreadMs: 42.0,
      dopplerHz: 9.8,
      depthM: 650,
      temperatureC: 8,
      salinityPsu: 35.2,
      seaState: 3,
    },
  },
  {
    id: 'abyssal',
    name: 'Deep Basin Trench Link',
    subtitle: '24.5 km · 2.1 kHz deep seafloor observatory',
    expectedClass: 'ultra_long',
    features: {
      frequencyKhz: 2.1,
      snrDb: -2.4,
      delaySpreadMs: 78.0,
      dopplerHz: 14.5,
      depthM: 2800,
      temperatureC: 3.5,
      salinityPsu: 34.8,
      seaState: 4,
    },
  },
];

export interface AcousticSample extends AcousticFeatures {
  id: string;
  trueDistanceKm: number;
  trueClass: DistanceClassId;
  absorptionDbPerKm: number;
  transmissionLossDb: number;
  soundSpeedMs: number;
}

export interface TrainedAcousticModel {
  sampleCount: number;
  trainCount: number;
  testCount: number;
  accuracy: number;
  confusionMatrix: number[][]; // [trueIdx][predIdx]
  perClassF1: Record<DistanceClassId, number>;
  featureWeights: { key: string; label: string; importancePct: number }[];
  means: Record<DistanceClassId, number[]>;
  stds: Record<DistanceClassId, number[]>;
  globalMean: number[];
  globalStd: number[];
  priors: Record<DistanceClassId, number>;
  dataset: AcousticSample[];
}

export interface ClassificationResult {
  predictedClass: DistanceClassId;
  meta: DistanceClassMeta;
  confidence: number; // 0..1
  probabilities: Record<DistanceClassId, number>;
  estimatedDistanceKm: number;
  soundSpeedMs: number;
  absorptionDbPerKm: number;
  spreadingLossDb: number;
  absorptionLossDb: number;
  totalTransmissionLossDb: number;
  ambientNoiseDb: number;
  linkQualityLabel: 'Nominal' | 'Marginal' | 'Challenged';
  dominantLimitingFactor: string;
}

/**
 * Mackenzie nine-term equation for speed of sound in seawater (m/s).
 * Valid for T in [0, 30] °C, S in [30, 40] PSU, D in [0, 8000] m.
 */
export function computeSoundSpeedMs(
  temperatureC: number,
  salinityPsu: number,
  depthM: number
): number {
  const T = clamp(temperatureC, -2, 35);
  const S = clamp(salinityPsu, 0, 45);
  const D = clamp(depthM, 0, 8000);

  return (
    1448.96 +
    4.591 * T -
    5.304e-2 * T * T +
    2.374e-4 * T * T * T +
    1.34 * (S - 35) +
    1.63e-2 * D +
    1.675e-7 * D * D -
    1.025e-2 * T * (S - 35) -
    7.139e-13 * T * D * D * D
  );
}

/**
 * Thorp's empirical underwater acoustic absorption coefficient in dB/km.
 * Includes boric acid relaxation (~1 kHz), magnesium sulfate (~60 kHz), and pure water viscosity.
 */
export function computeThorpAbsorptionDbPerKm(
  frequencyKhz: number,
  temperatureC = 10
): number {
  const f = Math.max(0.1, frequencyKhz);
  const f2 = f * f;

  let alpha: number;
  if (f >= 0.4) {
    alpha =
      (0.11 * f2) / (1 + f2) +
      (44 * f2) / (4100 + f2) +
      2.75e-4 * f2 +
      0.003;
  } else {
    alpha = 0.002 + (0.11 * f2) / (1 + f2) + 0.011 * f2;
  }

  // Slight temperature correction: colder water has slightly higher viscous/MgSO4 absorption
  const tempFactor = 1 + (10 - clamp(temperatureC, 0, 30)) * 0.008;
  return Math.max(0.001, alpha * tempFactor);
}

/**
 * Simplified Wenz ambient ocean noise + modem passband & front-end level (dB re 1 uPa).
 */
export function computeAmbientNoiseDb(frequencyKhz: number, seaState: number): number {
  const f = Math.max(0.2, frequencyKhz);
  const ss = clamp(seaState, 0, 6);
  const windNoise = 44 + 4.8 * ss - 17 * Math.log10(f);
  const shippingNoise = 62 - 20 * Math.log10(Math.max(0.5, f));
  const thermalNoise = -15 + 20 * Math.log10(f);

  // Power sum in dB + receiver passband & coupling loss factor
  const p =
    Math.pow(10, windNoise / 10) +
    Math.pow(10, shippingNoise / 10) +
    Math.pow(10, thermalNoise / 10);
  return 10 * Math.log10(p) + 46;
}

export function getSpreadingExponent(depthM: number): number {
  if (depthM < 80) return 1.35; // Shallow waveguide ducting
  if (depthM > 1000) return 1.8; // Deep spherical-like spreading
  return 1.55; // Practical intermediate spreading
}

export function computeTransmissionLoss(
  distanceKm: number,
  frequencyKhz: number,
  depthM: number,
  temperatureC = 10
): { spreadingLossDb: number; absorptionLossDb: number; totalLossDb: number } {
  const dMeters = Math.max(10, distanceKm * 1000);
  const k = getSpreadingExponent(depthM);
  const spreadingLossDb = 10 * k * Math.log10(dMeters);
  const alpha = computeThorpAbsorptionDbPerKm(frequencyKhz, temperatureC);
  const absorptionLossDb = alpha * distanceKm;
  return {
    spreadingLossDb,
    absorptionLossDb,
    totalLossDb: spreadingLossDb + absorptionLossDb,
  };
}

/**
 * Invert TL(d) = 10*k*log10(1000*d) + alpha*d for d in [0.05, 60] km via bisection.
 */
export function solveDistanceFromTL(
  targetTlDb: number,
  frequencyKhz: number,
  depthM: number,
  temperatureC: number
): number {
  let lo = 0.05;
  let hi = 60.0;
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2;
    const { totalLossDb } = computeTransmissionLoss(mid, frequencyKhz, depthM, temperatureC);
    if (totalLossDb < targetTlDb) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) / 2;
}

// Deterministic seeded PRNG (Mulberry32)
function createRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussianRandom(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function generateAcousticDataset(count = 160, seed = 42): AcousticSample[] {
  const rng = createRng(seed);
  const samples: AcousticSample[] = [];
  const perClass = Math.floor(count / CLASS_ORDER.length);

  const classSpecs: Record<
    DistanceClassId,
    {
      dMin: number;
      dMax: number;
      fMin: number;
      fMax: number;
      depthMin: number;
      depthMax: number;
      slMean: number;
    }
  > = {
    short: { dMin: 0.12, dMax: 0.92, fMin: 28, fMax: 78, depthMin: 15, depthMax: 120, slMean: 150 },
    medium: { dMin: 1.15, dMax: 4.75, fMin: 11, fMax: 29, depthMin: 40, depthMax: 420, slMean: 153 },
    long: { dMin: 5.3, dMax: 14.4, fMin: 3.4, fMax: 11.5, depthMin: 150, depthMax: 1400, slMean: 159 },
    ultra_long: { dMin: 15.6, dMax: 38.0, fMin: 0.9, fMax: 4.1, depthMin: 600, depthMax: 3800, slMean: 170 },
  };

  for (let cIdx = 0; cIdx < CLASS_ORDER.length; cIdx++) {
    const cls = CLASS_ORDER[cIdx];
    const spec = classSpecs[cls];
    const n = cIdx === CLASS_ORDER.length - 1 ? count - perClass * 3 : perClass;

    for (let i = 0; i < n; i++) {
      const trueDistanceKm = spec.dMin + rng() * (spec.dMax - spec.dMin);
      const frequencyKhz = Number((spec.fMin + rng() * (spec.fMax - spec.fMin)).toFixed(2));
      const depthM = Math.round(spec.depthMin + rng() * (spec.depthMax - spec.depthMin));
      const temperatureC = Number(
        clamp(depthM > 1000 ? 3 + rng() * 5 : 8 + rng() * 16, 1, 28).toFixed(1)
      );
      const salinityPsu = Number((33.5 + rng() * 2.5).toFixed(1));
      const seaState = Math.round(clamp(1 + rng() * 4, 0, 6));

      const soundSpeedMs = computeSoundSpeedMs(temperatureC, salinityPsu, depthM);
      const alpha = computeThorpAbsorptionDbPerKm(frequencyKhz, temperatureC);
      const tl = computeTransmissionLoss(trueDistanceKm, frequencyKhz, depthM, temperatureC);
      const noiseDb = computeAmbientNoiseDb(frequencyKhz, seaState);
      const sourceLevelDb = spec.slMean + gaussianRandom(rng) * 2.2;
      const snrDb = Number(
        clamp(sourceLevelDb - tl.totalLossDb - noiseDb + gaussianRandom(rng) * 2.0, -10, 42).toFixed(1)
      );

      // Multipath delay spread grows with distance and shallower reflection geometry
      const baseDelay = 4.2 * Math.pow(trueDistanceKm, 0.96) + (depthM < 100 ? 4.0 : 2.0);
      const delaySpreadMs = Number(
        clamp(baseDelay + gaussianRandom(rng) * Math.max(1.8, baseDelay * 0.16), 1.5, 130).toFixed(1)
      );

      // Doppler spread grows with sea state + platform motion
      const dopplerHz = Number(
        clamp(1.2 + trueDistanceKm * 0.42 + seaState * 1.1 + Math.abs(gaussianRandom(rng)) * 2.0, 0.4, 30).toFixed(1)
      );

      samples.push({
        id: `UW-${String(samples.length + 1).padStart(3, '0')}`,
        frequencyKhz,
        snrDb,
        delaySpreadMs,
        dopplerHz,
        depthM,
        temperatureC,
        salinityPsu,
        seaState,
        trueDistanceKm: Number(trueDistanceKm.toFixed(2)),
        trueClass: cls,
        absorptionDbPerKm: Number(alpha.toFixed(3)),
        transmissionLossDb: Number(tl.totalLossDb.toFixed(1)),
        soundSpeedMs: Number(soundSpeedMs.toFixed(1)),
      });
    }
  }

  return samples;
}

const FEATURE_META = [
  { key: 'logFreq', label: 'Carrier Frequency (log kHz)' },
  { key: 'snrDb', label: 'Received SNR (dB)' },
  { key: 'delaySpreadMs', label: 'Multipath Delay Spread (ms)' },
  { key: 'absorptionDbPerKm', label: 'Thorp Absorption (dB/km)' },
  { key: 'tlProxy', label: 'Inferred Path Loss Proxy (dB)' },
  { key: 'dopplerHz', label: 'Doppler Spread (Hz)' },
] as const;

export function extractModelVector(f: AcousticFeatures): number[] {
  const alpha = computeThorpAbsorptionDbPerKm(f.frequencyKhz, f.temperatureC);
  const noiseDb = computeAmbientNoiseDb(f.frequencyKhz, f.seaState);
  // Nominal compact acoustic modem effective source level
  const tlProxy = 154 - noiseDb - f.snrDb;
  return [
    Math.log(Math.max(0.2, f.frequencyKhz)),
    f.snrDb,
    f.delaySpreadMs,
    Math.log(Math.max(0.005, alpha)),
    tlProxy,
    f.dopplerHz,
  ];
}

export function trainDistanceModel(
  dataset: AcousticSample[]
): TrainedAcousticModel {
  // Deterministic 80/20 stratified split
  const trainSet: AcousticSample[] = [];
  const testSet: AcousticSample[] = [];

  for (const cls of CLASS_ORDER) {
    const classRows = dataset.filter((s) => s.trueClass === cls);
    const splitIdx = Math.max(1, Math.floor(classRows.length * 0.8));
    trainSet.push(...classRows.slice(0, splitIdx));
    testSet.push(...classRows.slice(splitIdx));
  }

  const dim = FEATURE_META.length;
  const trainVectors = trainSet.map((s) => extractModelVector(s));

  // Global mean and std
  const globalMean = new Array(dim).fill(0);
  for (const v of trainVectors) {
    for (let j = 0; j < dim; j++) globalMean[j] += v[j];
  }
  for (let j = 0; j < dim; j++) globalMean[j] /= Math.max(1, trainVectors.length);

  const globalStd = new Array(dim).fill(0);
  for (const v of trainVectors) {
    for (let j = 0; j < dim; j++) {
      const diff = v[j] - globalMean[j];
      globalStd[j] += diff * diff;
    }
  }
  for (let j = 0; j < dim; j++) {
    globalStd[j] = Math.max(1e-4, Math.sqrt(globalStd[j] / Math.max(1, trainVectors.length)));
  }

  const standardize = (vec: number[]) =>
    vec.map((val, j) => (val - globalMean[j]) / globalStd[j]);

  const means = {} as Record<DistanceClassId, number[]>;
  const stds = {} as Record<DistanceClassId, number[]>;
  const priors = {} as Record<DistanceClassId, number>;

  for (const cls of CLASS_ORDER) {
    const rows = trainSet.filter((s) => s.trueClass === cls);
    priors[cls] = rows.length / Math.max(1, trainSet.length);
    const zRows = rows.map((r) => standardize(extractModelVector(r)));
    const m = new Array(dim).fill(0);
    for (const z of zRows) {
      for (let j = 0; j < dim; j++) m[j] += z[j];
    }
    for (let j = 0; j < dim; j++) m[j] /= Math.max(1, zRows.length);

    const s = new Array(dim).fill(0);
    for (const z of zRows) {
      for (let j = 0; j < dim; j++) {
        const d = z[j] - m[j];
        s[j] += d * d;
      }
    }
    for (let j = 0; j < dim; j++) {
      // Regularized std floor for numerical stability and calibrated probability spread
      s[j] = Math.max(0.55, Math.sqrt(s[j] / Math.max(1, zRows.length)));
    }
    means[cls] = m;
    stds[cls] = s;
  }

  // Compute ANOVA-style F-statistic for feature discriminative importance
  const rawF: number[] = [];
  for (let j = 0; j < dim; j++) {
    let between = 0;
    let within = 0;
    for (const cls of CLASS_ORDER) {
      const nCls = Math.max(1, trainSet.filter((s) => s.trueClass === cls).length);
      between += nCls * means[cls][j] * means[cls][j];
      within += (nCls - 1) * stds[cls][j] * stds[cls][j];
    }
    rawF.push(between / Math.max(1e-3, within));
  }
  const fSum = rawF.reduce((a, b) => a + b, 0) || 1;
  const featureWeights = FEATURE_META.map((fm, j) => ({
    key: fm.key,
    label: fm.label,
    importancePct: Number(((rawF[j] / fSum) * 100).toFixed(1)),
  })).sort((a, b) => b.importancePct - a.importancePct);

  const partialModel: TrainedAcousticModel = {
    sampleCount: dataset.length,
    trainCount: trainSet.length,
    testCount: testSet.length,
    accuracy: 0,
    confusionMatrix: CLASS_ORDER.map(() => CLASS_ORDER.map(() => 0)),
    perClassF1: { short: 0, medium: 0, long: 0, ultra_long: 0 },
    featureWeights,
    means,
    stds,
    globalMean,
    globalStd,
    priors,
    dataset,
  };

  // Evaluate on held-out test set
  let correct = 0;
  for (const sample of testSet) {
    const res = classifyWithModel(sample, partialModel);
    const tIdx = CLASS_ORDER.indexOf(sample.trueClass);
    const pIdx = CLASS_ORDER.indexOf(res.predictedClass);
    partialModel.confusionMatrix[tIdx][pIdx] += 1;
    if (tIdx === pIdx) correct += 1;
  }

  partialModel.accuracy =
    testSet.length > 0 ? Number(((correct / testSet.length) * 100).toFixed(1)) : 0;

  for (let i = 0; i < CLASS_ORDER.length; i++) {
    const tp = partialModel.confusionMatrix[i][i];
    const fp = partialModel.confusionMatrix.reduce(
      (sum, row, rIdx) => sum + (rIdx !== i ? row[i] : 0),
      0
    );
    const fn = partialModel.confusionMatrix[i].reduce(
      (sum, val, cIdx) => sum + (cIdx !== i ? val : 0),
      0
    );
    const denom = 2 * tp + fp + fn;
    partialModel.perClassF1[CLASS_ORDER[i]] =
      denom > 0 ? Number((((2 * tp) / denom) * 100).toFixed(1)) : 0;
  }

  return partialModel;
}

export function classifyWithModel(
  features: AcousticFeatures,
  model: TrainedAcousticModel
): ClassificationResult {
  const rawVec = extractModelVector(features);
  const zVec = rawVec.map(
    (val, j) => (val - model.globalMean[j]) / model.globalStd[j]
  );

  // Physics-informed Gaussian log-likelihood per class
  // Use temperature scaling (T = 2.4) so probabilities stay smooth and well-calibrated
  const logScores: Record<DistanceClassId, number> = {
    short: 0,
    medium: 0,
    long: 0,
    ultra_long: 0,
  };

  const featureWeights = [1.1, 1.25, 1.2, 0.9, 1.35, 0.6];
  const temperature = 2.8;

  for (const cls of CLASS_ORDER) {
    let ll = Math.log(Math.max(1e-4, model.priors[cls]));
    for (let j = 0; j < zVec.length; j++) {
      const m = model.means[cls][j];
      const s = model.stds[cls][j];
      const diff = (zVec[j] - m) / s;
      ll -= featureWeights[j] * (0.5 * diff * diff + Math.log(s));
    }
    logScores[cls] = ll / temperature;
  }

  const maxLog = Math.max(...CLASS_ORDER.map((c) => logScores[c]));
  const exps: Record<DistanceClassId, number> = {
    short: 0,
    medium: 0,
    long: 0,
    ultra_long: 0,
  };
  let expSum = 0;
  for (const cls of CLASS_ORDER) {
    const e = Math.exp(logScores[cls] - maxLog);
    exps[cls] = e;
    expSum += e;
  }

  const probabilities = {} as Record<DistanceClassId, number>;
  let predictedClass: DistanceClassId = 'medium';
  let bestProb = -1;
  for (const cls of CLASS_ORDER) {
    const p = exps[cls] / (expSum || 1);
    probabilities[cls] = p;
    if (p > bestProb) {
      bestProb = p;
      predictedClass = cls;
    }
  }

  const soundSpeedMs = computeSoundSpeedMs(
    features.temperatureC,
    features.salinityPsu,
    features.depthM
  );
  const absorptionDbPerKm = computeThorpAbsorptionDbPerKm(
    features.frequencyKhz,
    features.temperatureC
  );
  const ambientNoiseDb = computeAmbientNoiseDb(
    features.frequencyKhz,
    features.seaState
  );

  // Physics-based distance estimate from inferred transmission loss
  const inferredTlDb = clamp(154 - ambientNoiseDb - features.snrDb, 35, 165);
  const physicsDistanceKm = solveDistanceFromTL(
    inferredTlDb,
    features.frequencyKhz,
    features.depthM,
    features.temperatureC
  );

  // Blend physics inversion with multipath delay-spread range indicator
  const delayDistanceKm = clamp(features.delaySpreadMs / 4.4, 0.08, 45);
  const classMidpoints: Record<DistanceClassId, number> = {
    short: 0.45,
    medium: 2.7,
    long: 9.2,
    ultra_long: 23.5,
  };
  const classWeightedKm = CLASS_ORDER.reduce(
    (sum, c) => sum + probabilities[c] * classMidpoints[c],
    0
  );

  const estimatedDistanceKm = Number(
    clamp(
      0.45 * physicsDistanceKm + 0.3 * delayDistanceKm + 0.25 * classWeightedKm,
      0.06,
      48.0
    ).toFixed(2)
  );

  const tlBreakdown = computeTransmissionLoss(
    estimatedDistanceKm,
    features.frequencyKhz,
    features.depthM,
    features.temperatureC
  );

  let linkQualityLabel: 'Nominal' | 'Marginal' | 'Challenged' = 'Nominal';
  if (features.snrDb < 2 || features.delaySpreadMs > 60) {
    linkQualityLabel = 'Challenged';
  } else if (features.snrDb < 12 || features.delaySpreadMs > 28) {
    linkQualityLabel = 'Marginal';
  }

  let dominantLimitingFactor = 'Balanced acoustic channel';
  if (tlBreakdown.absorptionLossDb > tlBreakdown.spreadingLossDb * 0.65) {
    dominantLimitingFactor = `High-frequency Thorp absorption (${absorptionDbPerKm.toFixed(2)} dB/km at ${features.frequencyKhz} kHz)`;
  } else if (features.delaySpreadMs > 35) {
    dominantLimitingFactor = `Severe multipath echo spread (${features.delaySpreadMs.toFixed(1)} ms)`;
  } else if (features.seaState >= 4) {
    dominantLimitingFactor = `Elevated sea-state wind & wave noise (Sea State ${features.seaState})`;
  } else if (features.dopplerHz > 12) {
    dominantLimitingFactor = `Doppler frequency shift from motion (${features.dopplerHz.toFixed(1)} Hz)`;
  } else {
    dominantLimitingFactor = `Geometric spreading loss (${tlBreakdown.spreadingLossDb.toFixed(1)} dB)`;
  }

  return {
    predictedClass,
    meta: DISTANCE_CLASSES[predictedClass],
    confidence: bestProb,
    probabilities,
    estimatedDistanceKm,
    soundSpeedMs: Number(soundSpeedMs.toFixed(1)),
    absorptionDbPerKm: Number(absorptionDbPerKm.toFixed(3)),
    spreadingLossDb: Number(tlBreakdown.spreadingLossDb.toFixed(1)),
    absorptionLossDb: Number(tlBreakdown.absorptionLossDb.toFixed(1)),
    totalTransmissionLossDb: Number(tlBreakdown.totalLossDb.toFixed(1)),
    ambientNoiseDb: Number(ambientNoiseDb.toFixed(1)),
    linkQualityLabel,
    dominantLimitingFactor,
  };
}

export interface BatchCsvRowResult {
  rowIndex: number;
  features: AcousticFeatures;
  result: ClassificationResult;
}

export function parseAndClassifyCsv(
  csvText: string,
  model: TrainedAcousticModel
): { rows: BatchCsvRowResult[]; errors: string[] } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { rows: [], errors: ['Paste at least one CSV row of numeric signal features.'] };
  }

  const rows: BatchCsvRowResult[] = [];
  const errors: string[] = [];

  lines.forEach((line, idx) => {
    const parts = line.split(',').map((p) => p.trim());
    // Skip optional header row
    if (idx === 0 && Number.isNaN(Number(parts[0]))) {
      return;
    }
    if (parts.length < 4) {
      errors.push(`Line ${idx + 1}: Expected at least 4 comma-separated numbers (freq, snr, delayMs, dopplerHz).`);
      return;
    }

    const nums = parts.map(Number);
    if (nums.slice(0, 4).some((n) => Number.isNaN(n))) {
      errors.push(`Line ${idx + 1}: Contains non-numeric values.`);
      return;
    }

    const features: AcousticFeatures = {
      frequencyKhz: clamp(nums[0], 0.5, 100),
      snrDb: clamp(nums[1], -15, 45),
      delaySpreadMs: clamp(nums[2], 1, 150),
      dopplerHz: clamp(nums[3], 0, 40),
      depthM: parts[4] !== undefined && !Number.isNaN(nums[4]) ? clamp(nums[4], 5, 6000) : 250,
      temperatureC: parts[5] !== undefined && !Number.isNaN(nums[5]) ? clamp(nums[5], 0, 32) : 12,
      salinityPsu: parts[6] !== undefined && !Number.isNaN(nums[6]) ? clamp(nums[6], 25, 42) : 35,
      seaState: parts[7] !== undefined && !Number.isNaN(nums[7]) ? clamp(nums[7], 0, 6) : 2,
    };

    rows.push({
      rowIndex: idx + 1,
      features,
      result: classifyWithModel(features, model),
    });
  });

  return { rows, errors };
}

// Default model singleton for immediate startup
export const DEFAULT_DATASET = generateAcousticDataset(160, 42);
export const DEFAULT_MODEL = trainDistanceModel(DEFAULT_DATASET);
