import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PitchDetector } from 'pitchy';
import {
  Activity,
  Circle,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Save,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { audioEngine } from '../audio/audioEngine';
import {
  deleteVocalRecording,
  listVocalRecordings,
  saveVocalRecording,
  type StoredRecording,
} from '../storage/recordingDb';
import { useStudio } from '../storage/studioStore';
import {
  analyzeFrequency,
  midiToFrequency,
  midiToNoteName,
  type PitchAnalysisResult,
} from '../utils/musicTheory';
import { PageHeader, StudioCard } from '../components/common/StudioCard';
import { InteractivePiano } from '../components/piano/InteractivePiano';

interface ExerciseDef {
  id: string;
  name: string;
  description: string;
  offsets: number[]; // relative to tonic Sa at octave 4 (60 + tonic)
}

const VOCAL_EXERCISES: ExerciseDef[] = [
  {
    id: 'free',
    name: 'Free Pitch Monitor',
    description: 'Sing freely and monitor exact note, Hz, cents deviation & stability.',
    offsets: [0],
  },
  {
    id: 'sargam',
    name: 'Sa Re Ga Ma',
    description: 'Classic sargam foundation: Sa - Ri - Ga - Ma - Pa - Da - Ni - Sa\'.',
    offsets: [0, 2, 4, 5, 7, 9, 11, 12],
  },
  {
    id: 'ascending',
    name: 'Ascending Scale',
    description: 'Step smoothly up the major scale with centered intonation.',
    offsets: [0, 2, 4, 5, 7, 9, 11, 12],
  },
  {
    id: 'descending',
    name: 'Descending Scale',
    description: 'Descend cleanly from upper Sa\' down to Sa without going flat.',
    offsets: [12, 11, 9, 7, 5, 4, 2, 0],
  },
  {
    id: 'long-note',
    name: 'Long-Note Practice (Sa)',
    description: 'Hold steady Sa for 8+ seconds and aim for 90%+ stability.',
    offsets: [0],
  },
  {
    id: 'pitch-match',
    name: 'Pitch Matching',
    description: 'Listen to the reference tone, then match the exact pitch with your voice.',
    offsets: [0, 4, 7, 5, 2, 9, 12],
  },
  {
    id: 'octave',
    name: 'Octave Exercises',
    description: 'Practice clean octave leaps: Sa -> Sa\' -> Sa and Pa -> Pa\'.',
    offsets: [0, 12, 0, 7, 19, 7],
  },
  {
    id: 'warmup',
    name: 'Voice Warm-ups',
    description: 'Gentle 5-note hum/vowel arch: Sa - Ri - Ga - Ma - Pa - Ma - Ga - Ri - Sa.',
    offsets: [0, 2, 4, 5, 7, 5, 4, 2, 0],
  },
];

interface PitchPoint {
  t: string;
  sungMidi: number | null;
  referenceMidi: number;
  cents: number | null;
}

export const VocalerPage: React.FC = () => {
  const { state, logVocalSession, logPracticeSession } = useStudio();

  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [clarityThreshold, setClarityThreshold] = useState(0.88);
  const [pitchData, setPitchData] = useState<PitchAnalysisResult | null>(null);
  const [pitchHistory, setPitchHistory] = useState<PitchPoint[]>([]);
  const [stabilityScore, setStabilityScore] = useState<number>(0);
  const [rangeMinHz, setRangeMinHz] = useState<number | null>(null);
  const [rangeMaxHz, setRangeMaxHz] = useState<number | null>(null);
  const [hasSamples, setHasSamples] = useState(false);

  const [selectedExerciseId, setSelectedExerciseId] = useState('sargam');
  const [exerciseStepIdx, setExerciseStepIdx] = useState(0);

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordings, setRecordings] = useState<StoredRecording[]>([]);
  const [playingClipId, setPlayingClipId] = useState<string | null>(null);

  const selectedExercise = useMemo(
    () => VOCAL_EXERCISES.find((e) => e.id === selectedExerciseId) ?? VOCAL_EXERCISES[0],
    [selectedExerciseId],
  );

  const baseTonicMidi = 60 + state.tonicPitchClass; // C4..B4
  const targetMidi = baseTonicMidi + (selectedExercise.offsets[exerciseStepIdx] ?? 0);
  const targetNoteInfo = midiToNoteName(targetMidi);
  const targetFreq = midiToFrequency(targetMidi, state.a4Hz);

  // Refs for real-time audio loop
  const streamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const clarityRef = useRef(clarityThreshold);
  const targetMidiRef = useRef(targetMidi);
  const tonicRef = useRef(state.tonicPitchClass);
  const a4Ref = useRef(state.a4Hz);

  useEffect(() => {
    clarityRef.current = clarityThreshold;
    targetMidiRef.current = targetMidi;
    tonicRef.current = state.tonicPitchClass;
    a4Ref.current = state.a4Hz;
  }, [clarityThreshold, targetMidi, state.tonicPitchClass, state.a4Hz]);

  const recentCentsRef = useRef<number[]>([]);
  const accuracySamplesRef = useRef<number[]>([]);
  const freqSamplesRef = useRef<number[]>([]);
  const lastSampleTsRef = useRef(0);

  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const spectrumCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);
  const recStartTsRef = useRef(0);
  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    void listVocalRecordings().then(setRecordings);
  }, []);

  const stopMicrophone = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsRecording(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (micCtxRef.current) {
      void micCtxRef.current.close();
      micCtxRef.current = null;
    }
    analyserRef.current = null;
    setMicActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopMicrophone();
      if (playbackAudioRef.current) {
        playbackAudioRef.current.pause();
      }
    };
  }, [stopMicrophone]);

  const startMicrophone = async () => {
    setMicError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError('Microphone API is not supported in this browser or context (requires HTTPS or localhost).');
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') await ctx.resume();

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.2;
      source.connect(analyser);

      streamRef.current = stream;
      micCtxRef.current = ctx;
      analyserRef.current = analyser;
      setMicActive(true);

      const detector = PitchDetector.forFloat32Array(analyser.fftSize);
      const timeBuffer = new Float32Array(analyser.fftSize);
      const freqBuffer = new Uint8Array(analyser.frequencyBinCount);

      const loop = () => {
        if (!analyserRef.current || !micCtxRef.current) return;
        const an = analyserRef.current;

        an.getFloatTimeDomainData(timeBuffer);
        an.getByteFrequencyData(freqBuffer);

        // Calculate RMS amplitude to gate silence
        let sumSq = 0;
        for (let i = 0; i < timeBuffer.length; i++) {
          sumSq += timeBuffer[i] * timeBuffer[i];
        }
        const rms = Math.sqrt(sumSq / timeBuffer.length);

        const [detectedFreq, clarity] = detector.findPitch(timeBuffer, micCtxRef.current.sampleRate);

        const nowMs = performance.now();
        if (
          rms > 0.008 &&
          clarity >= clarityRef.current &&
          detectedFreq >= 65 &&
          detectedFreq <= 1400
        ) {
          const analysis = analyzeFrequency(detectedFreq, tonicRef.current, a4Ref.current);
          setPitchData(analysis);

          setRangeMinHz((prev) => (prev === null ? detectedFreq : Math.min(prev, detectedFreq)));
          setRangeMaxHz((prev) => (prev === null ? detectedFreq : Math.max(prev, detectedFreq)));

          // Rolling stability & history every ~90ms
          if (nowMs - lastSampleTsRef.current > 90) {
            lastSampleTsRef.current = nowMs;

            const rc = recentCentsRef.current;
            rc.push(analysis.cents);
            if (rc.length > 20) rc.shift();

            if (rc.length >= 3) {
              const mean = rc.reduce((a, b) => a + b, 0) / rc.length;
              const variance = rc.reduce((a, b) => a + (b - mean) ** 2, 0) / rc.length;
              const stdDev = Math.sqrt(variance);
              setStabilityScore(Math.max(0, Math.min(100, Math.round(100 - stdDev * 3.2))));
            }

            accuracySamplesRef.current.push(analysis.accuracy);
            freqSamplesRef.current.push(detectedFreq);
            setHasSamples(true);

            const label = new Date().toLocaleTimeString(undefined, { minute: '2-digit', second: '2-digit' });
            setPitchHistory((prev) =>
              [
                ...prev,
                {
                  t: label,
                  sungMidi: Number((analysis.midi + analysis.cents / 100).toFixed(2)),
                  referenceMidi: targetMidiRef.current,
                  cents: analysis.cents,
                },
              ].slice(-45),
            );
          }
        } else if (nowMs - lastSampleTsRef.current > 240) {
          // Keep timeline moving gently when silent without fabricating pitch
          lastSampleTsRef.current = nowMs;
        }

        // Draw live waveform
        const wCanvas = waveCanvasRef.current;
        if (wCanvas) {
          const wCtx = wCanvas.getContext('2d');
          if (wCtx) {
            const w = wCanvas.width;
            const h = wCanvas.height;
            wCtx.clearRect(0, 0, w, h);
            wCtx.strokeStyle = '#22d3ee';
            wCtx.lineWidth = 2;
            wCtx.beginPath();
            const step = Math.max(1, Math.floor(timeBuffer.length / 220));
            for (let i = 0; i < timeBuffer.length; i += step) {
              const x = (i / timeBuffer.length) * w;
              const y = h / 2 + timeBuffer[i] * (h * 0.85);
              if (i === 0) wCtx.moveTo(x, y);
              else wCtx.lineTo(x, y);
            }
            wCtx.stroke();
          }
        }

        // Draw live frequency spectrum
        const sCanvas = spectrumCanvasRef.current;
        if (sCanvas) {
          const sCtx = sCanvas.getContext('2d');
          if (sCtx) {
            const w = sCanvas.width;
            const h = sCanvas.height;
            sCtx.clearRect(0, 0, w, h);
            const bars = 64;
            const barW = w / bars;
            for (let i = 0; i < bars; i++) {
              const val = freqBuffer[i * 2] ?? 0;
              const barH = (val / 255) * h;
              const grad = sCtx.createLinearGradient(0, h - barH, 0, h);
              grad.addColorStop(0, '#22d3ee');
              grad.addColorStop(1, '#8b5cf6');
              sCtx.fillStyle = grad;
              sCtx.fillRect(i * barW + 1, h - barH, Math.max(2, barW - 2), barH);
            }
          }
        }

        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Microphone permission denied or no input device detected.';
      setMicError(msg);
      setMicActive(false);
    }
  };

  const toggleRecording = () => {
    if (!streamRef.current) return;
    if (isRecording && recorderRef.current) {
      recorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    recordedChunksRef.current = [];
    const rec = new MediaRecorder(streamRef.current);
    recStartTsRef.current = Date.now();
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) recordedChunksRef.current.push(e.data);
    };
    rec.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, { type: rec.mimeType || 'audio/webm' });
      const durationSec = Math.max(1, Math.round((Date.now() - recStartTsRef.current) / 1000));
      const avgAcc =
        accuracySamplesRef.current.length > 0
          ? Math.round(accuracySamplesRef.current.reduce((a, b) => a + b, 0) / accuracySamplesRef.current.length)
          : 0;
      const avgHz =
        freqSamplesRef.current.length > 0
          ? Math.round(freqSamplesRef.current.reduce((a, b) => a + b, 0) / freqSamplesRef.current.length)
          : 0;

      const clip: StoredRecording = {
        id: `rec-${Date.now()}`,
        title: `${selectedExercise.name} (${new Date().toLocaleTimeString()})`,
        createdAt: new Date().toISOString(),
        durationSec,
        avgAccuracy: avgAcc,
        avgFreqHz: avgHz,
        blob,
      };
      void saveVocalRecording(clip).then(() => listVocalRecordings().then(setRecordings));
    };
    rec.start();
    recorderRef.current = rec;
    setIsRecording(true);
  };

  const playStoredClip = (clip: StoredRecording) => {
    if (playbackAudioRef.current) {
      playbackAudioRef.current.pause();
    }
    if (playingClipId === clip.id) {
      setPlayingClipId(null);
      return;
    }
    const url = URL.createObjectURL(clip.blob);
    const audio = new Audio(url);
    playbackAudioRef.current = audio;
    setPlayingClipId(clip.id);
    audio.onended = () => {
      setPlayingClipId(null);
      URL.revokeObjectURL(url);
    };
    void audio.play();
  };

  const handleDeleteClip = (id: string) => {
    void deleteVocalRecording(id).then(() => listVocalRecordings().then(setRecordings));
  };

  const saveVocalRunToAnalytics = () => {
    const avgAccuracy =
      accuracySamplesRef.current.length > 0
        ? Math.round(accuracySamplesRef.current.reduce((a, b) => a + b, 0) / accuracySamplesRef.current.length)
        : pitchData?.accuracy ?? 0;
    if (avgAccuracy <= 0) return;

    logVocalSession({
      exercise: selectedExercise.name,
      avgAccuracy,
      stabilityScore: stabilityScore || avgAccuracy,
      rangeMinHz: Math.round(rangeMinHz ?? pitchData?.frequency ?? 0),
      rangeMaxHz: Math.round(rangeMaxHz ?? pitchData?.frequency ?? 0),
    });
    logPracticeSession({
      module: 'Vocaler',
      durationMinutes: 5,
      notes: `Vocaler ${selectedExercise.name} — Avg accuracy ${avgAccuracy}%`,
      pitchAccuracy: avgAccuracy,
    });
  };

  const resetSessionStats = () => {
    setPitchHistory([]);
    setRangeMinHz(null);
    setRangeMaxHz(null);
    setStabilityScore(0);
    recentCentsRef.current = [];
    accuracySamplesRef.current = [];
    freqSamplesRef.current = [];
    setHasSamples(false);
  };

  const meterColor =
    !pitchData
      ? 'text-slate-400'
      : pitchData.status === 'in-tune'
        ? 'text-emerald-400'
        : pitchData.status === 'close'
          ? 'text-amber-400'
          : 'text-rose-400';

  const meterBg =
    !pitchData
      ? 'border-white/10'
      : pitchData.status === 'in-tune'
        ? 'border-emerald-500/60 shadow-[0_0_30px_rgba(16,185,129,0.2)]'
        : pitchData.status === 'close'
          ? 'border-amber-500/60 shadow-[0_0_30px_rgba(245,158,11,0.18)]'
          : 'border-rose-500/60 shadow-[0_0_30px_rgba(244,63,94,0.18)]';

  // Clamp needle from -50 to +50 cents -> 0% to 100%
  const needlePct = pitchData ? Math.max(2, Math.min(98, 50 + pitchData.cents)) : 50;

  return (
    <div className="space-y-6">
      <PageHeader
        title="VOCALER — Vocal Training Studio"
        subtitle="Real-time microphone pitch detection (Pitchy autocorrelation), cents meter, voice range & vocal exercises."
        badge="LIVE MICROPHONE ANALYSIS"
        actions={
          <>
            <button
              type="button"
              onClick={micActive ? stopMicrophone : () => void startMicrophone()}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-lg transition-all ${
                micActive
                  ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-500/25'
                  : 'bg-gradient-to-r from-violet-600 to-cyan-500 shadow-violet-500/25'
              }`}
            >
              {micActive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{micActive ? 'Stop Microphone' : 'Enable Microphone'}</span>
            </button>

            {micActive && (
              <button
                type="button"
                onClick={toggleRecording}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border ${
                  isRecording
                    ? 'bg-rose-500/20 border-rose-400 text-rose-300 animate-pulse'
                    : 'bg-white/10 border-white/15 text-slate-200 hover:bg-white/15'
                }`}
              >
                {isRecording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Circle className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />}
                <span>{isRecording ? 'Stop Recording' : 'Record Vocal'}</span>
              </button>
            )}
          </>
        }
      />

      {micError && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-sm text-rose-200">
          <strong>Microphone Access Needed:</strong> {micError}
        </div>
      )}

      {/* Central Pitch Readout + Animated Pitch Meter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <StudioCard glow className={`lg:col-span-7 border-2 ${meterBg}`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Activity className={`w-4 h-4 ${micActive ? 'text-emerald-400 animate-pulse' : 'text-slate-400'}`} />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {micActive ? 'Real-Time Pitch Detector Active' : 'Click "Enable Microphone" to Analyze Your Voice'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={saveVocalRunToAnalytics}
                disabled={!hasSamples}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 disabled:opacity-40 text-emerald-300 text-xs font-semibold border border-emerald-500/30"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Score</span>
              </button>
              <button
                type="button"
                onClick={resetSessionStats}
                title="Reset session metrics"
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Central Metric Cards matching spec */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
            <div className="p-4 rounded-2xl bg-black/30 border border-white/10 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">CURRENT NOTE</div>
              <div className={`text-4xl font-extrabold font-mono-num mt-1 ${meterColor}`}>
                {pitchData ? pitchData.fullName : '—'}
              </div>
              <div className="text-xs text-violet-300 font-semibold mt-0.5">
                {pitchData ? `${pitchData.swara.short} (${pitchData.swara.carnaticCode})` : 'Waiting'}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-black/30 border border-white/10 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">FREQUENCY</div>
              <div className="text-2xl sm:text-3xl font-extrabold font-mono-num mt-2 text-white">
                {pitchData ? `${pitchData.frequency.toFixed(2)}` : '0.00'}
              </div>
              <div className="text-xs text-cyan-400 font-mono-num">Hz</div>
            </div>

            <div className="p-4 rounded-2xl bg-black/30 border border-white/10 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">PITCH DEVIATION</div>
              <div className={`text-2xl sm:text-3xl font-extrabold font-mono-num mt-2 ${meterColor}`}>
                {pitchData ? `${pitchData.cents > 0 ? '+' : ''}${pitchData.cents}` : '0'}
              </div>
              <div className="text-xs text-slate-400">cents</div>
            </div>

            <div className="p-4 rounded-2xl bg-black/30 border border-white/10 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">PITCH ACCURACY</div>
              <div className={`text-2xl sm:text-3xl font-extrabold font-mono-num mt-2 ${meterColor}`}>
                {pitchData ? `${pitchData.accuracy}%` : '—'}
              </div>
              <div className="text-xs text-slate-400">
                {pitchData
                  ? pitchData.status === 'in-tune'
                    ? 'In Tune'
                    : pitchData.status === 'close'
                      ? 'Slightly Off'
                      : 'Out of Tune'
                  : 'No voice'}
              </div>
            </div>
          </div>

          {/* Large Animated Pitch Cents Meter */}
          <div className="mt-4 p-4 rounded-2xl bg-black/35 border border-white/10">
            <div className="flex justify-between text-[11px] font-mono-num text-slate-400 mb-2">
              <span className="text-rose-400">-50c (Flat)</span>
              <span className="text-amber-400">-20c</span>
              <span className="text-emerald-400 font-bold">0c (Perfect)</span>
              <span className="text-amber-400">+20c</span>
              <span className="text-rose-400">+50c (Sharp)</span>
            </div>
            <div className="relative h-7 rounded-full overflow-hidden bg-gradient-to-r from-rose-500/35 via-emerald-500/35 to-rose-500/35 border border-white/10">
              {/* Green Center Zone */}
              <div className="absolute inset-y-0 left-[38%] right-[38%] bg-emerald-500/25 border-x border-emerald-400/40" />
              {/* Center Tick */}
              <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white/60" />
              {/* Animated Needle */}
              <div
                style={{ left: `${needlePct}%` }}
                className="absolute top-0.5 bottom-0.5 w-3 -ml-1.5 rounded-full bg-white shadow-[0_0_16px_#ffffff] transition-all duration-75"
              />
            </div>

            <div className="grid grid-cols-3 gap-3 mt-4 text-xs">
              <div className="p-2.5 rounded-xl bg-white/5">
                <div className="text-slate-400">Vocal Stability</div>
                <div className="text-base font-bold font-mono-num text-cyan-300">{stabilityScore}%</div>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5">
                <div className="text-slate-400">Detected Voice Range</div>
                <div className="text-sm font-bold font-mono-num">
                  {rangeMinHz && rangeMaxHz
                    ? `${analyzeFrequency(rangeMinHz, state.tonicPitchClass, state.a4Hz).fullName} – ${analyzeFrequency(rangeMaxHz, state.tonicPitchClass, state.a4Hz).fullName}`
                    : 'Sing to measure'}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5">
                <div className="text-slate-400 flex justify-between">
                  <span>Gate Clarity</span>
                  <span className="font-mono-num">{Math.round(clarityThreshold * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={0.96}
                  step={0.01}
                  value={clarityThreshold}
                  onChange={(e) => setClarityThreshold(Number(e.target.value))}
                  className="studio-slider w-full mt-1"
                />
              </div>
            </div>
          </div>

          {/* Live Waveform & Frequency Spectrum */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
            <div className="p-3 rounded-xl bg-black/40 border border-white/10">
              <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Live Microphone Waveform</div>
              <canvas ref={waveCanvasRef} width={320} height={80} className="w-full h-20" />
            </div>
            <div className="p-3 rounded-xl bg-black/40 border border-white/10">
              <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Voice Frequency Spectrum</div>
              <canvas ref={spectrumCanvasRef} width={320} height={80} className="w-full h-20" />
            </div>
          </div>
        </StudioCard>

        {/* Vocal Exercises & Pitch History Comparison Graph */}
        <div className="lg:col-span-5 space-y-5">
          <StudioCard>
            <h3 className="text-base font-bold mb-2">Guided Vocal Exercises</h3>
            <div className="grid grid-cols-2 gap-2 mb-3">
              {VOCAL_EXERCISES.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    setSelectedExerciseId(ex.id);
                    setExerciseStepIdx(0);
                  }}
                  className={`p-2 rounded-xl border text-left text-xs transition-all ${
                    selectedExerciseId === ex.id
                      ? 'bg-violet-600/25 border-violet-400 text-white font-bold'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {ex.name}
                </button>
              ))}
            </div>

            <p className="text-xs text-slate-400 mb-3">{selectedExercise.description}</p>

            {/* Exercise Target Step Pills */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {selectedExercise.offsets.map((offset, idx) => {
                const m = baseTonicMidi + offset;
                const info = midiToNoteName(m);
                const active = exerciseStepIdx === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setExerciseStepIdx(idx);
                      void audioEngine.playNote(m, 0.9, 'harmonium', false, state.a4Hz);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-mono-num border ${
                      active
                        ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200 font-bold'
                        : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    {info.fullName}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10">
              <div>
                <div className="text-[11px] text-slate-400">Reference Target Note</div>
                <div className="text-lg font-extrabold font-mono-num text-cyan-300">
                  {targetNoteInfo.fullName} ({targetFreq.toFixed(1)} Hz)
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void audioEngine.playNote(targetMidi, 1.2, 'piano', false, state.a4Hz)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Play Ref</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (exerciseStepIdx + 1) % selectedExercise.offsets.length;
                    setExerciseStepIdx(nextIdx);
                    const nextMidi = baseTonicMidi + selectedExercise.offsets[nextIdx];
                    void audioEngine.playNote(nextMidi, 0.9, 'piano', false, state.a4Hz);
                  }}
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold"
                >
                  Next
                </button>
              </div>
            </div>
          </StudioCard>

          {/* Real-Time Pitch History vs Reference Note */}
          <StudioCard>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold">Pitch History vs. Reference Note</h3>
              <span className="text-[11px] text-cyan-400 font-mono-num">Target: {targetNoteInfo.fullName}</span>
            </div>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={pitchHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="t" stroke="#94a3b8" fontSize={10} hide />
                  <YAxis domain={[targetMidi - 12, targetMidi + 12]} stroke="#94a3b8" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f111d', borderRadius: 10, border: '1px solid #22d3ee' }} />
                  <ReferenceLine y={targetMidi} stroke="#10b981" strokeDasharray="4 4" />
                  <Line type="monotone" dataKey="sungMidi" name="Sung MIDI" stroke="#22d3ee" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </StudioCard>
        </div>
      </div>

      {/* Virtual Piano Keyboard below Pitch Meter */}
      <StudioCard>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-base font-bold">Live Sung Note Piano Monitor</h3>
            <p className="text-xs text-slate-400">
              Your currently sung note lights up in emerald green; target exercise note is marked in violet.
            </p>
          </div>
          {pitchData && (
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold font-mono-num">
              Singing: {pitchData.fullName} ({pitchData.swara.short})
            </span>
          )}
        </div>
        <InteractivePiano
          startOctave={2}
          octaves={4}
          sungMidi={pitchData?.midi ?? null}
          highlightedMidis={[targetMidi]}
          rootPitchClass={state.tonicPitchClass}
          compact
        />
      </StudioCard>

      {/* Saved Vocal Recordings Playback */}
      <StudioCard>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold">Recorded Practice Clips ({recordings.length})</h3>
          <span className="text-xs text-slate-400">Saved locally in browser IndexedDB</span>
        </div>
        {recordings.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">
            Enable microphone and click &quot;Record Vocal&quot; to capture and review your singing.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recordings.map((clip) => (
              <div key={clip.id} className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{clip.title}</div>
                  <div className="text-[11px] text-slate-400 font-mono-num mt-0.5">
                    {clip.durationSec}s • Acc: {clip.avgAccuracy}% • Avg {clip.avgFreqHz} Hz
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => playStoredClip(clip)}
                    className="p-2 rounded-lg bg-violet-600/25 hover:bg-violet-600/40 text-violet-200"
                    aria-label="Play recording"
                  >
                    {playingClipId === clip.id ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteClip(clip.id)}
                    className="p-2 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-400"
                    aria-label="Delete recording"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </StudioCard>
    </div>
  );
};
