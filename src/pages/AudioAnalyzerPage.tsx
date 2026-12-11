import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PitchDetector } from 'pitchy';
import { Activity, Mic, MicOff, Radio } from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { useStudio } from '../storage/studioStore';
import { analyzeFrequency } from '../utils/musicTheory';
import { PageHeader, StudioCard } from '../components/common/StudioCard';

export const AudioAnalyzerPage: React.FC = () => {
  const { state } = useStudio();
  const [sourceMode, setSourceMode] = useState<'mic' | 'studio'>('studio');
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const [rmsDb, setRmsDb] = useState(-60);
  const [bassPct, setBassPct] = useState(0);
  const [midPct, setMidPct] = useState(0);
  const [treblePct, setTreblePct] = useState(0);
  const [dominantHz, setDominantHz] = useState(0);
  const [trackedNote, setTrackedNote] = useState('—');

  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fftCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const micStreamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);

  const stopMic = useCallback(() => {
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (micCtxRef.current) {
      void micCtxRef.current.close();
      micCtxRef.current = null;
    }
    micAnalyserRef.current = null;
    setMicActive(false);
  }, []);

  const startMic = async () => {
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') await ctx.resume();
      const src = ctx.createMediaStreamSource(stream);
      const an = ctx.createAnalyser();
      an.fftSize = 2048;
      an.smoothingTimeConstant = 0.78;
      src.connect(an);

      micStreamRef.current = stream;
      micCtxRef.current = ctx;
      micAnalyserRef.current = an;
      setMicActive(true);
      setSourceMode('mic');
    } catch (err) {
      setMicError(err instanceof Error ? err.message : 'Unable to access microphone.');
    }
  };

  useEffect(() => {
    return () => stopMic();
  }, [stopMic]);

  useEffect(() => {
    let rafId = 0;
    const peakHold = new Float32Array(72);

    const render = () => {
      const analyser = sourceMode === 'mic' ? micAnalyserRef.current : audioEngine.getAnalyser();
      const sampleRate =
        sourceMode === 'mic'
          ? micCtxRef.current?.sampleRate ?? 48000
          : audioEngine.getContext()?.sampleRate ?? 48000;

      if (analyser) {
        const timeBuf = new Float32Array(analyser.fftSize);
        const freqBuf = new Uint8Array(analyser.frequencyBinCount);
        analyser.getFloatTimeDomainData(timeBuf);
        analyser.getByteFrequencyData(freqBuf);

        // RMS amplitude in dBFS
        let sumSq = 0;
        for (let i = 0; i < timeBuf.length; i++) sumSq += timeBuf[i] * timeBuf[i];
        const rms = Math.sqrt(sumSq / timeBuf.length);
        const db = rms > 0.00001 ? Math.max(-60, Math.min(0, Math.round(20 * Math.log10(rms)))) : -60;
        setRmsDb(db);

        // Bass (20-250Hz), Mid (250-4000Hz), Treble (4000Hz+)
        const nyquist = sampleRate / 2;
        const binHz = nyquist / freqBuf.length;
        let bassSum = 0;
        let bassCount = 0;
        let midSum = 0;
        let midCount = 0;
        let trebSum = 0;
        let trebCount = 0;
        let maxVal = 0;
        let maxBin = 0;

        for (let i = 1; i < freqBuf.length; i++) {
          const hz = i * binHz;
          const v = freqBuf[i];
          if (v > maxVal) {
            maxVal = v;
            maxBin = i;
          }
          if (hz < 250) {
            bassSum += v;
            bassCount++;
          } else if (hz < 4000) {
            midSum += v;
            midCount++;
          } else {
            trebSum += v;
            trebCount++;
          }
        }

        setBassPct(bassCount ? Math.round((bassSum / bassCount / 255) * 100) : 0);
        setMidPct(midCount ? Math.round((midSum / midCount / 255) * 100) : 0);
        setTreblePct(trebCount ? Math.round((trebSum / trebCount / 255) * 100) : 0);
        setDominantHz(maxVal > 20 ? Math.round(maxBin * binHz) : 0);

        // Pitch tracking via Pitchy
        if (rms > 0.008) {
          const detector = PitchDetector.forFloat32Array(analyser.fftSize);
          const [freq, clarity] = detector.findPitch(timeBuf, sampleRate);
          if (clarity > 0.85 && freq >= 50 && freq <= 2000) {
            const info = analyzeFrequency(freq, state.tonicPitchClass, state.a4Hz);
            setTrackedNote(`${info.fullName} (${info.swara.short})`);
          }
        } else {
          setTrackedNote('—');
        }

        // Waveform Canvas
        const wc = waveCanvasRef.current;
        if (wc) {
          const wctx = wc.getContext('2d');
          if (wctx) {
            wctx.clearRect(0, 0, wc.width, wc.height);
            const grad = wctx.createLinearGradient(0, 0, wc.width, 0);
            grad.addColorStop(0, '#a855f7');
            grad.addColorStop(1, '#22d3ee');
            wctx.strokeStyle = grad;
            wctx.lineWidth = 2;
            wctx.beginPath();
            const step = Math.max(1, Math.floor(timeBuf.length / 320));
            for (let i = 0; i < timeBuf.length; i += step) {
              const x = (i / timeBuf.length) * wc.width;
              const y = wc.height / 2 + timeBuf[i] * (wc.height * 0.85);
              if (i === 0) wctx.moveTo(x, y);
              else wctx.lineTo(x, y);
            }
            wctx.stroke();
          }
        }

        // FFT Spectrum Canvas
        const fc = fftCanvasRef.current;
        if (fc) {
          const fctx = fc.getContext('2d');
          if (fctx) {
            fctx.clearRect(0, 0, fc.width, fc.height);
            const bars = 72;
            const barW = fc.width / bars;
            for (let i = 0; i < bars; i++) {
              // Logarithmic-ish bin sampling
              const binIdx = Math.min(freqBuf.length - 1, Math.floor(Math.pow(i / bars, 1.5) * (freqBuf.length * 0.45)));
              const val = freqBuf[binIdx] / 255;
              const barH = val * fc.height;
              peakHold[i] = Math.max(val, peakHold[i] - 0.012);

              const grad = fctx.createLinearGradient(0, fc.height - barH, 0, fc.height);
              grad.addColorStop(0, '#22d3ee');
              grad.addColorStop(0.55, '#6366f1');
              grad.addColorStop(1, '#7c3aed');
              fctx.fillStyle = grad;
              fctx.fillRect(i * barW + 1, fc.height - barH, Math.max(2, barW - 2), barH);

              // Peak cap
              const peakY = fc.height - peakHold[i] * fc.height;
              fctx.fillStyle = '#ffffff';
              fctx.fillRect(i * barW + 1, Math.max(0, peakY - 2), Math.max(2, barW - 2), 2);
            }
          }
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [sourceMode, state.a4Hz, state.tonicPitchClass]);

  const meterWidth = Math.max(0, Math.min(100, ((rmsDb + 60) / 60) * 100));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Studio Audio & FFT Analyzer"
        subtitle="Real-time Web Audio AnalyserNode inspection for live microphone input or active studio instruments."
        badge="FFT SPECTRUM"
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSourceMode('studio')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border ${
                sourceMode === 'studio'
                  ? 'bg-violet-600/30 border-violet-400 text-white'
                  : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Studio Bus</span>
            </button>
            <button
              type="button"
              onClick={micActive ? stopMic : () => void startMic()}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white ${
                micActive ? 'bg-rose-600' : 'bg-gradient-to-r from-violet-600 to-cyan-500'
              }`}
            >
              {micActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{micActive ? 'Stop Mic' : 'Analyze Live Mic'}</span>
            </button>
          </div>
        }
      />

      {micError && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-200">{micError}</div>
      )}

      {/* Telemetry Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StudioCard>
          <div className="text-xs text-slate-400">Amplitude Level</div>
          <div className="text-2xl font-extrabold font-mono-num mt-1">{rmsDb} dBFS</div>
          <div className="mt-2 h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-all duration-75"
              style={{ width: `${meterWidth}%` }}
            />
          </div>
        </StudioCard>
        <StudioCard>
          <div className="text-xs text-slate-400">Peak Frequency</div>
          <div className="text-2xl font-extrabold font-mono-num mt-1 text-cyan-300">{dominantHz} Hz</div>
        </StudioCard>
        <StudioCard>
          <div className="text-xs text-slate-400">Tracked Pitch</div>
          <div className="text-2xl font-extrabold font-mono-num mt-1 text-violet-300">{trackedNote}</div>
        </StudioCard>
        <StudioCard>
          <div className="text-xs text-slate-400">Input Source</div>
          <div className="text-lg font-bold mt-1 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <span>{sourceMode === 'mic' && micActive ? 'Live Microphone' : 'Studio Master Output'}</span>
          </div>
        </StudioCard>
      </div>

      {/* Live Waveform & FFT Spectrum */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <StudioCard glow>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold">Oscilloscope (Time-Domain Waveform)</h3>
            <span className="text-xs text-slate-400 font-mono-num">2048 Samples</span>
          </div>
          <div className="rounded-xl bg-black/50 border border-white/10 p-3">
            <canvas ref={waveCanvasRef} width={580} height={220} className="w-full h-52" />
          </div>
        </StudioCard>

        <StudioCard glow>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold">FFT Frequency Spectrum</h3>
            <span className="text-xs text-cyan-400 font-mono-num">20 Hz – 20 kHz</span>
          </div>
          <div className="rounded-xl bg-black/50 border border-white/10 p-3">
            <canvas ref={fftCanvasRef} width={580} height={220} className="w-full h-52" />
          </div>
        </StudioCard>
      </div>

      {/* Bass / Mid / Treble Band Energy */}
      <StudioCard>
        <h3 className="text-base font-bold mb-4">Frequency Band Analysis (Bass / Mid / Treble)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Bass (20 – 250 Hz)', pct: bassPct, color: 'from-violet-600 to-indigo-500' },
            { label: 'Midrange (250 Hz – 4 kHz)', pct: midPct, color: 'from-cyan-500 to-teal-400' },
            { label: 'Treble (4 kHz – 20 kHz)', pct: treblePct, color: 'from-pink-500 to-amber-400' },
          ].map((band) => (
            <div key={band.label} className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex justify-between text-xs font-semibold mb-2">
                <span>{band.label}</span>
                <span className="font-mono-num text-white">{band.pct}%</span>
              </div>
              <div className="h-3 rounded-full bg-black/40 overflow-hidden">
                <div className={`h-full rounded-full bg-gradient-to-r ${band.color} transition-all duration-100`} style={{ width: `${band.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </StudioCard>
    </div>
  );
};
