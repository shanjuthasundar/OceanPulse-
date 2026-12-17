import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({ ok: true, aiConfigured: hasKey });
  });

  app.post('/api/analyze-signal', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets.',
      });
      return;
    }

    const { features, prediction, question } = req.body ?? {};
    if (!features || !prediction) {
      res.status(400).json({ error: 'Missing acoustic features or classification result.' });
      return;
    }

    const promptText = [
      'Analyze this underwater acoustic communication link classification and explain it clearly for someone learning how AI distance classification works.',
      '',
      'Input Signal & Ocean Parameters:',
      `- Carrier Frequency: ${features.frequencyKhz} kHz`,
      `- Received SNR: ${features.snrDb} dB`,
      `- Multipath Delay Spread: ${features.delaySpreadMs} ms`,
      `- Doppler Spread: ${features.dopplerHz} Hz`,
      `- Water Depth: ${features.depthM} m`,
      `- Temperature: ${features.temperatureC} °C, Salinity: ${features.salinityPsu} PSU, Sea State: ${features.seaState}`,
      '',
      'Classifier Output:',
      `- Predicted Distance Class: ${prediction.meta?.label ?? prediction.predictedClass} (${prediction.meta?.rangeText ?? ''})`,
      `- Estimated Link Distance: ${prediction.estimatedDistanceKm} km`,
      `- Model Confidence: ${Math.round((prediction.confidence ?? 0) * 100)}%`,
      `- Thorp Absorption: ${prediction.absorptionDbPerKm} dB/km (${prediction.absorptionLossDb} dB total absorption vs ${prediction.spreadingLossDb} dB spreading loss)`,
      `- Recommended Modulation: ${prediction.meta?.recommendedModulation ?? 'Adaptive'}`,
      `- Dominant Limiting Factor: ${prediction.dominantLimitingFactor ?? ''}`,
      question ? `\nUser Question: ${String(question).slice(0, 500)}` : '',
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: promptText,
        system_instruction:
          'You are an expert ocean acoustics engineer and machine learning educator. Respond in clear, plain English with practical engineering insight. Keep each field concise (2-4 sentences).',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              plainEnglishSummary: {
                type: 'string',
                description: 'Plain-language explanation of why the AI predicted this distance class.',
              },
              physicsInsight: {
                type: 'string',
                description: 'How seawater sound physics (Thorp absorption, spreading, multipath) shaped this signal.',
              },
              aiModelNote: {
                type: 'string',
                description: 'How an ML classifier uses these features to distinguish this distance tier from neighboring classes.',
              },
              practicalRecommendation: {
                type: 'string',
                description: 'Actionable engineering tip for hardware, carrier frequency, or modulation.',
              },
              directAnswer: {
                type: 'string',
                description: 'Direct answer to the user question if provided, or key takeaway for a beginner.',
              },
            },
            required: [
              'plainEnglishSummary',
              'physicsInsight',
              'aiModelNote',
              'practicalRecommendation',
              'directAnswer',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response returned by Gemini Interactions API.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({ analysis: parsed });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected error calling Gemini API';
      const status =
        message.includes('403') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 502;
      res.status(status).json({ error: message });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`OceanPulse server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
