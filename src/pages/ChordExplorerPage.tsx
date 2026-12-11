import React, { useMemo, useState } from 'react';
import { Layers, Play, Plus, Trash2 } from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { useStudio } from '../storage/studioStore';
import {
  CHORD_TYPES,
  NOTE_NAMES,
  WESTERN_SCALES,
  invertChordMidis,
  midiToNoteName,
} from '../utils/musicTheory';
import { PageHeader, StudioCard } from '../components/common/StudioCard';
import { InteractivePiano } from '../components/piano/InteractivePiano';

interface ProgressionSlot {
  id: string;
  rootPc: number;
  chordId: string;
  inversion: number;
}

export const ChordExplorerPage: React.FC = () => {
  const { state } = useStudio();
  const [tab, setTab] = useState<'chords' | 'scales'>('chords');
  const [rootPc, setRootPc] = useState(0); // C
  const [selectedChordId, setSelectedChordId] = useState('major');
  const [inversion, setInversion] = useState(0);
  const [selectedScaleId, setSelectedScaleId] = useState('major');
  const [activeMidis, setActiveMidis] = useState<number[]>([]);

  const [progression, setProgression] = useState<ProgressionSlot[]>([
    { id: 'p1', rootPc: 0, chordId: 'major', inversion: 0 },
    { id: 'p2', rootPc: 7, chordId: 'major', inversion: 0 },
    { id: 'p3', rootPc: 9, chordId: 'minor', inversion: 0 },
    { id: 'p4', rootPc: 5, chordId: 'major', inversion: 0 },
  ]);
  const [activeProgIdx, setActiveProgIdx] = useState<number | null>(null);

  const selectedChord = useMemo(
    () => CHORD_TYPES.find((c) => c.id === selectedChordId) ?? CHORD_TYPES[0],
    [selectedChordId],
  );
  const selectedScale = useMemo(
    () => WESTERN_SCALES.find((s) => s.id === selectedScaleId) ?? WESTERN_SCALES[0],
    [selectedScaleId],
  );

  const chordMidis = useMemo(() => {
    const base = selectedChord.intervals.map((i) => 60 + rootPc + i);
    const maxInv = Math.max(0, base.length - 1);
    return invertChordMidis(base, Math.min(inversion, maxInv));
  }, [rootPc, selectedChord, inversion]);

  const scaleMidis = useMemo(() => {
    const list = selectedScale.intervals.map((i) => 60 + rootPc + i);
    return [...list, 60 + rootPc + 12];
  }, [rootPc, selectedScale]);

  const playActiveChord = (arpeggiate = false) => {
    setActiveMidis(chordMidis);
    void audioEngine.playChord(chordMidis, 1.2, 'piano', state.a4Hz, arpeggiate ? 180 : 20);
    window.setTimeout(() => setActiveMidis([]), 1200);
  };

  const playActiveScale = () => {
    const full = [...scaleMidis, ...[...scaleMidis].reverse().slice(1)];
    void audioEngine.playSequence(
      full,
      260,
      'piano',
      state.a4Hz,
      (_i, midi) => setActiveMidis([midi]),
      () => setActiveMidis([]),
    );
  };

  const addToProgression = () => {
    setProgression((prev) => [
      ...prev,
      {
        id: `slot-${Date.now()}`,
        rootPc,
        chordId: selectedChordId,
        inversion,
      },
    ]);
  };

  const playProgression = () => {
    if (progression.length === 0) return;
    progression.forEach((slot, idx) => {
      window.setTimeout(() => {
        const ch = CHORD_TYPES.find((c) => c.id === slot.chordId) ?? CHORD_TYPES[0];
        const midis = invertChordMidis(
          ch.intervals.map((iv) => 60 + slot.rootPc + iv),
          slot.inversion,
        );
        setActiveProgIdx(idx);
        setActiveMidis(midis);
        void audioEngine.playChord(midis, 0.95, 'rhodes', state.a4Hz, 24);
      }, idx * 1000);
    });
    window.setTimeout(() => {
      setActiveProgIdx(null);
      setActiveMidis([]);
    }, progression.length * 1000 + 200);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chord & Scale Explorer"
        subtitle="Inspect Western scales, chord formulas, inversions, piano key highlights & build playable chord progressions."
        badge="HARMONY LAB"
        actions={
          <div className="flex rounded-xl bg-white/5 border border-white/10 p-1">
            <button
              type="button"
              onClick={() => setTab('chords')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
                tab === 'chords' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Chords & Inversions
            </button>
            <button
              type="button"
              onClick={() => setTab('scales')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
                tab === 'scales' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Western Scales
            </button>
          </div>
        }
      />

      {/* Root Selector */}
      <StudioCard>
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Select Root Note</div>
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-2">
          {NOTE_NAMES.map((n, idx) => (
            <button
              key={n}
              type="button"
              onClick={() => setRootPc(idx)}
              className={`py-2 rounded-xl text-sm font-bold border transition-all ${
                rootPc === idx
                  ? 'bg-gradient-to-b from-violet-600 to-indigo-600 border-cyan-400 text-white shadow'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </StudioCard>

      {tab === 'chords' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <StudioCard className="lg:col-span-6 space-y-4">
            <h3 className="text-base font-bold">Chord Type</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CHORD_TYPES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedChordId(c.id);
                    setInversion(0);
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    selectedChordId === c.id
                      ? 'bg-violet-600/25 border-violet-400 text-white'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  <div className="text-sm font-bold">
                    {NOTE_NAMES[rootPc]}
                    {c.symbol}
                  </div>
                  <div className="text-[11px] text-slate-400">{c.name}</div>
                </button>
              ))}
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-400 mb-2">Chord Inversion</div>
              <div className="flex flex-wrap gap-2">
                {['Root Position', '1st Inversion', '2nd Inversion', '3rd Inversion']
                  .slice(0, selectedChord.intervals.length)
                  .map((label, idx) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setInversion(idx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                        inversion === idx
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                          : 'bg-white/5 border-white/10 text-slate-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
              </div>
            </div>
          </StudioCard>

          <StudioCard glow className="lg:col-span-6 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase text-cyan-400">{selectedChord.quality}</span>
                  <h2 className="text-3xl font-extrabold mt-1">
                    {NOTE_NAMES[rootPc]}
                    {selectedChord.symbol}
                  </h2>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => playActiveChord(false)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-bold"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Play Chord</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => playActiveChord(true)}
                    className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold"
                  >
                    Arpeggio
                  </button>
                </div>
              </div>

              <p className="text-sm text-slate-300 mt-3">{selectedChord.description}</p>

              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[11px] text-slate-400">Formula</div>
                  <div className="text-base font-bold font-mono-num text-violet-300 mt-0.5">{selectedChord.formula}</div>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[11px] text-slate-400">Note Composition</div>
                  <div className="text-base font-bold font-mono-num text-cyan-300 mt-0.5">
                    {chordMidis.map((m) => midiToNoteName(m).note).join(' – ')}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={addToProgression}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/10 hover:bg-violet-500/25 border border-white/15 text-xs font-bold"
            >
              <Plus className="w-4 h-4 text-cyan-400" />
              <span>Add {NOTE_NAMES[rootPc]}{selectedChord.symbol} to Progression Builder</span>
            </button>
          </StudioCard>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <StudioCard className="lg:col-span-6">
            <h3 className="text-base font-bold mb-3">Select Western Scale</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {WESTERN_SCALES.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelectedScaleId(sc.id)}
                  className={`p-3 rounded-xl border text-left ${
                    selectedScaleId === sc.id
                      ? 'bg-cyan-500/20 border-cyan-400 text-white'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  <div className="text-xs font-bold">{sc.name}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{sc.formula}</div>
                </button>
              ))}
            </div>
          </StudioCard>

          <StudioCard glow className="lg:col-span-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-bold text-cyan-400 uppercase">{selectedScale.mood}</div>
                <h2 className="text-2xl font-extrabold mt-1">
                  {NOTE_NAMES[rootPc]} {selectedScale.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={playActiveScale}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-bold"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play Scale</span>
              </button>
            </div>
            <p className="text-sm text-slate-300">{selectedScale.description}</p>
            <div className="p-3 rounded-xl bg-black/30 border border-white/10">
              <div className="text-[11px] text-slate-400 mb-1.5">Scale Notes Diagram</div>
              <div className="flex flex-wrap gap-2">
                {scaleMidis.map((m, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => void audioEngine.playNote(m, 0.7, 'piano', false, state.a4Hz)}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-cyan-500/30 text-sm font-mono-num font-bold"
                  >
                    {midiToNoteName(m).note}
                  </button>
                ))}
              </div>
            </div>
          </StudioCard>
        </div>
      )}

      {/* Piano Highlight */}
      <StudioCard>
        <h3 className="text-sm font-bold mb-3">Piano Key Highlights</h3>
        <InteractivePiano
          startOctave={3}
          octaves={3}
          highlightedMidis={tab === 'chords' ? chordMidis : scaleMidis}
          rootPitchClass={rootPc}
          activeMidis={activeMidis}
          compact
        />
      </StudioCard>

      {/* Interactive Chord Progression Builder */}
      <StudioCard glow>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-violet-400" />
            <div>
              <h3 className="text-base font-bold">Interactive Chord Progression Builder</h3>
              <p className="text-xs text-slate-400">Build custom harmonic loops or load classic progressions</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setProgression([
                  { id: '1', rootPc: 0, chordId: 'major', inversion: 0 },
                  { id: '2', rootPc: 7, chordId: 'major', inversion: 0 },
                  { id: '3', rootPc: 9, chordId: 'minor', inversion: 0 },
                  { id: '4', rootPc: 5, chordId: 'major', inversion: 0 },
                ])
              }
              className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs"
            >
              Pop (I–V–vi–IV)
            </button>
            <button
              type="button"
              onClick={() =>
                setProgression([
                  { id: '1', rootPc: 2, chordId: 'min7', inversion: 0 },
                  { id: '2', rootPc: 7, chordId: 'dom7', inversion: 0 },
                  { id: '3', rootPc: 0, chordId: 'maj7', inversion: 0 },
                ])
              }
              className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs"
            >
              Jazz (ii–V–I)
            </button>
            <button
              type="button"
              onClick={playProgression}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-bold"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play Progression</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {progression.map((slot, idx) => {
            const ch = CHORD_TYPES.find((c) => c.id === slot.chordId) ?? CHORD_TYPES[0];
            const isActive = activeProgIdx === idx;
            return (
              <div
                key={slot.id}
                className={`relative min-w-[130px] p-3.5 rounded-xl border transition-all ${
                  isActive
                    ? 'bg-gradient-to-br from-violet-600/35 to-cyan-500/25 border-cyan-400 scale-105'
                    : 'bg-white/5 border-white/10'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setProgression((prev) => prev.filter((p) => p.id !== slot.id))}
                  aria-label="Remove chord"
                  className="absolute top-2 right-2 text-slate-400 hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <div className="text-[10px] text-slate-400 font-mono-num">Bar {idx + 1}</div>
                <div className="text-lg font-extrabold mt-0.5">
                  {NOTE_NAMES[slot.rootPc]}
                  {ch.symbol}
                </div>
                <div className="text-[11px] text-cyan-300 mt-0.5">{ch.name}</div>
              </div>
            );
          })}
        </div>
      </StudioCard>
    </div>
  );
};
