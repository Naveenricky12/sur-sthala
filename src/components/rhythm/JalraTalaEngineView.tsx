import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Plus, RotateCcw, Sparkles, Square, Trash2, Volume2 } from 'lucide-react';
import { audioEngine, type JalraSoundType } from '../../audio/audioEngine';
import { BUILTIN_TALAS, type BeatAccent, type TalaDefinition } from '../../data/talas';
import { useStudio } from '../../storage/studioStore';
import { PageHeader, StudioCard } from '../common/StudioCard';

interface JalraTalaViewProps {
  mode: 'jalra' | 'tala';
}

const SOUND_OPTIONS: { id: JalraSoundType; label: string; desc: string }[] = [
  { id: 'brass', label: 'Temple Brass Jalra', desc: 'Warm resonant bronze pair' },
  { id: 'manjira', label: 'Bright Manjira', desc: 'High shimmering hand cymbals' },
  { id: 'bell', label: 'Kanjira / Temple Bell', desc: 'Deep sustained harmonic chime' },
  { id: 'kartal', label: 'Crisp Kartal', desc: 'Percussive wooden clack + jingle' },
];

const ACCENT_CYCLE: BeatAccent[] = ['sam', 'strong', 'medium', 'weak', 'khali'];

export const JalraTalaEngineView: React.FC<JalraTalaViewProps> = ({ mode }) => {
  const { state, addCustomTala, deleteCustomTala, logPracticeSession } = useStudio();
  const allTalas = useMemo(() => [...BUILTIN_TALAS, ...state.customTalas], [state.customTalas]);

  const [selectedTalaId, setSelectedTalaId] = useState<string>('adi');
  const [customPattern, setCustomPattern] = useState<BeatAccent[] | null>(null);
  const [bpm, setBpm] = useState(80);
  const [subdivision, setSubdivision] = useState<1 | 2 | 3 | 4>(1);
  const [soundType, setSoundType] = useState<JalraSoundType>(mode === 'jalra' ? 'manjira' : 'brass');
  const [volume, setVolume] = useState(0.8);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [currentSub, setCurrentSub] = useState(0);
  const [cycleCount, setCycleCount] = useState(1);
  const [padFlash, setPadFlash] = useState<string | null>(null);

  // Custom Tala creation modal/drawer
  const [showCreator, setShowCreator] = useState(false);
  const [newTalaName, setNewTalaName] = useState('My 6-Beat Groove');
  const [newTalaBeats, setNewTalaBeats] = useState(6);
  const [newTalaStructure, setNewTalaStructure] = useState('2 + 2 + 2');

  const activeTala = useMemo(
    () => allTalas.find((t) => t.id === selectedTalaId) ?? allTalas[0],
    [allTalas, selectedTalaId],
  );

  const effectivePattern = useMemo(
    () => customPattern ?? activeTala.pattern,
    [customPattern, activeTala],
  );

  // Refs for precision Web Audio scheduler
  const playingRef = useRef(false);
  const bpmRef = useRef(bpm);
  const subRef = useRef(subdivision);
  const soundRef = useRef(soundType);
  const volumeRef = useRef(volume);
  const patternRef = useRef(effectivePattern);

  useEffect(() => {
    bpmRef.current = bpm;
    subRef.current = subdivision;
    soundRef.current = soundType;
    volumeRef.current = volume;
    patternRef.current = effectivePattern;
  }, [bpm, subdivision, soundType, volume, effectivePattern]);

  const nextNoteTimeRef = useRef(0);
  const stepIndexRef = useRef(0);
  const schedulerIdRef = useRef<number | null>(null);
  const startSessionTimeRef = useRef<number | null>(null);

  const stopScheduler = useCallback(() => {
    playingRef.current = false;
    setIsPlaying(false);
    if (schedulerIdRef.current !== null) {
      window.clearInterval(schedulerIdRef.current);
      schedulerIdRef.current = null;
    }
    if (startSessionTimeRef.current) {
      const elapsedMin = Math.round((Date.now() - startSessionTimeRef.current) / 60000);
      if (elapsedMin >= 1) {
        logPracticeSession({
          module: mode === 'jalra' ? 'Jalra' : 'Tala Studio',
          durationMinutes: elapsedMin,
          notes: `${activeTala.name} at ${bpmRef.current} BPM`,
          rhythmAccuracy: 95,
        });
      }
      startSessionTimeRef.current = null;
    }
    audioEngine.setTransport({
      source: 'none',
      title: 'Studio Ready',
      subtitle: 'Select an instrument, drone, or rhythm to begin',
      route: '/',
      isPlaying: false,
    });
  }, [activeTala.name, logPracticeSession, mode]);

  useEffect(() => {
    const unregister = audioEngine.registerStopHandler('tala', () => {
      stopScheduler();
    });
    return () => {
      unregister();
      if (schedulerIdRef.current !== null) {
        window.clearInterval(schedulerIdRef.current);
      }
    };
  }, [stopScheduler]);

  const startScheduler = useCallback(() => {
    const ctx = audioEngine.ensureContextSync();
    playingRef.current = true;
    setIsPlaying(true);
    startSessionTimeRef.current = Date.now();
    nextNoteTimeRef.current = ctx.currentTime + 0.04;

    audioEngine.setTransport({
      source: 'tala',
      title: `${mode === 'jalra' ? 'Jalra' : 'Tala Studio'} • ${activeTala.name}`,
      subtitle: `${bpmRef.current} BPM • ${activeTala.beats} Beats (${subRef.current}x sub)`,
      route: mode === 'jalra' ? '/tools/jalra' : '/tools/tala',
      isPlaying: true,
    });

    const tick = () => {
      if (!playingRef.current) return;
      const lookahead = 0.12;
      while (nextNoteTimeRef.current < ctx.currentTime + lookahead) {
        const pat = patternRef.current;
        const sub = subRef.current;
        const totalSteps = pat.length * sub;
        const step = stepIndexRef.current % totalSteps;
        const beatIdx = Math.floor(step / sub);
        const subIdx = step % sub;
        const cycleNum = Math.floor(stepIndexRef.current / totalSteps) + 1;

        const accent: BeatAccent = subIdx === 0 ? pat[beatIdx] : 'weak';
        const hitVol = subIdx === 0 ? volumeRef.current : volumeRef.current * 0.42;
        void audioEngine.playJalraHit(soundRef.current, accent, nextNoteTimeRef.current, hitVol);

        const delayMs = Math.max(0, (nextNoteTimeRef.current - ctx.currentTime) * 1000);
        window.setTimeout(() => {
          if (!playingRef.current) return;
          setCurrentBeat(beatIdx);
          setCurrentSub(subIdx);
          setCycleCount(cycleNum);
        }, delayMs);

        const secondsPerStep = 60 / bpmRef.current / sub;
        nextNoteTimeRef.current += secondsPerStep;
        stepIndexRef.current += 1;
      }
    };

    schedulerIdRef.current = window.setInterval(tick, 25);
  }, [activeTala.beats, activeTala.name, mode]);

  const handleReset = () => {
    stopScheduler();
    stepIndexRef.current = 0;
    setCurrentBeat(0);
    setCurrentSub(0);
    setCycleCount(1);
  };

  const handleSelectTala = (talaId: string) => {
    setSelectedTalaId(talaId);
    setCustomPattern(null);
    stepIndexRef.current = 0;
    setCurrentBeat(0);
    setCycleCount(1);
  };

  const cycleBeatAccent = (idx: number) => {
    const base = [...effectivePattern];
    const currentIdx = ACCENT_CYCLE.indexOf(base[idx]);
    base[idx] = ACCENT_CYCLE[(currentIdx + 1) % ACCENT_CYCLE.length];
    setCustomPattern(base);
  };

  const triggerManualPad = (accent: BeatAccent, label: string, overrideSound?: JalraSoundType) => {
    void audioEngine.playJalraHit(overrideSound ?? soundType, accent, undefined, volume);
    setPadFlash(label);
    window.setTimeout(() => setPadFlash(null), 160);
  };

  const handleCreateCustomTala = (e: React.FormEvent) => {
    e.preventDefault();
    const beats = Math.max(2, Math.min(16, newTalaBeats));
    const pattern: BeatAccent[] = Array.from({ length: beats }, (_, i) =>
      i === 0 ? 'sam' : i % 2 === 0 ? 'medium' : 'weak',
    );
    const created: TalaDefinition = {
      id: `custom-${Date.now()}`,
      name: newTalaName.trim() || `Custom ${beats}-Beat`,
      tradition: 'Custom',
      beats,
      structureLabel: newTalaStructure.trim() || `${beats} Beats`,
      angas: `Custom ${beats}-beat cycle`,
      pattern,
      beatLabels: pattern.map((_, i) => (i === 0 ? 'Sam' : `Beat ${i + 1}`)),
      description: 'User-designed custom tala cycle.',
    };
    addCustomTala(created);
    handleSelectTala(created.id);
    setShowCreator(false);
  };

  // Circle geometry for Circular Tala Visualization
  const radius = 122;
  const center = 160;

  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === 'jalra' ? 'Jalra Percussion Studio' : 'Indian Tala & Rhythm Studio'}
        subtitle={
          mode === 'jalra'
            ? 'Authentic bronze Jalra, Manjira, Temple Bell & Kartal percussion pads paired with programmable Tala accompaniment.'
            : 'Circular Tala cycle visualization with Adi, Rupaka, Misra Chapu, Khanda Chapu, subdivisions & custom Tala builder.'
        }
        badge={mode === 'jalra' ? 'JALRA ENGINE' : 'TALA STUDIO'}
        actions={
          <button
            type="button"
            onClick={() => setShowCreator((s) => !s)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold"
          >
            <Plus className="w-4 h-4 text-cyan-400" />
            <span>Create Custom Tala</span>
          </button>
        }
      />

      {showCreator && (
        <StudioCard glow>
          <form onSubmit={handleCreateCustomTala} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Tala Name</label>
              <input
                type="text"
                value={newTalaName}
                onChange={(e) => setNewTalaName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Total Beats (2–16)</label>
              <input
                type="number"
                min={2}
                max={16}
                value={newTalaBeats}
                onChange={(e) => setNewTalaBeats(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Structure Label</label>
              <input
                type="text"
                value={newTalaStructure}
                onChange={(e) => setNewTalaStructure(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-sm font-bold"
            >
              Save Tala
            </button>
          </form>
        </StudioCard>
      )}

      {/* Jalra Interactive Pad Strip (highlighted on Jalra mode, also accessible in Tala Studio) */}
      <StudioCard glow={mode === 'jalra'}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <h3 className="text-base font-bold">Interactive Jalra & Cymbal Performance Pads</h3>
          </div>
          <span className="text-xs text-slate-400">Tap any pad to audition cymbal timbre & dynamic accents</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Sam Strike (Heavy)', accent: 'sam' as BeatAccent, sound: soundType, color: 'from-violet-600/30 to-cyan-500/20 border-violet-400/50' },
            { label: 'Clap / Tali Accent', accent: 'strong' as BeatAccent, sound: soundType, color: 'from-cyan-600/25 to-blue-500/15 border-cyan-400/40' },
            { label: 'Soft Tap (Damp)', accent: 'weak' as BeatAccent, sound: soundType, color: 'from-slate-600/25 to-slate-800/25 border-white/15' },
            { label: 'Bright Manjira', accent: 'sam' as BeatAccent, sound: 'manjira' as JalraSoundType, color: 'from-amber-500/25 to-orange-500/15 border-amber-400/40' },
            { label: 'Temple Bell Chime', accent: 'sam' as BeatAccent, sound: 'bell' as JalraSoundType, color: 'from-emerald-500/25 to-teal-500/15 border-emerald-400/40' },
          ].map((pad) => (
            <button
              key={pad.label}
              type="button"
              onPointerDown={() => triggerManualPad(pad.accent, pad.label, pad.sound)}
              className={`p-4 rounded-xl bg-gradient-to-br ${pad.color} border text-left transition-transform active:scale-95 ${
                padFlash === pad.label ? 'ring-2 ring-cyan-300 scale-[0.98]' : ''
              }`}
            >
              <div className="text-xs font-bold">{pad.label}</div>
              <div className="text-[11px] text-slate-400 mt-1 capitalize">{pad.sound}</div>
            </button>
          ))}
        </div>
      </StudioCard>

      {/* Main Studio Grid: Circular Tala Visualizer + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Circular Tala Visualization */}
        <StudioCard glow className="lg:col-span-6 flex flex-col items-center justify-between">
          <div className="w-full flex items-center justify-between mb-2">
            <div>
              <h3 className="text-lg font-bold">{activeTala.name}</h3>
              <p className="text-xs text-slate-400">{activeTala.angas}</p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-mono-num bg-violet-500/15 text-violet-300 border border-violet-500/30">
              Cycle #{cycleCount}
            </span>
          </div>

          <div className="relative my-2 flex items-center justify-center">
            <svg width={320} height={320} viewBox="0 0 320 320" className="overflow-visible">
              {/* Outer orbital ring */}
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="rgba(139, 92, 246, 0.22)"
                strokeWidth="3"
              />
              {/* Animated inner pulse ring */}
              <circle
                cx={center}
                cy={center}
                r={radius - 32}
                fill="rgba(15, 17, 30, 0.45)"
                stroke={isPlaying && currentBeat === 0 ? '#22d3ee' : 'rgba(255,255,255,0.08)'}
                strokeWidth={isPlaying && currentBeat === 0 ? '3' : '1.5'}
              />

              {/* Beat nodes around the circle */}
              {effectivePattern.map((accent, idx) => {
                const angle = (idx / effectivePattern.length) * Math.PI * 2 - Math.PI / 2;
                const x = center + Math.cos(angle) * radius;
                const y = center + Math.sin(angle) * radius;
                const isActive = isPlaying && currentBeat === idx;
                const nodeRadius = accent === 'sam' ? 21 : accent === 'strong' ? 17 : 14;

                const fillColor = isActive
                  ? '#22d3ee'
                  : accent === 'sam'
                    ? '#8b5cf6'
                    : accent === 'strong'
                      ? '#6366f1'
                      : accent === 'khali'
                        ? '#f59e0b'
                        : '#334155';

                return (
                  <g
                    key={idx}
                    onClick={() => {
                      void audioEngine.playJalraHit(soundType, accent, undefined, volume);
                      setCurrentBeat(idx);
                    }}
                    className="cursor-pointer"
                  >
                    {isActive && (
                      <circle cx={x} cy={y} r={nodeRadius + 9} fill="rgba(34, 211, 238, 0.22)" />
                    )}
                    <circle
                      cx={x}
                      cy={y}
                      r={nodeRadius}
                      fill={fillColor}
                      stroke={isActive ? '#ffffff' : 'rgba(255,255,255,0.25)'}
                      strokeWidth={isActive ? 2.5 : 1.5}
                    />
                    <text
                      x={x}
                      y={y + 4}
                      textAnchor="middle"
                      fill={isActive ? '#090b13' : '#ffffff'}
                      fontSize={accent === 'sam' ? 13 : 11}
                      fontWeight="bold"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {idx + 1}
                    </text>
                  </g>
                );
              })}

              {/* Center readout */}
              <text x={center} y={center - 14} textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="600">
                BEAT
              </text>
              <text
                x={center}
                y={center + 20}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="38"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                {currentBeat + 1}
              </text>
              <text x={center} y={center + 40} textAnchor="middle" fill="#22d3ee" fontSize="11" fontWeight="700">
                {activeTala.beatLabels[currentBeat] ?? effectivePattern[currentBeat].toUpperCase()}
              </text>
            </svg>
          </div>

          {/* Status Metrics Bar */}
          <div className="w-full grid grid-cols-3 sm:grid-cols-6 gap-2 pt-3 border-t border-white/10 text-center">
            <div className="p-2 rounded-lg bg-white/5">
              <div className="text-[10px] text-slate-400">BEAT</div>
              <div className="text-sm font-bold font-mono-num">
                {currentBeat + 1}/{effectivePattern.length}
              </div>
            </div>
            <div className="p-2 rounded-lg bg-white/5">
              <div className="text-[10px] text-slate-400">CYCLE</div>
              <div className="text-sm font-bold font-mono-num">{cycleCount}</div>
            </div>
            <div className="p-2 rounded-lg bg-white/5">
              <div className="text-[10px] text-slate-400">TOTAL</div>
              <div className="text-sm font-bold font-mono-num">{effectivePattern.length}</div>
            </div>
            <div className="p-2 rounded-lg bg-white/5">
              <div className="text-[10px] text-slate-400">TEMPO</div>
              <div className="text-sm font-bold font-mono-num">{bpm}</div>
            </div>
            <div className="p-2 rounded-lg bg-white/5">
              <div className="text-[10px] text-slate-400">SUBDIV</div>
              <div className="text-sm font-bold font-mono-num">
                {subdivision}x ({currentSub + 1})
              </div>
            </div>
            <div className="p-2 rounded-lg bg-white/5">
              <div className="text-[10px] text-slate-400">WEIGHT</div>
              <div className="text-xs font-bold uppercase text-cyan-300">{effectivePattern[currentBeat]}</div>
            </div>
          </div>
        </StudioCard>

        {/* Tala Controls, Selection & Custom Beat Pattern Editor */}
        <div className="lg:col-span-6 space-y-5">
          <StudioCard>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold">Select Tala Cycle</h3>
              <span className="text-xs text-slate-400">{activeTala.structureLabel}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {allTalas.map((tala) => {
                const selected = tala.id === activeTala.id;
                return (
                  <div
                    key={tala.id}
                    onClick={() => handleSelectTala(tala.id)}
                    className={`relative p-3 rounded-xl border cursor-pointer transition-all ${
                      selected
                        ? 'bg-gradient-to-br from-violet-600/25 to-cyan-500/15 border-violet-400/50'
                        : 'bg-white/5 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {tala.tradition === 'Custom' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteCustomTala(tala.id);
                        }}
                        className="absolute top-2 right-2 text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <div className="text-sm font-bold truncate pr-4">{tala.name}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {tala.beats} Beats • {tala.tradition}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-slate-400 mt-3">{activeTala.description}</p>
          </StudioCard>

          <StudioCard className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => (isPlaying ? stopScheduler() : void startScheduler())}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-white shadow-lg transition-all ${
                  isPlaying
                    ? 'bg-amber-600 hover:bg-amber-500'
                    : 'bg-gradient-to-r from-violet-600 to-cyan-500 hover:opacity-95'
                }`}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{isPlaying ? 'Pause' : 'Start Cycle'}</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-semibold"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Stop</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  stepIndexRef.current = 0;
                  setCurrentBeat(0);
                  setCycleCount(1);
                }}
                className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Sam</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-400">Tempo (BPM)</span>
                  <span className="font-mono-num font-bold text-cyan-300">{bpm} BPM</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={220}
                  value={bpm}
                  onChange={(e) => setBpm(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Volume2 className="w-3.5 h-3.5" /> Jalra Volume
                  </span>
                  <span className="font-mono-num font-bold">{Math.round(volume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </div>
            </div>

            {/* Subdivisions & Cymbal Variations */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <div className="text-xs text-slate-400 mb-2">Beat Subdivision (Nadai / Gati)</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { v: 1 as const, label: '1x' },
                    { v: 2 as const, label: '2x' },
                    { v: 3 as const, label: '3x Tisra' },
                    { v: 4 as const, label: '4x Chatus' },
                  ].map((s) => (
                    <button
                      key={s.v}
                      type="button"
                      onClick={() => setSubdivision(s.v)}
                      className={`py-1.5 px-2 rounded-lg text-xs font-bold border ${
                        subdivision === s.v
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                          : 'bg-white/5 border-white/10 text-slate-400'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400 mb-2">Cymbal / Jalra Timbre</div>
                <select
                  value={soundType}
                  onChange={(e) => setSoundType(e.target.value as JalraSoundType)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-xs font-semibold"
                >
                  {SOUND_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-slate-900">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Custom Beat Accent Editor */}
            <div className="pt-3 border-t border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400">
                  Interactive Beat Pattern (Click beat to change accent or listen)
                </span>
                {customPattern && (
                  <button
                    type="button"
                    onClick={() => setCustomPattern(null)}
                    className="text-[11px] text-violet-400 hover:underline"
                  >
                    Restore default
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {effectivePattern.map((accent, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      cycleBeatAccent(idx);
                      void audioEngine.playJalraHit(soundType, accent, undefined, volume);
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs font-mono-num transition-all ${
                      isPlaying && currentBeat === idx ? 'ring-2 ring-cyan-400 scale-105' : ''
                    } ${
                      accent === 'sam'
                        ? 'bg-violet-600/30 border-violet-400 text-white font-bold'
                        : accent === 'strong'
                          ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                          : accent === 'khali'
                            ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                            : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    {idx + 1}: {accent.toUpperCase()}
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
