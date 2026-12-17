import React, { useMemo, useState } from 'react';
import { computeThorpAbsorptionDbPerKm } from '../lib/acousticClassifier';

interface ThorpSpectrumChartProps {
  frequencyKhz: number;
  temperatureC: number;
}

export function ThorpSpectrumChart({ frequencyKhz, temperatureC }: ThorpSpectrumChartProps) {
  const [hoverKhz, setHoverKhz] = useState<number | null>(null);

  const width = 560;
  const height = 210;
  const padL = 48;
  const padR = 20;
  const padT = 18;
  const padB = 32;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const freqSamples = useMemo(() => {
    const pts: { f: number; alpha: number }[] = [];
    for (let f = 1; f <= 80; f += 1) {
      pts.push({ f, alpha: computeThorpAbsorptionDbPerKm(f, temperatureC) });
    }
    return pts;
  }, [temperatureC]);

  const maxAlpha = useMemo(
    () => Math.max(25, ...freqSamples.map((p) => p.alpha)),
    [freqSamples]
  );

  const xFor = (f: number) => padL + ((f - 1) / 79) * plotW;
  const yFor = (alpha: number) => padT + plotH - (alpha / maxAlpha) * plotH;

  const pathD = freqSamples
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(p.f).toFixed(1)} ${yFor(p.alpha).toFixed(1)}`)
    .join(' ');

  const activeF = hoverKhz ?? Math.min(80, Math.max(1, frequencyKhz));
  const activeAlpha = computeThorpAbsorptionDbPerKm(activeF, temperatureC);
  const currentF = Math.min(80, Math.max(1, frequencyKhz));
  const currentAlpha = computeThorpAbsorptionDbPerKm(currentF, temperatureC);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width - padL;
    if (relX < 0 || relX > plotW) {
      setHoverKhz(null);
      return;
    }
    const f = Math.round(1 + (relX / plotW) * 79);
    setHoverKhz(Math.min(80, Math.max(1, f)));
  };

  return (
    <div className="border border-slate-200 bg-white rounded-xl p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Thorp Seawater Absorption Curve
          </h3>
          <p className="text-xs text-slate-500">
            Why low frequencies travel far while high frequencies fade within 1 km
          </p>
        </div>
        <div className="font-mono text-xs text-slate-700 tabular-nums">
          {activeF.toFixed(1)} kHz → <span className="font-semibold text-sky-700">{activeAlpha.toFixed(2)} dB/km</span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto cursor-crosshair select-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverKhz(null)}
        role="img"
        aria-label="Thorp acoustic absorption coefficient versus carrier frequency"
      >
        {/* Range Zone Shading */}
        <rect
          x={xFor(1)}
          y={padT}
          width={xFor(5) - xFor(1)}
          height={plotH}
          fill="#FEF2F2"
          opacity={0.7}
        />
        <rect
          x={xFor(5)}
          y={padT}
          width={xFor(15) - xFor(5)}
          height={plotH}
          fill="#FFFBEB"
          opacity={0.65}
        />
        <rect
          x={xFor(15)}
          y={padT}
          width={xFor(30) - xFor(15)}
          height={plotH}
          fill="#F0F9FF"
          opacity={0.75}
        />
        <rect
          x={xFor(30)}
          y={padT}
          width={xFor(80) - xFor(30)}
          height={plotH}
          fill="#ECFDF5"
          opacity={0.55}
        />

        {/* Horizontal gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const y = padT + plotH * (1 - frac);
          const val = Math.round(maxAlpha * frac);
          return (
            <g key={frac}>
              <line
                x1={padL}
                y1={y}
                x2={padL + plotW}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth={1}
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-500 font-mono text-[10px]"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Curve */}
        <path d={pathD} fill="none" stroke="#0284C7" strokeWidth={2.2} />

        {/* Current selected carrier marker */}
        <line
          x1={xFor(currentF)}
          y1={padT}
          x2={xFor(currentF)}
          y2={padT + plotH}
          stroke="#0F172A"
          strokeWidth={1.2}
          strokeDasharray="3 3"
        />
        <circle
          cx={xFor(currentF)}
          cy={yFor(currentAlpha)}
          r={4.5}
          fill="#0284C7"
          stroke="#FFFFFF"
          strokeWidth={1.5}
        />

        {/* Hover probe */}
        {hoverKhz !== null && (
          <circle
            cx={xFor(hoverKhz)}
            cy={yFor(activeAlpha)}
            r={3.5}
            fill="#F59E0B"
            stroke="#FFFFFF"
            strokeWidth={1}
          />
        )}

        {/* X-axis ticks */}
        {[1, 10, 20, 40, 60, 80].map((tick) => (
          <text
            key={tick}
            x={xFor(tick)}
            y={padT + plotH + 16}
            textAnchor="middle"
            className="fill-slate-500 font-mono text-[10px]"
          >
            {tick} kHz
          </text>
        ))}

        {/* Y-axis label */}
        <text
          x={12}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 12 ${padT + plotH / 2})`}
          className="fill-slate-500 font-mono text-[10px]"
        >
          dB / km
        </text>
      </svg>
    </div>
  );
}
