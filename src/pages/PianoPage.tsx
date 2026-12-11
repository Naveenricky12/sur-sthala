import React, { useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { useStudio } from '../storage/studioStore';
import { CHORD_TYPES, NOTE_NAMES, WESTERN_SCALES } from '../utils/musicTheory';
import { PageHeader, StudioCard } from '../components/common/StudioCard';
import { InteractivePiano } from '../components/piano/InteractivePiano';

export const PianoPage: React.FC = () => {
  const { state } = useStudio();
  const [startOctave, setStartOctave] = useState(2);
  const [octaves, setOctaves] = useState(4);
  const [showWestern, setShowWestern] = useState(true);
  const [showSwara, setShowSwara] = useState(true);
  const [sustain, setSustain] = useState(false);
  const [scaleId, setScaleId] = useState<string>('none');
  const [scaleRoot, setScaleRoot] = useState<number>(state.tonicPitchClass);
  const [lastPlayedMidi, setLastPlayedMidi] = useState<number | null>(null);
  const [activeChordMidis, setActiveChordMidis] = useState<number[]>([]);
  const [pianoVolume, setPianoVolume] = useState(audioEngine.getMasterVolume());

  const highlightedPitchClasses = useMemo(() => {
    if (scaleId === 'none') return [];
    const scale = WESTERN_SCALES.find((s) => s.id === scaleId);
    if (!scale) return [];
    return scale.intervals.map((i) => (scaleRoot + i) % 12);
  }, [scaleId, scaleRoot]);

  const playQuickChord = (chordId: string) => {
    const chord = CHORD_TYPES.find((c) => c.id === chordId);
    if (!chord) return;
    const rootMidi = 60 + scaleRoot;
    const midis = chord.intervals.map((iv) => rootMidi + iv);
    setActiveChordMidis(midis);
    void audioEngine.playChord(midis, 1.2, 'piano', state.a4Hz);
    window.setTimeout(() => setActiveChordMidis([]), 1000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Studio Grand Piano"
        subtitle="4+ octave realistic synthesized piano with mouse/touch glissando, computer keyboard input, scale guides & swara labels."
        badge="4-OCTAVE PIANO"
      />

      <StudioCard glow className="space-y-4">
        {/* Controls Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setStartOctave((o) => Math.max(1, o - 1))}
                className="px-2.5 py-1 rounded-lg text-xs font-bold hover:bg-white/10"
              >
                Oct -
              </button>
              <span className="px-2 text-xs font-mono-num font-bold">Start: C{startOctave}</span>
              <button
                type="button"
                onClick={() => setStartOctave((o) => Math.min(4, o + 1))}
                className="px-2.5 py-1 rounded-lg text-xs font-bold hover:bg-white/10"
              >
                Oct +
              </button>
            </div>

            <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-xl p-1">
              {[4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setOctaves(n)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                    octaves === n ? 'bg-violet-600 text-white' : 'text-slate-400'
                  }`}
                >
                  {n} Octaves
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSustain((s) => !s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                sustain ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200' : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              Sustain Pedal: {sustain ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs cursor-pointer">
              <input type="checkbox" checked={showWestern} onChange={(e) => setShowWestern(e.target.checked)} className="accent-violet-500" />
              <span>Western Names</span>
            </label>
            <label className="flex items-center gap-1.5 text-xs cursor-pointer">
              <input type="checkbox" checked={showSwara} onChange={(e) => setShowSwara(e.target.checked)} className="accent-cyan-500" />
              <span>Swara Labels</span>
            </label>

            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-slate-400" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={pianoVolume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setPianoVolume(v);
                  audioEngine.setMasterVolume(v);
                }}
                className="studio-slider w-20"
              />
            </div>
          </div>
        </div>

        {/* Scale Highlight & Chord Playback Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">Highlight Scale:</span>
            <select
              value={scaleRoot}
              onChange={(e) => setScaleRoot(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-xs font-bold"
            >
              {NOTE_NAMES.map((n, idx) => (
                <option key={n} value={idx} className="bg-slate-900">
                  Root: {n}
                </option>
              ))}
            </select>
            <select
              value={scaleId}
              onChange={(e) => setScaleId(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-xs font-bold"
            >
              <option value="none" className="bg-slate-900">
                No Scale Highlight
              </option>
              {WESTERN_SCALES.map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900">
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-400 mr-1">Play {NOTE_NAMES[scaleRoot]} Chord:</span>
            {['major', 'minor', 'dom7', 'maj7', 'sus4'].map((cid) => (
              <button
                key={cid}
                type="button"
                onClick={() => playQuickChord(cid)}
                className="px-2.5 py-1 rounded-lg bg-violet-500/15 hover:bg-violet-500/30 border border-violet-500/30 text-xs font-semibold"
              >
                {cid.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive 4+ Octave Piano */}
        <InteractivePiano
          startOctave={startOctave}
          octaves={octaves}
          voice="piano"
          highlightedPitchClasses={highlightedPitchClasses}
          rootPitchClass={scaleId !== 'none' ? scaleRoot : undefined}
          activeMidis={activeChordMidis}
          showWesternLabels={showWestern}
          showSwaraLabels={showSwara}
          enableKeyboard
          sustain={sustain}
          onNotePlay={(m) => setLastPlayedMidi(m)}
        />

        {lastPlayedMidi !== null && (
          <div className="text-xs text-slate-400 font-mono-num">
            Last note played: MIDI #{lastPlayedMidi} ({NOTE_NAMES[lastPlayedMidi % 12]}
            {Math.floor(lastPlayedMidi / 12) - 1})
          </div>
        )}
      </StudioCard>
    </div>
  );
};
