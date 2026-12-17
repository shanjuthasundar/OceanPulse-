import React, { useState } from 'react';
import { Waves } from 'lucide-react';

const PIPELINE_STEPS = [
  {
    num: '01',
    title: 'Capture Underwater Acoustic Pings',
    summary:
      'Radio waves (Wi-Fi, 5G, GPS) vanish within meters in salty water. Underwater modems use piezo-ceramic hydrophones to send and receive sound pulses between 1 kHz and 80 kHz.',
    detail: 'Measured output: raw acoustic waveform + arrival timestamps.',
  },
  {
    num: '02',
    title: 'Extract Physical Channel Features',
    summary:
      'From each received chirp or OFDM packet, DSP extracts Carrier Frequency, Signal-to-Noise Ratio (SNR), Multipath Delay Spread (echo lag), and Doppler shift.',
    detail: 'Why it works: seawater absorbs high frequencies rapidly (Thorp law) while long paths stretch echo arrival times.',
  },
  {
    num: '03',
    title: 'Train the Distance Classifier',
    summary:
      'Feed labeled measurements (or physics-simulated channel data) into a classifier such as Random Forest, XGBoost, or Gaussian Likelihood to predict Short, Medium, Long, or Ultra-Long range.',
    detail: 'Target classes: < 1 km, 1–5 km, 5–15 km, and > 15 km.',
  },
  {
    num: '04',
    title: 'Adapt Modulation in Real Time',
    summary:
      'Once the AI classifies the link distance, the underwater modem automatically picks the fastest reliable scheme—high-speed 16-QAM close up, or noise-proof Chirp Spread Spectrum across deep trenches.',
    detail: 'Result: fewer dropped packets and longer AUV battery life.',
  },
];

export function HowToBuildGuide() {
  const [channelImgError, setChannelImgError] = useState(false);
  const [hydroImgError, setHydroImgError] = useState(false);

  return (
    <section
      id="how-to-build"
      className="mx-auto max-w-[1360px] px-6 py-12 border-t border-slate-200 space-y-10"
    >
      {/* Plain-English Orientation & Visual Context */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-8 items-stretch">
        <div className="flex flex-col justify-between space-y-5">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-sky-700 font-semibold">
              Beginner Architecture Guide
            </div>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              How AI Underwater Distance Classification Works
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              If you are starting from scratch, think of underwater distance classification like estimating how far away thunder is—except an AI model inspects the sound’s pitch, loudness, and echo smear instead of counting seconds.
            </p>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Because seawater acts like an acoustic filter, higher frequencies (30–80 kHz) are absorbed within a few hundred meters, while low frequencies (1–5 kHz) echo across tens of kilometers. By combining physics-based channel features with supervised machine learning, an underwater receiver immediately classifies link range without needing GPS underwater.
            </p>
          </div>

          {/* Hardware Spotlight Card */}
          <div className="border border-slate-200 bg-white rounded-xl p-4 grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-4 items-center">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center">
              {!hydroImgError ? (
                <img
                  src="/src/assets/images/hydrophone_transducer_node_1797516172358.jpg"
                  alt="Marine acoustic hydrophone transducer sensor and titanium pressure housing"
                  referrerPolicy="no-referrer"
                  onError={() => setHydroImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-1 text-slate-500 p-3 text-center">
                  <Waves className="h-6 w-6 text-sky-700" />
                  <span className="text-[11px] font-medium">Hydrophone Sensor</span>
                </div>
              )}
            </div>
            <div>
              <div className="text-xs font-mono text-slate-500">
                Hardware Layer · Acoustic Transducer
              </div>
              <h3 className="mt-1 text-sm font-semibold text-slate-900">
                What Hardware Collects the Data?
              </h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                A piezo-ceramic hydrophone converts underwater pressure waves into voltage samples, which a microcontroller or Raspberry Pi digitizes to compute SNR, multipath spread, and carrier attenuation.
              </p>
            </div>
          </div>
        </div>

        {/* Visual Ocean Link Architecture Diagram */}
        <div className="border border-slate-200 bg-white rounded-xl overflow-hidden flex flex-col">
          <div className="relative flex-1 min-h-[260px] bg-slate-900">
            {!channelImgError ? (
              <img
                src="/src/assets/images/underwater_acoustic_channel_diagram_1797516172238.jpg"
                alt="Isometric scientific diagram of surface relay buoy, AUV, acoustic waves, and seafloor hydrophone"
                referrerPolicy="no-referrer"
                onError={() => setChannelImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-sky-950 p-6 text-center text-white">
                <Waves className="h-10 w-10 text-sky-400 mb-2" />
                <div className="text-sm font-semibold">Underwater Acoustic Relay Topology</div>
                <div className="text-xs text-slate-300 mt-1">
                  Surface Buoy → Autonomous Underwater Vehicle → Seafloor Hydrophone
                </div>
              </div>
            )}
          </div>
          <div className="border-t border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
            <span className="font-semibold text-slate-900">Typical Deployment:</span>{' '}
            Surface buoy (A) relays satellite GPS/commands to an AUV (B), which transmits acoustic telemetry across the water column to a seafloor hydrophone node (C).
          </div>
        </div>
      </div>

      {/* 4-Step Pipeline */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {PIPELINE_STEPS.map((step) => (
          <div key={step.num} className="border border-slate-200 bg-white rounded-xl p-5 space-y-2.5">
            <div className="font-mono text-xs font-semibold text-sky-700">
              Step {step.num}
            </div>
            <h3 className="text-base font-semibold text-slate-900 leading-snug">
              {step.title}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {step.summary}
            </p>
            <div className="pt-2 border-t border-slate-100 text-[11px] font-mono text-slate-500">
              {step.detail}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
