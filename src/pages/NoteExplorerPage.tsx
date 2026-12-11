import React, { useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { useStudio } from '../storage/studioStore';
import {
  ENHARMONIC_NAMES,
  NOTE_NAMES,
  SWARA_MAP,
  midiToFrequency,
  midiToNoteName,
} from '../utils/musicTheory';
import { PageHeader, StudioCard } from '../components/common/StudioCard';
import { InteractivePiano } from '../components/piano/InteractivePiano';

// Map pitch class (C=0..B=11) + octave to diatonic staff step relative to E4 (bottom line of Treble Clef)
const LETTER_STEP_IN_OCTAVE = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]; // C=0, D=1, E=2, F=3, G=4, A=5, B=6

export const NoteExplorerPage: React.FC = () => {
  const { state, setTonicPitchClass } = useStudio();
  const [selectedPitchClass, setSelectedPitchClass] = useState(0);
  const [selectedOctave, setSelectedOctave] = useState(4);

  const selectedMidi = (selectedOctave + 1) * 12 + selectedPitchClass;
  const freq = midiToFrequency(selectedMidi, state.a4Hz);
  const noteInfo = midiToNoteName(selectedMidi);
  const relSemitone = ((selectedPitchClass - state.tonicPitchClass) % 12 + 12) % 12;
  const swara = SWARA_MAP[relSemitone];

  const handleSelectAndPlay = (pc: number, oct = selectedOctave) => {
    setSelectedPitchClass(pc);
    setSelectedOctave(oct);
    const midi = (oct + 1) * 12 + pc;
    void audioEngine.playNote(midi, 0.85, 'piano', false, state.a4Hz);
  };

  // Treble staff Y coordinate: E4 (octave 4, letter 2 -> absStep = 4*7 + 2 = 30) sits on bottom line y=110
  const staffNotePosition = useMemo(() => {
    const absStep = selectedOctave * 7 + LETTER_STEP_IN_OCTAVE[selectedPitchClass];
    const e4Step = 4 * 7 + 2; // 30
    const diff = absStep - e4Step;
    const y = 110 - diff * 7.5; // each line/space step = 7.5px (line spacing = 15px)
    return { y, isSharp: noteInfo.isSharp, diff };
  }, [selectedOctave, selectedPitchClass, noteInfo.isSharp]);

  const octavesChart = [2, 3, 4, 5, 6];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shruti & Note Explorer"
        subtitle="Explore all 12 Western notes, Carnatic & Hindustani swara variations, Hz frequencies, staff position & interactive octaves."
        badge="12 SWARASTHANAS"
        actions={
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs">
            <span className="text-slate-400">Preferred Shruti (Sa):</span>
            <select
              value={state.tonicPitchClass}
              onChange={(e) => setTonicPitchClass(Number(e.target.value))}
              className="bg-transparent font-bold text-cyan-300 focus:outline-none"
            >
              {NOTE_NAMES.map((n, idx) => (
                <option key={n} value={idx} className="bg-slate-900">
                  {n}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* 12-Note Interactive Selector */}
      <StudioCard glow>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-base font-bold">Click Any Note / Swara to Play & Inspect</h3>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-400 mr-1">Octave:</span>
            {[2, 3, 4, 5, 6].map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => handleSelectAndPlay(selectedPitchClass, o)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono-num font-bold ${
                  selectedOctave === o ? 'bg-cyan-500 text-slate-950' : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {o}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-2">
          {NOTE_NAMES.map((n, pc) => {
            const rel = ((pc - state.tonicPitchClass) % 12 + 12) % 12;
            const sw = SWARA_MAP[rel];
            const isSel = selectedPitchClass === pc;
            const isTonic = pc === state.tonicPitchClass;
            return (
              <button
                key={n}
                type="button"
                onClick={() => handleSelectAndPlay(pc)}
                className={`p-2.5 rounded-xl border text-center transition-all active:scale-95 ${
                  isSel
                    ? 'bg-gradient-to-b from-violet-600/40 to-cyan-500/25 border-cyan-400 text-white shadow-lg'
                    : isTonic
                      ? 'bg-violet-500/15 border-violet-500/40 text-violet-200'
                      : 'bg-white/5 border-white/10 hover:border-white/30'
                }`}
              >
                <div className="text-base font-extrabold">{n}</div>
                <div className="text-xs font-bold text-cyan-300 mt-0.5">{sw.short}</div>
                <div className="text-[10px] text-slate-400 mt-0.5 truncate">{sw.carnaticCode}</div>
              </button>
            );
          })}
        </div>
      </StudioCard>

      {/* Detailed Inspector + Musical Staff */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <StudioCard className="lg:col-span-7 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-violet-500/20 text-violet-300 border border-violet-500/30">
                {swara.classification}
              </span>
              <h2 className="text-3xl font-extrabold mt-2">
                {ENHARMONIC_NAMES[selectedPitchClass]}
                <span className="text-cyan-400">{selectedOctave}</span>
              </h2>
              <p className="text-sm text-slate-400 font-mono-num mt-1">
                {freq.toFixed(2)} Hz • MIDI #{selectedMidi} • Just Ratio {swara.ratioLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleSelectAndPlay(selectedPitchClass, selectedOctave)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-bold shadow-lg"
            >
              <Volume2 className="w-4 h-4" />
              <span>Play Note</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] font-bold uppercase text-slate-400">Carnatic Swara</div>
              <div className="text-sm font-bold text-cyan-300 mt-1">{swara.carnaticCode}</div>
              <div className="text-xs text-slate-300 mt-0.5">{swara.carnaticName}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] font-bold uppercase text-slate-400">Hindustani Swara</div>
              <div className="text-sm font-bold text-violet-300 mt-1">{swara.hindustaniName}</div>
              <div className="text-xs text-slate-400 mt-0.5">Relative to {NOTE_NAMES[state.tonicPitchClass]} Sa</div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] font-bold uppercase text-slate-400">Western Solfege</div>
              <div className="text-sm font-bold text-emerald-300 mt-1">{swara.solfege}</div>
              <div className="text-xs text-slate-400 mt-0.5">Movable-Do relative</div>
            </div>
          </div>
        </StudioCard>

        {/* Visual Musical Staff Representation */}
        <StudioCard className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold">Treble Staff Representation</h3>
            <p className="text-xs text-slate-400">Visual pitch position on the 5-line musical staff</p>
          </div>

          <div className="my-3 rounded-xl bg-slate-950/80 border border-white/10 p-4 flex items-center justify-center">
            <svg width="280" height="160" viewBox="0 0 280 160">
              {/* 5 Staff lines: F5(50), D5(65), B4(80), G4(95), E4(110) */}
              {[50, 65, 80, 95, 110].map((y) => (
                <line key={y} x1="20" y1={y} x2="260" y2={y} stroke="rgba(148,163,184,0.45)" strokeWidth="1.5" />
              ))}
              {/* Treble Clef glyph */}
              <text x="32" y="106" fontSize="64" fill="#a855f7" fontFamily="serif">
                𝄞
              </text>

              {/* Ledger line for C4 or high A5 */}
              {staffNotePosition.y >= 124 && (
                <line x1="142" y1="125" x2="182" y2="125" stroke="#22d3ee" strokeWidth="2" />
              )}
              {staffNotePosition.y <= 36 && (
                <line x1="142" y1="35" x2="182" y2="35" stroke="#22d3ee" strokeWidth="2" />
              )}

              {/* Sharp accidental */}
              {staffNotePosition.isSharp && (
                <text
                  x="133"
                  y={Math.max(18, Math.min(144, staffNotePosition.y + 6))}
                  fontSize="20"
                  fontWeight="bold"
                  fill="#22d3ee"
                >
                  #
                </text>
              )}

              {/* Note head */}
              <ellipse
                cx="162"
                cy={Math.max(15, Math.min(145, staffNotePosition.y))}
                rx="10"
                ry="7"
                transform={`rotate(-18 162 ${Math.max(15, Math.min(145, staffNotePosition.y))})`}
                fill="#22d3ee"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              {/* Stem */}
              <line
                x1="171"
                y1={Math.max(15, Math.min(145, staffNotePosition.y))}
                x2="171"
                y2={Math.max(15, Math.min(145, staffNotePosition.y)) - 34}
                stroke="#22d3ee"
                strokeWidth="2"
              />
            </svg>
          </div>
          <div className="text-xs text-slate-400 text-center">
            Treble lines: E4-G4-B4-D5-F5 • Spaces: F4-A4-C5-E5
          </div>
        </StudioCard>
      </div>

      {/* Piano Position */}
      <StudioCard>
        <h3 className="text-sm font-bold mb-3">Visual Piano Position ({noteInfo.fullName})</h3>
        <InteractivePiano
          startOctave={2}
          octaves={4}
          highlightedMidis={[selectedMidi]}
          rootPitchClass={state.tonicPitchClass}
          compact
          onNotePlay={(midi) => {
            const info = midiToNoteName(midi);
            setSelectedPitchClass(info.pitchClass);
            setSelectedOctave(info.octave);
          }}
        />
      </StudioCard>

      {/* Complete Multi-Octave Note-Frequency Chart */}
      <StudioCard>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-base font-bold">Complete Note–Frequency Chart (Hz)</h3>
            <p className="text-xs text-slate-400">
              Click any cell in the matrix below to play that exact note and octave (calibrated to A4 = {state.a4Hz} Hz)
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono-num border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="py-2 px-2 text-left">Note / Swara</th>
                {octavesChart.map((oct) => (
                  <th key={oct} className="py-2 px-2 text-right">
                    Octave {oct}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {NOTE_NAMES.map((name, pc) => {
                const rel = ((pc - state.tonicPitchClass) % 12 + 12) % 12;
                const sw = SWARA_MAP[rel];
                return (
                  <tr key={name} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-2 px-2 font-bold">
                      {name} <span className="text-violet-400 font-normal">({sw.short})</span>
                    </td>
                    {octavesChart.map((oct) => {
                      const midi = (oct + 1) * 12 + pc;
                      const hz = midiToFrequency(midi, state.a4Hz);
                      const isSel = selectedMidi === midi;
                      return (
                        <td key={oct} className="py-1.5 px-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleSelectAndPlay(pc, oct)}
                            className={`px-2 py-1 rounded-lg transition-colors ${
                              isSel
                                ? 'bg-cyan-500 text-slate-950 font-bold'
                                : 'hover:bg-violet-500/25 text-slate-300'
                            }`}
                          >
                            {hz.toFixed(1)} Hz
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </StudioCard>
    </div>
  );
};
