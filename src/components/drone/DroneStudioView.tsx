import React, { useEffect, useState } from 'react';
import { Pause, Play, Sparkles, Volume2, Waves, Wind } from 'lucide-react';
import { audioEngine, type TanpuraTimbre } from '../../audio/audioEngine';
import { useStudio } from '../../storage/studioStore';
import { NOTE_NAMES, SHRUTI_PRESETS, midiToFrequency } from '../../utils/musicTheory';
import { PageHeader, StudioCard } from '../common/StudioCard';

interface DroneStudioViewProps {
  initialMode: 'tanpura' | 'shruti';
}

const TIMBRES: { id: TanpuraTimbre; label: string; desc: string }[] = [
  { id: 'classic', label: 'Classic Miraj Tanpura', desc: 'Balanced jawari overtone shimmer' },
  { id: 'concert-bass', label: 'Concert Bass Tanpura', desc: 'Deep warm lower-octave resonance' },
  { id: 'temple-reed', label: 'Bright Temple Drone', desc: 'Crisp upper harmonic presence' },
  { id: 'warm-harmonium', label: 'Warm Shruti Reed', desc: 'Smooth continuous bellows texture' },
];

export const DroneStudioView: React.FC<DroneStudioViewProps> = ({ initialMode }) => {
  const { state, setTonicPitchClass } = useStudio();
  const [mode, setMode] = useState<'tanpura' | 'shruti'>(initialMode);
  const [fifthType, setFifthType] = useState<'Pa' | 'Ma' | 'Ni'>('Pa');
  const [octaveOffset, setOctaveOffset] = useState(0);
  const [timbre, setTimbre] = useState<TanpuraTimbre>(initialMode === 'shruti' ? 'warm-harmonium' : 'classic');
  const [volume, setVolume] = useState(0.6);
  const [cycleSpeed, setCycleSpeed] = useState(1.0);
  const [isPlaying, setIsPlaying] = useState(audioEngine.isDronePlaying() && audioEngine.getDroneMode() === initialMode);
  const [activeString, setActiveString] = useState<number | null>(null);

  useEffect(() => {
    const unsubPluck = audioEngine.subscribeStringPluck((idx) => {
      setActiveString(idx);
    });
    const unsubTransport = audioEngine.subscribeTransport((t) => {
      setIsPlaying(t.isPlaying && (t.source === 'tanpura' || t.source === 'shruti'));
    });
    return () => {
      unsubPluck();
      unsubTransport();
    };
  }, []);

  useEffect(() => {
    audioEngine.updateDroneConfig({
      tonicPitchClass: state.tonicPitchClass,
      a4Hz: state.a4Hz,
      fifthType,
      octaveOffset,
      timbre,
      volume,
      cycleSpeed,
    });
  }, [state.tonicPitchClass, state.a4Hz, fifthType, octaveOffset, timbre, volume, cycleSpeed]);

  const toggleDrone = () => {
    if (isPlaying) {
      audioEngine.stopDrone();
    } else {
      void audioEngine.startDrone({
        mode,
        tonicPitchClass: state.tonicPitchClass,
        a4Hz: state.a4Hz,
        fifthType,
        octaveOffset,
        timbre,
        volume,
        cycleSpeed,
      });
    }
  };

  const switchMode = (nextMode: 'tanpura' | 'shruti') => {
    setMode(nextMode);
    if (isPlaying) {
      void audioEngine.startDrone({
        mode: nextMode,
        tonicPitchClass: state.tonicPitchClass,
        a4Hz: state.a4Hz,
        fifthType,
        octaveOffset,
        timbre,
        volume,
        cycleSpeed,
      });
    }
  };

  const baseSaMidi = 48 + state.tonicPitchClass + octaveOffset * 12;
  const fifthSemitones = fifthType === 'Pa' ? 7 : fifthType === 'Ma' ? 5 : 11;
  const strings = [
    { label: fifthType, sub: 'String 1', midi: baseSaMidi + fifthSemitones },
    { label: "Sa'", sub: 'String 2 (Joda)', midi: baseSaMidi + 12 },
    { label: "Sa'", sub: 'String 3 (Joda)', midi: baseSaMidi + 12 },
    { label: 'Sa', sub: 'String 4 (Kharaj)', midi: baseSaMidi },
  ];

  const tonicNote = NOTE_NAMES[state.tonicPitchClass];
  const saFreq = midiToFrequency(baseSaMidi, state.a4Hz);

  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === 'tanpura' ? 'Concert Tanpura Studio' : 'Digital Shruti Box'}
        subtitle="Continuous Indian classical drone with adjustable Shruti, Male/Female vocal pitch presets & animated strings."
        badge={mode === 'tanpura' ? '4-STRING TANPURA' : 'SHRUTI REED'}
        actions={
          <div className="flex rounded-xl bg-white/5 border border-white/10 p-1">
            <button
              type="button"
              onClick={() => switchMode('tanpura')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                mode === 'tanpura' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Waves className="w-3.5 h-3.5" />
              <span>Tanpura</span>
            </button>
            <button
              type="button"
              onClick={() => switchMode('shruti')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                mode === 'shruti' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Wind className="w-3.5 h-3.5" />
              <span>Shruti Box</span>
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Visual Animated Strings / Shruti Bellows */}
        <StudioCard glow className="lg:col-span-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-violet-400">Active Tonic (Sa)</div>
              <div className="text-3xl font-extrabold mt-0.5">
                {tonicNote} <span className="text-sm font-mono-num text-cyan-400">({saFreq.toFixed(1)} Hz)</span>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleDrone}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm text-white shadow-lg transition-all ${
                isPlaying
                  ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-500/25'
                  : 'bg-gradient-to-r from-violet-600 to-cyan-500 shadow-violet-500/30'
              }`}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{isPlaying ? 'Stop Drone' : 'Play Drone'}</span>
            </button>
          </div>

          {/* Animated Strings Display */}
          <div className="relative h-64 rounded-2xl bg-gradient-to-b from-[#131024] to-[#090b12] border border-violet-500/25 p-5 flex justify-around items-stretch overflow-hidden">
            {strings.map((str, idx) => {
              const vibrating = isPlaying && (mode === 'shruti' || activeString === idx);
              return (
                <div key={idx} className="flex flex-col items-center justify-between h-full z-10">
                  <span className="px-2 py-0.5 rounded bg-white/10 text-[11px] font-bold text-cyan-300">
                    {str.label}
                  </span>

                  <div className="relative flex-1 w-6 flex items-center justify-center my-2">
                    <div
                      className={`w-[3px] h-full rounded-full transition-all duration-150 ${
                        vibrating
                          ? 'bg-gradient-to-b from-amber-300 via-cyan-300 to-violet-400 shadow-[0_0_16px_rgba(34,211,238,0.85)] scale-x-150 animate-pulse'
                          : 'bg-slate-600/70'
                      }`}
                    />
                  </div>

                  <span className="text-[10px] font-mono-num text-slate-400">{str.sub}</span>
                </div>
              );
            })}
          </div>

          {/* Male / Female Vocal Pitch Presets */}
          <div className="mt-4 pt-4 border-t border-white/10">
            <div className="text-xs font-semibold text-slate-400 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Vocal Range Quick Presets</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setTonicPitchClass(1); // C#
                  setOctaveOffset(0);
                }}
                className="p-2.5 rounded-xl bg-white/5 hover:bg-violet-500/20 border border-white/10 text-left"
              >
                <div className="text-xs font-bold">Male Concert (C# / 1.5 Katta)</div>
                <div className="text-[11px] text-slate-400">Rich chest-register anchor</div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTonicPitchClass(7); // G
                  setOctaveOffset(0);
                }}
                className="p-2.5 rounded-xl bg-white/5 hover:bg-cyan-500/20 border border-white/10 text-left"
              >
                <div className="text-xs font-bold">Female Concert (G / 5 Katta)</div>
                <div className="text-[11px] text-slate-400">Bright classical vocal range</div>
              </button>
            </div>
          </div>
        </StudioCard>

        {/* Shruti Grid & Fine Controls */}
        <div className="lg:col-span-7 space-y-5">
          <StudioCard>
            <h3 className="text-base font-bold mb-3">Select Shruti (Tonic / Sa)</h3>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {SHRUTI_PRESETS.map((preset) => {
                const active = state.tonicPitchClass === preset.pitchClass;
                return (
                  <button
                    key={preset.pitchClass}
                    type="button"
                    onClick={() => setTonicPitchClass(preset.pitchClass)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-gradient-to-br from-violet-600/30 to-cyan-500/20 border-cyan-400 text-white'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="text-sm font-bold">{preset.western}</div>
                    <div className="text-[10px] text-slate-400">{preset.katta} Katta</div>
                  </button>
                );
              })}
            </div>
          </StudioCard>

          <StudioCard className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-semibold text-slate-400 mb-2">1st String Pitch (Pancham / Madhyam)</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['Pa', 'Ma', 'Ni'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFifthType(f)}
                      className={`py-2 rounded-xl text-xs font-bold border ${
                        fifthType === f
                          ? 'bg-violet-600/30 border-violet-400 text-white'
                          : 'bg-white/5 border-white/10 text-slate-400'
                      }`}
                    >
                      {f} ({f === 'Pa' ? '5th' : f === 'Ma' ? '4th' : '7th'})
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-400 mb-2">Register (Octave Shift)</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { o: -1, label: 'Low (-1)' },
                    { o: 0, label: 'Std (0)' },
                    { o: 1, label: 'High (+1)' },
                  ].map((item) => (
                    <button
                      key={item.o}
                      type="button"
                      onClick={() => setOctaveOffset(item.o)}
                      className={`py-2 rounded-xl text-xs font-bold border ${
                        octaveOffset === item.o
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                          : 'bg-white/5 border-white/10 text-slate-400'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Sound Variations */}
            <div>
              <div className="text-xs font-semibold text-slate-400 mb-2">Sound Variation / Timbre</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {TIMBRES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTimbre(t.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      timbre === t.id
                        ? 'bg-violet-600/25 border-violet-400 text-white'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-bold">{t.label}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{t.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Volume2 className="w-3.5 h-3.5" /> Drone Volume
                  </span>
                  <span className="font-mono-num font-bold">{Math.round(volume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.02}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </div>

              {mode === 'tanpura' && (
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-400">Pluck Cycle Speed</span>
                    <span className="font-mono-num font-bold">{cycleSpeed.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.6}
                    max={1.6}
                    step={0.1}
                    value={cycleSpeed}
                    onChange={(e) => setCycleSpeed(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>
              )}
            </div>
          </StudioCard>
        </div>
      </div>
    </div>
  );
};
