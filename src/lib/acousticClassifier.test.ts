import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OCEAN_PRESETS,
  CLASS_ORDER,
  computeSoundSpeedMs,
  computeThorpAbsorptionDbPerKm,
  generateAcousticDataset,
  trainDistanceModel,
  classifyWithModel,
  parseAndClassifyCsv,
} from './acousticClassifier';

test('Mackenzie sound speed equation returns physically accurate seawater velocity', () => {
  const shallowWarm = computeSoundSpeedMs(20, 35, 10);
  const deepCold = computeSoundSpeedMs(2, 34.8, 3000);
  assert.ok(shallowWarm > 1515 && shallowWarm < 1530, `Expected ~1521 m/s, got ${shallowWarm}`);
  assert.ok(deepCold > 1500 && deepCold < 1520, `Expected ~1507 m/s, got ${deepCold}`);
});

test('Thorp absorption increases monotonically with carrier frequency', () => {
  const alpha2 = computeThorpAbsorptionDbPerKm(2, 10);
  const alpha20 = computeThorpAbsorptionDbPerKm(20, 10);
  const alpha60 = computeThorpAbsorptionDbPerKm(60, 10);
  assert.ok(alpha2 < alpha20 && alpha20 < alpha60);
  assert.ok(alpha60 > 10, `60 kHz should exceed 10 dB/km absorption, got ${alpha60}`);
});

test('Synthetic dataset generation is deterministic and balanced across 4 classes', () => {
  const d1 = generateAcousticDataset(160, 42);
  const d2 = generateAcousticDataset(160, 42);
  assert.equal(d1.length, 160);
  assert.deepEqual(d1[0], d2[0]);

  for (const cls of CLASS_ORDER) {
    const count = d1.filter((s) => s.trueClass === cls).length;
    assert.equal(count, 40);
  }
});

test('Trained ML classifier achieves high accuracy on held-out test split and classifies all 4 presets accurately', () => {
  const dataset = generateAcousticDataset(240, 42);
  const model = trainDistanceModel(dataset);

  assert.ok(model.accuracy >= 85, `Expected >= 85% validation accuracy, got ${model.accuracy}%`);
  assert.equal(model.confusionMatrix.length, 4);

  for (const preset of OCEAN_PRESETS) {
    const res = classifyWithModel(preset.features, model);
    assert.equal(
      res.predictedClass,
      preset.expectedClass,
      `Preset ${preset.id} classified as ${res.predictedClass}, expected ${preset.expectedClass}`
    );
    const probSum = CLASS_ORDER.reduce((s, c) => s + res.probabilities[c], 0);
    assert.ok(Math.abs(probSum - 1) < 1e-4, `Probabilities must sum to 1, got ${probSum}`);
  }
});

test('Batch CSV parser classifies valid rows and flags malformed lines', () => {
  const dataset = generateAcousticDataset(160, 42);
  const model = trainDistanceModel(dataset);
  const csv = [
    'frequencyKhz,snrDb,delaySpreadMs,dopplerHz',
    '48,29,5,2',
    '2.2,-3,80,14',
    'invalid,row',
  ].join('\n');

  const { rows, errors } = parseAndClassifyCsv(csv, model);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].result.predictedClass, 'short');
  assert.equal(rows[1].result.predictedClass, 'ultra_long');
  assert.equal(errors.length, 1);
});
