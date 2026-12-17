import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { AcousticFeatures, ClassificationResult } from '../lib/acousticClassifier';

interface OceanChannelCanvasProps {
  features: AcousticFeatures;
  result: ClassificationResult;
}

export function OceanChannelCanvas({ features, result }: OceanChannelCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ features, result });
  stateRef.current = { features, result };

  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const [probe, setProbe] = useState<{ rangeKm: number; depthM: number } | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setPaused(true);
      pausedRef.current = true;
    }

    let rafId = 0;
    let phase = 0;
    let lastTs = performance.now();

    const draw = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - lastTs) / 1000));
      lastTs = now;
      if (!pausedRef.current) {
        phase += dt;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = canvas.getBoundingClientRect();
        const width = Math.max(320, Math.round(rect.width));
        const height = Math.max(240, Math.round(rect.height));

        if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
          canvas.width = width * dpr;
          canvas.height = height * dpr;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          renderOceanScene(ctx, width, height, phase, stateRef.current.features, stateRef.current.result);
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const padL = 54;
    const padR = 28;
    const padT = 38;
    const padB = 34;
    const plotW = Math.max(1, rect.width - padL - padR);
    const plotH = Math.max(1, rect.height - padT - padB);

    const x = e.clientX - rect.left - padL;
    const y = e.clientY - rect.top - padT;
    if (x < 0 || x > plotW || y < 0 || y > plotH) {
      setProbe(null);
      return;
    }

    const rangeKm = Number(((x / plotW) * result.estimatedDistanceKm).toFixed(2));
    const depthM = Math.round((y / plotH) * features.depthM);
    setProbe({ rangeKm, depthM });
  };

  return (
    <div className="border border-slate-200 bg-white rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-2.5 bg-slate-50/70">
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="font-semibold text-slate-900">Acoustic Channel Cross-Section</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            Span: {result.estimatedDistanceKm.toFixed(2)} km
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            c = {result.soundSpeedMs.toFixed(1)} m/s
          </span>
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Resume wave animation' : 'Pause wave animation'}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
        >
          {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          <span>{paused ? 'Resume' : 'Pause'}</span>
        </button>
      </div>

      <div className="relative h-[290px] w-full bg-slate-50">
        <canvas
          ref={canvasRef}
          data-testid="ocean-channel-canvas"
          data-distance-class={result.predictedClass}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setProbe(null)}
          className="block h-full w-full cursor-crosshair"
        />

        {probe && (
          <div className="pointer-events-none absolute top-3 right-3 rounded-md border border-slate-200 bg-white/95 px-2.5 py-1 font-mono text-[11px] text-slate-700 tabular-nums shadow-xs">
            Range {probe.rangeKm.toFixed(2)} km · Depth {probe.depthM} m
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-2 text-[11px] text-slate-500">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 bg-sky-600" />
            Direct Path
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 border-t border-dashed border-amber-600" />
            Multipath Reflections ({features.delaySpreadMs.toFixed(0)} ms spread)
          </span>
        </div>
        <span className="font-mono tabular-nums">
          Sea State {features.seaState} · {features.temperatureC.toFixed(1)} °C
        </span>
      </div>
    </div>
  );
}

function renderOceanScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  phase: number,
  features: AcousticFeatures,
  result: ClassificationResult
) {
  const padL = 54;
  const padR = 28;
  const padT = 38;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  ctx.clearRect(0, 0, w, h);

  // Air strip above sea surface
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, w, padT);

  // Water column gradient (calibrated clinical ocean slate-blue)
  const waterGrad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
  waterGrad.addColorStop(0, '#E0F2FE');
  waterGrad.addColorStop(0.45, '#BAE6FD');
  waterGrad.addColorStop(1, '#7DD3FC');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(padL, padT, plotW, plotH);

  // Seafloor sediment band
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(padL, padT + plotH, plotW, padB);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padL, padT + plotH);
  ctx.lineTo(padL + plotW, padT + plotH);
  ctx.stroke();

  // Subtle depth gridlines & depth ticks
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.fillStyle = '#475569';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  const depthSteps = 4;
  for (let i = 0; i <= depthSteps; i++) {
    const y = padT + (plotH * i) / depthSteps;
    const dVal = Math.round((features.depthM * i) / depthSteps);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();
    ctx.fillText(`${dVal}m`, padL - 6, y);
  }

  // Animated sea surface wave proportional to seaState
  const waveAmp = 1.2 + features.seaState * 1.1;
  ctx.strokeStyle = '#0284C7';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = 0; x <= plotW; x += 6) {
    const y = padT + Math.sin(x * 0.045 + phase * 2.1) * waveAmp;
    if (x === 0) ctx.moveTo(padL + x, y);
    else ctx.lineTo(padL + x, y);
  }
  ctx.stroke();

  // Transmitter (AUV / submerged transducer at 35% depth) and Receiver (Seafloor Hydrophone at 82% depth)
  const txX = padL + 28;
  const txY = padT + plotH * 0.35;
  const rxX = padL + plotW - 28;
  const rxY = padT + plotH * 0.84;

  // Clip acoustic waves & multipath rays inside the water column
  ctx.save();
  ctx.beginPath();
  ctx.rect(padL, padT, plotW, plotH);
  ctx.clip();

  // Concentric acoustic wave rings attenuating across distance
  const ringCount = 6;
  const maxRadius = Math.hypot(rxX - txX, rxY - txY) * 1.05;
  const freqFactor = Math.min(2.4, Math.max(0.7, Math.log10(features.frequencyKhz + 1) * 1.2));
  const attenuationOpacityBase = Math.max(0.18, Math.min(0.65, (features.snrDb + 15) / 55));

  for (let i = 0; i < ringCount; i++) {
    const rawT = phase * 0.28 * freqFactor + i / ringCount;
    const t = ((rawT % 1) + 1) % 1;
    const radius = Math.max(1, t * maxRadius);
    const decay = Math.pow(1 - t, 1.25) * attenuationOpacityBase;
    ctx.strokeStyle = `rgba(2, 132, 199, ${decay.toFixed(3)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(txX, txY, radius, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  }

  // Multipath ray paths (surface bounce + bottom bounce)
  const echoAlpha = Math.min(0.85, Math.max(0.2, features.delaySpreadMs / 90));
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = `rgba(217, 119, 6, ${echoAlpha.toFixed(2)})`;
  ctx.lineWidth = 1.3;

  // Surface-bounce ray
  const surfBounceX = txX + (rxX - txX) * 0.42;
  ctx.beginPath();
  ctx.moveTo(txX, txY);
  ctx.lineTo(surfBounceX, padT + 3);
  ctx.lineTo(rxX, rxY);
  ctx.stroke();

  // Seabed-bounce ray
  const botBounceX = txX + (rxX - txX) * 0.58;
  ctx.beginPath();
  ctx.moveTo(txX, txY);
  ctx.lineTo(botBounceX, padT + plotH - 3);
  ctx.lineTo(rxX, rxY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Direct acoustic ray
  ctx.strokeStyle = result.meta.accentHex;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(txX, txY);
  ctx.quadraticCurveTo(
    (txX + rxX) / 2,
    (txY + rxY) / 2 + 16,
    rxX,
    rxY
  );
  ctx.stroke();

  // Signal packet pulse traveling along direct path
  const packetT = (((phase * 0.45) % 1) + 1) % 1;
  const midX = (txX + rxX) / 2;
  const midY = (txY + rxY) / 2 + 16;
  const px = (1 - packetT) * (1 - packetT) * txX + 2 * (1 - packetT) * packetT * midX + packetT * packetT * rxX;
  const py = (1 - packetT) * (1 - packetT) * txY + 2 * (1 - packetT) * packetT * midY + packetT * packetT * rxY;
  ctx.fillStyle = result.meta.accentHex;
  ctx.beginPath();
  ctx.arc(px, py, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Draw Transmitter AUV capsule
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(txX - 16, txY - 7, 26, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(txX + 7, txY, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Draw Receiver Hydrophone tripod
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rxX, rxY);
  ctx.lineTo(rxX - 8, padT + plotH);
  ctx.moveTo(rxX, rxY);
  ctx.lineTo(rxX + 8, padT + plotH);
  ctx.stroke();
  ctx.fillStyle = '#0284C7';
  ctx.beginPath();
  ctx.arc(rxX, rxY, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Clean labels inside canvas
  ctx.font = '600 11px "DM Sans", sans-serif';
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'left';
  ctx.fillText(`TX (${features.frequencyKhz} kHz)`, txX - 16, txY - 16);

  ctx.textAlign = 'right';
  ctx.fillText(`RX Hydrophone (${features.snrDb} dB SNR)`, rxX + 8, rxY - 14);

  // Distance axis footer ticks
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.fillStyle = '#475569';
  ctx.textAlign = 'left';
  ctx.fillText('0.00 km', padL, padT + plotH + 17);
  ctx.textAlign = 'center';
  ctx.fillText(`${(result.estimatedDistanceKm / 2).toFixed(2)} km`, padL + plotW / 2, padT + plotH + 17);
  ctx.textAlign = 'right';
  ctx.fillText(`${result.estimatedDistanceKm.toFixed(2)} km`, padL + plotW, padT + plotH + 17);
}
