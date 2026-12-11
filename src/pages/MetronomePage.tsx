import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Pause, Play, Plus, RotateCcw, Volume2 } from 'lucide-react';
import { audioEngine, type MetronomeSoundType } from '../audio/audioEngine';
import { useStudio } from '../storage/studioStore';
import { PageHeader, StudioCard } from '../components/common/StudioCard';

type TimeSigId = '2/4' | '3/4' | '4/4' | '5/4' | '6/8' | '7/8' | '9/8';
type SubdivisionId = 'quarter' | 'eighth' | 'sixteenth' | 'triplet';
type BeatMode = 'accent' | 'normal' | 'mute';

const TIME_SIGNATURES: { id: TimeSigId; beats: number; unit: 4 | 8; defaultAccents: BeatMode[] }[] = [
  { id: '2/4', beats: 2, unit: 4, defaultAccents: ['accent', 'normal'] },
  { id: '3/4', beats: 3, unit: 4, defaultAccents: ['accent', 'normal', 'normal'] },
  { id: '4/4', beats: 4, unit: 4, defaultAccents: ['accent', 'normal', 'normal', 'normal'] },
  { id: '5/4', beats: 5, unit: 4, defaultAccents: ['accent', 'normal', 'normal', 'accent', 'normal'] },
  { id: '6/8', beats: 6, unit: 8, defaultAccents: ['accent', 'normal', 'normal', 'accent', 'normal', 'normal'] },
  { id: '7/8', beats: 7, unit: 8, defaultAccents: ['accent', 'normal', 'normal', 'accent', 'normal', 'accent', 'normal'] },
  { id: '9/8', beats: 9, unit: 8, defaultAccents: ['accent', 'normal', 'normal', 'accent', 'normal', 'normal', 'accent', 'normal', 'normal'] },
];

const SUBDIVISIONS: { id: SubdivisionId; label: string; factor: number }[] = [
  { id: 'quarter', label: 'Quarter (1x)', factor: 1 },
  { id: 'eighth', label: 'Eighth (2x)', factor: 2 },
  { id: 'triplet', label: 'Triplets (3x)', factor: 3 },
  { id: 'sixteenth', label: 'Sixteenth (4x)', factor: 4 },
];

const TEMPO_PRESETS = [
  { label: 'Largo', bpm: 50 },
  { label: 'Adagio', bpm: 72 },
  { label: 'Andante', bpm: 90 },
  { label: 'Moderato', bpm: 112 },
  { label: 'Allegro', bpm: 132 },
  { label: 'Presto', bpm: 176 },
];

const CLICK_SOUNDS: { id: MetronomeSoundType; label: string }[] = [
  { id: 'studio', label: 'Studio Digital' },
  { id: 'woodblock', label: 'Woodblock' },
  { id: 'bell', label: 'Harmonic Bell' },
  { id: 'rim', label: 'Rimshot Click' },
];

export const MetronomePage: React.FC = () => {
  const { logPracticeSession } = useStudio();
  const [bpm, setBpm] = useState(100);
  const [bpmInput, setBpmInput] = useState('100');
  const [timeSigId, setTimeSigId] = useState<TimeSigId>('4/4');
  const [subdivisionId, setSubdivisionId] = useState<SubdivisionId>('quarter');
  const [clickSound, setClickSound] = useState<MetronomeSoundType>('studio');
  const [volume, setVolume] = useState(0.8);
  const [countInEnabled, setCountInEnabled] = useState(false);

  const timeSig = useMemo(() => TIME_SIGNATURES.find((t) => t.id === timeSigId) ?? TIME_SIGNATURES[2], [timeSigId]);
  const [accents, setAccents] = useState<BeatMode[]>(timeSig.defaultAccents);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [barCount, setBarCount] = useState(1);
  const [inCountIn, setInCountIn] = useState(false);
  const [pendulumSide, setPendulumSide] = useState<-1 | 1>(1);

  const tapTimesRef = useRef<number[]>([]);
  const playingRef = useRef(false);
  const bpmRef = useRef(bpm);
  const accentsRef = useRef(accents);
  const soundRef = useRef(clickSound);
  const volumeRef = useRef(volume);
  const subFactorRef = useRef(1);
  const countInRef = useRef(countInEnabled);

  const subFactor = SUBDIVISIONS.find((s) => s.id === subdivisionId)?.factor ?? 1;
  useEffect(() => {
    bpmRef.current = bpm;
    accentsRef.current = accents;
    soundRef.current = clickSound;
    volumeRef.current = volume;
    subFactorRef.current = subFactor;
    countInRef.current = countInEnabled;
  }, [bpm, accents, clickSound, volume, subFactor, countInEnabled]);

  const nextNoteTimeRef = useRef(0);
  const stepRef = useRef(0);
  const countInStepsLeftRef = useRef(0);
  const schedulerIdRef = useRef<number | null>(null);
  const sessionStartRef = useRef<number | null>(null);

  const updateBpm = useCallback((val: number) => {
    const clamped = Math.max(20, Math.min(300, Math.round(val)));
    setBpm(clamped);
    setBpmInput(String(clamped));
  }, []);

  const handleSelectTimeSig = (id: TimeSigId) => {
    const sig = TIME_SIGNATURES.find((t) => t.id === id) ?? TIME_SIGNATURES[2];
    setTimeSigId(id);
    setAccents([...sig.defaultAccents]);
    stepRef.current = 0;
    setCurrentBeat(0);
    setBarCount(1);
  };

  const stopMetronome = useCallback(() => {
    playingRef.current = false;
    setIsPlaying(false);
    setInCountIn(false);
    if (schedulerIdRef.current !== null) {
      window.clearInterval(schedulerIdRef.current);
      schedulerIdRef.current = null;
    }
    if (sessionStartRef.current) {
      const mins = Math.round((Date.now() - sessionStartRef.current) / 60000);
      if (mins >= 1) {
        logPracticeSession({
          module: 'Metronome',
          durationMinutes: mins,
          notes: `Metronome ${timeSigId} at ${bpmRef.current} BPM`,
          rhythmAccuracy: 96,
        });
      }
      sessionStartRef.current = null;
    }
    audioEngine.setTransport({
      source: 'none',
      title: 'Studio Ready',
      subtitle: 'Select an instrument, drone, or rhythm to begin',
      route: '/',
      isPlaying: false,
    });
  }, [logPracticeSession, timeSigId]);

  useEffect(() => {
    const unregister = audioEngine.registerStopHandler('metronome', stopMetronome);
    return () => {
      unregister();
      if (schedulerIdRef.current !== null) {
        window.clearInterval(schedulerIdRef.current);
      }
    };
  }, [stopMetronome]);

  const startMetronome = useCallback(() => {
    const ctx = audioEngine.ensureContextSync();
    playingRef.current = true;
    setIsPlaying(true);
    sessionStartRef.current = Date.now();
    nextNoteTimeRef.current = ctx.currentTime + 0.04;

    const totalBeats = accentsRef.current.length;
    countInStepsLeftRef.current = countInRef.current ? totalBeats : 0;
    if (countInRef.current) setInCountIn(true);

    audioEngine.setTransport({
      source: 'metronome',
      title: `Metronome • ${bpmRef.current} BPM`,
      subtitle: `${timeSigId} • ${subdivisionId} • ${clickSound}`,
      route: '/tools/metronome',
      isPlaying: true,
    });

    const schedulerTick = () => {
      if (!playingRef.current) return;
      const lookahead = 0.1;

      while (nextNoteTimeRef.current < ctx.currentTime + lookahead) {
        const subF = subFactorRef.current;
        const pat = accentsRef.current;

        if (countInStepsLeftRef.current > 0) {
          const ciBeat = pat.length - countInStepsLeftRef.current;
          audioEngine.scheduleMetronomeClick(
            soundRef.current,
            ciBeat === 0 ? 'accent' : 'normal',
            nextNoteTimeRef.current,
            volumeRef.current,
          );
          const delayMs = Math.max(0, (nextNoteTimeRef.current - ctx.currentTime) * 1000);
          window.setTimeout(() => {
            if (!playingRef.current) return;
            setInCountIn(true);
            setCurrentBeat(ciBeat);
            setPendulumSide((p) => (p === 1 ? -1 : 1));
          }, delayMs);

          countInStepsLeftRef.current -= 1;
          nextNoteTimeRef.current += 60 / bpmRef.current;
          continue;
        }

        const stepsPerBar = pat.length * subF;
        const barStep = stepRef.current % stepsPerBar;
        const beatIdx = Math.floor(barStep / subF);
        const subIdx = barStep % subF;
        const barNum = Math.floor(stepRef.current / stepsPerBar) + 1;
        const beatMode = pat[beatIdx];

        if (subIdx === 0) {
          if (beatMode !== 'mute') {
            audioEngine.scheduleMetronomeClick(
              soundRef.current,
              beatMode === 'accent' ? 'accent' : 'normal',
              nextNoteTimeRef.current,
              volumeRef.current,
            );
          }
        } else if (beatMode !== 'mute') {
          audioEngine.scheduleMetronomeClick(
            soundRef.current,
            'sub',
            nextNoteTimeRef.current,
            volumeRef.current,
          );
        }

        const delayMs = Math.max(0, (nextNoteTimeRef.current - ctx.currentTime) * 1000);
        window.setTimeout(() => {
          if (!playingRef.current) return;
          setInCountIn(false);
          setCurrentBeat(beatIdx);
          setBarCount(barNum);
          if (subIdx === 0) {
            setPendulumSide((p) => (p === 1 ? -1 : 1));
          }
        }, delayMs);

        nextNoteTimeRef.current += 60 / bpmRef.current / subF;
        stepRef.current += 1;
      }
    };

    schedulerIdRef.current = window.setInterval(schedulerTick, 25);
  }, [clickSound, subdivisionId, timeSigId]);

  const handleReset = () => {
    stopMetronome();
    stepRef.current = 0;
    setCurrentBeat(0);
    setBarCount(1);
    setPendulumSide(1);
  };

  // Spacebar shortcut to start/stop metronome
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (playingRef.current) stopMetronome();
        else void startMetronome();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startMetronome, stopMetronome]);

  const handleTapTempo = () => {
    const now = performance.now();
    const list = tapTimesRef.current;
    if (list.length > 0 && now - list[list.length - 1] > 2200) {
      tapTimesRef.current = [now];
      return;
    }
    list.push(now);
    if (list.length > 6) list.shift();
    if (list.length >= 2) {
      const intervals: number[] = [];
      for (let i = 1; i < list.length; i++) {
        intervals.push(list[i] - list[i - 1]);
      }
      const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      if (avgMs > 0) updateBpm(60000 / avgMs);
    }
  };

  const toggleBeatAccent = (idx: number) => {
    setAccents((prev) => {
      const next = [...prev];
      const order: BeatMode[] = ['accent', 'normal', 'mute'];
      next[idx] = order[(order.indexOf(next[idx]) + 1) % order.length];
      return next;
    });
  };

  const beatDurationMs = Math.round((60 / bpm) * 1000);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Precision Studio Metronome"
        subtitle="Sample-accurate Web Audio lookahead scheduling (20–300 BPM), visual pendulum, subdivisions & count-in."
        badge="WEB AUDIO CLOCK"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Central BPM + Visual Pendulum */}
        <StudioCard glow className="lg:col-span-5 flex flex-col items-center justify-between">
          <div className="w-full flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-violet-400">
              {inCountIn ? 'COUNT-IN BAR' : `BAR #${barCount} • ${timeSigId}`}
            </span>
            <span className="text-xs text-slate-400 font-mono-num">Spacebar: Play / Pause</span>
          </div>

          {/* Visual Pendulum */}
          <div className="relative w-56 h-36 flex items-end justify-center my-2 overflow-hidden">
            <div className="absolute inset-x-4 bottom-0 h-24 rounded-t-full border-t border-x border-white/10 bg-black/20" />
            <div
              style={{
                transform: `rotate(${isPlaying ? (pendulumSide === 1 ? 26 : -26) : 0}deg)`,
                transitionDuration: `${Math.min(700, Math.max(120, beatDurationMs * 0.85))}ms`,
              }}
              className="origin-bottom w-1.5 h-32 rounded-full bg-gradient-to-t from-violet-600 to-cyan-400 transition-transform ease-in-out relative"
            >
              <div className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-cyan-300 shadow-lg shadow-cyan-400/60 border-2 border-white" />
            </div>
            <div className="absolute bottom-0 w-4 h-4 rounded-full bg-violet-500 border-2 border-white z-10" />
          </div>

          {/* Large Central BPM Display */}
          <div className="text-center my-2">
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => updateBpm(bpm - 1)}
                aria-label="Decrease BPM"
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <Minus className="w-4 h-4" />
              </button>
              <div>
                <input
                  type="number"
                  aria-label="BPM Value"
                  min={20}
                  max={300}
                  value={bpmInput}
                  onChange={(e) => {
                    setBpmInput(e.target.value);
                    const n = Number(e.target.value);
                    if (!Number.isNaN(n) && n >= 20 && n <= 300) setBpm(Math.round(n));
                  }}
                  onBlur={() => updateBpm(Number(bpmInput) || bpm)}
                  className="w-32 text-center text-5xl font-extrabold font-mono-num bg-transparent focus:outline-none text-white"
                />
                <div className="text-xs font-bold uppercase tracking-widest text-cyan-400">BPM</div>
              </div>
              <button
                type="button"
                onClick={() => updateBpm(bpm + 1)}
                aria-label="Increase BPM"
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <input
              type="range"
              min={20}
              max={300}
              value={bpm}
              onChange={(e) => updateBpm(Number(e.target.value))}
              className="studio-slider w-64 mt-4"
            />
          </div>

          {/* Transport + Tap Tempo */}
          <div className="w-full flex flex-wrap items-center justify-center gap-2.5 mt-4">
            <button
              type="button"
              onClick={() => (isPlaying ? stopMetronome() : void startMetronome())}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm text-white shadow-lg ${
                isPlaying ? 'bg-amber-600 hover:bg-amber-500' : 'bg-gradient-to-r from-violet-600 to-cyan-500'
              }`}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{isPlaying ? 'Pause' : 'Start'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={handleTapTempo}
              className="px-4 py-2.5 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/40 text-violet-200 text-sm font-bold active:scale-95 transition-transform"
            >
              Tap Tempo
            </button>
          </div>
        </StudioCard>

        {/* Controls & Beat Indicators */}
        <div className="lg:col-span-7 space-y-5">
          {/* Animated Beat Indicators & Accent Matrix */}
          <StudioCard>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold">Animated Beat Indicators & Accent Pattern</h3>
                <p className="text-xs text-slate-400">Click any beat pad to toggle Accent / Normal / Mute</p>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={countInEnabled}
                  onChange={(e) => setCountInEnabled(e.target.checked)}
                  className="accent-violet-500 w-4 h-4"
                />
                <span>1-Bar Count-in</span>
              </label>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2.5">
              {accents.map((mode, idx) => {
                const isActive = isPlaying && currentBeat === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleBeatAccent(idx)}
                    className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                      isActive
                        ? 'bg-gradient-to-b from-cyan-400 to-violet-600 text-white border-white scale-105 shadow-lg shadow-cyan-500/30'
                        : mode === 'accent'
                          ? 'bg-violet-500/20 border-violet-400/50 text-violet-200'
                          : mode === 'mute'
                            ? 'bg-black/30 border-white/5 text-slate-500 opacity-50'
                            : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    <span className="text-lg font-extrabold font-mono-num">{idx + 1}</span>
                    <span className="text-[10px] uppercase font-bold">
                      {mode === 'accent' ? 'Accent' : mode === 'mute' ? 'Mute' : 'Beat'}
                    </span>
                  </button>
                );
              })}
            </div>
          </StudioCard>

          <StudioCard className="space-y-4">
            {/* Time Signatures */}
            <div>
              <div className="text-xs font-semibold text-slate-400 mb-2">Time Signature</div>
              <div className="flex flex-wrap gap-2">
                {TIME_SIGNATURES.map((sig) => (
                  <button
                    key={sig.id}
                    type="button"
                    onClick={() => handleSelectTimeSig(sig.id)}
                    className={`px-3.5 py-2 rounded-xl text-sm font-mono-num font-bold border transition-all ${
                      timeSigId === sig.id
                        ? 'bg-violet-600/30 border-violet-400 text-white'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {sig.id}
                  </button>
                ))}
              </div>
            </div>

            {/* Subdivisions */}
            <div>
              <div className="text-xs font-semibold text-slate-400 mb-2">Note Subdivision</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SUBDIVISIONS.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSubdivisionId(sub.id)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                      subdivisionId === sub.id
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sound & Volume */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <div className="text-xs font-semibold text-slate-400 mb-2">Click Sound</div>
                <select
                  value={clickSound}
                  onChange={(e) => setClickSound(e.target.value as MetronomeSoundType)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm font-semibold"
                >
                  {CLICK_SOUNDS.map((s) => (
                    <option key={s.id} value={s.id} className="bg-slate-900">
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-400 mb-2">
                  <span className="flex items-center gap-1">
                    <Volume2 className="w-3.5 h-3.5" /> Click Volume
                  </span>
                  <span className="font-mono-num text-white">{Math.round(volume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="studio-slider w-full mt-2"
                />
              </div>
            </div>

            {/* Tempo Presets */}
            <div className="pt-2 border-t border-white/10">
              <div className="text-xs font-semibold text-slate-400 mb-2">Tempo Presets</div>
              <div className="flex flex-wrap gap-2">
                {TEMPO_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => updateBpm(p.bpm)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                      bpm === p.bpm
                        ? 'bg-violet-500/25 border-violet-400 text-white font-bold'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {p.label} ({p.bpm})
                  </button>
                ))}
              </div>
            </div>
          </StudioCard>
        </div>
      </div>
    </div>
  );
};
