import React, { useMemo, useState } from 'react';
import { Sliders, Sparkles } from 'lucide-react';
import { audioEngine, type InstrumentVoice } from '../audio/audioEngine';
import { useStudio } from '../storage/studioStore';
import { NOTE_NAMES } from '../utils/musicTheory';
import { PageHeader, StudioCard } from '../components/common/StudioCard';
import { InteractivePiano } from '../components/piano/InteractivePiano';

const VOICES: { id: InstrumentVoice; label: string; desc: string }[] = [
  { id: 'rhodes', label: 'Electric Rhodes', desc: 'Warm bell-tine studio keys' },
  { id: 'harmonium', label: 'Indian Harmonium', desc: 'Authentic reed bellows timbre' },
  { id: 'sitar', label: 'Sitar / Plucked String', desc: 'Resonant sympathetic pluck' },
  { id: 'flute', label: 'Bansuri / Flute', desc: 'Breathy woodwind with vibrato' },
  { id: 'pad', label: 'Warm Analog Pad', desc: 'Lush wide stereo synth pad' },
  { id: 'piano', label: 'Concert Grand', desc: 'Crisp acoustic piano voice' },
];

export const KeyboardPage: React.FC = () => {
  const { state } = useStudio();
  const [voice, setVoice] = useState<InstrumentVoice>('rhodes');
  const [startOctave, setStartOctave] = useState(3);
  const [sustain, setSustain] = useState(false);
  const [chordKeyRoot, setChordKeyRoot] = useState(state.tonicPitchClass);
  const [activeChordMidis, setActiveChordMidis] = useState<number[]>([]);

  // Diatonic chords in the selected key
  const diatonicPads = useMemo(() => {
    const steps = [
      { roman: 'I', offset: 0, intervals: [0, 4, 7], suffix: '' },
      { roman: 'ii', offset: 2, intervals: [0, 3, 7], suffix: 'm' },
      { roman: 'iii', offset: 4, intervals: [0, 3, 7], suffix: 'm' },
      { roman: 'IV', offset: 5, intervals: [0, 4, 7], suffix: '' },
      { roman: 'V', offset: 7, intervals: [0, 4, 7], suffix: '' },
      { roman: 'vi', offset: 9, intervals: [0, 3, 7], suffix: 'm' },
      { roman: 'V7', offset: 7, intervals: [0, 4, 7, 10], suffix: '7' },
      { roman: 'Imaj7', offset: 0, intervals: [0, 4, 7, 11], suffix: 'maj7' },
    ];
    return steps.map((st) => {
      const rootPc = (chordKeyRoot + st.offset) % 12;
      const rootMidi = 60 + chordKeyRoot + st.offset;
      return {
        roman: st.roman,
        label: `${NOTE_NAMES[rootPc]}${st.suffix}`,
        midis: st.intervals.map((i) => rootMidi + i),
      };
    });
  }, [chordKeyRoot]);

  const triggerChordPad = (midis: number[]) => {
    setActiveChordMidis(midis);
    void audioEngine.playChord(midis, 1.3, voice, state.a4Hz, 18);
    window.setTimeout(() => setActiveChordMidis([]), 900);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workstation Synthesizer Keyboard"
        subtitle="Switch between Electric Rhodes, Harmonium, Sitar, Flute, and Analog Pad with one-touch diatonic chord pads."
        badge="MULTI-VOICE SYNTH"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Voice Bank Selector */}
        <StudioCard className="lg:col-span-5">
          <div className="flex items-center gap-2 mb-3">
            <Sliders className="w-4 h-4 text-violet-400" />
            <h3 className="text-base font-bold">Instrument Sound Bank</h3>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {VOICES.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVoice(v.id)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  voice === v.id
                    ? 'bg-gradient-to-br from-violet-600/30 to-cyan-500/20 border-cyan-400 text-white'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="text-xs font-bold">{v.label}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{v.desc}</div>
              </button>
            ))}
          </div>
        </StudioCard>

        {/* One-Touch Chord Accompaniment Pads */}
        <StudioCard glow className="lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <h3 className="text-base font-bold">Smart Diatonic Chord Pads</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Key:</span>
              <select
                value={chordKeyRoot}
                onChange={(e) => setChordKeyRoot(Number(e.target.value))}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-black/40 border border-white/10 text-xs font-bold"
              >
                {NOTE_NAMES.map((n, idx) => (
                  <option key={n} value={idx} className="bg-slate-900">
                    {n} Major
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {diatonicPads.map((pad) => (
              <button
                key={pad.roman}
                type="button"
                onPointerDown={() => triggerChordPad(pad.midis)}
                className="p-3.5 rounded-xl bg-white/5 hover:bg-violet-500/20 border border-white/10 hover:border-violet-400/50 text-left active:scale-95 transition-all"
              >
                <div className="text-[10px] font-bold uppercase text-cyan-400">{pad.roman}</div>
                <div className="text-lg font-extrabold mt-0.5">{pad.label}</div>
              </button>
            ))}
          </div>
        </StudioCard>
      </div>

      <StudioCard>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStartOctave((o) => Math.max(1, o - 1))}
              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-bold"
            >
              Octave -
            </button>
            <span className="text-xs font-mono-num font-bold">Base: C{startOctave}</span>
            <button
              type="button"
              onClick={() => setStartOctave((o) => Math.min(4, o + 1))}
              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-bold"
            >
              Octave +
            </button>
          </div>
          <button
            type="button"
            onClick={() => setSustain((s) => !s)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
              sustain ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200' : 'bg-white/5 border-white/10 text-slate-400'
            }`}
          >
            Hold / Sustain: {sustain ? 'ON' : 'OFF'}
          </button>
        </div>

        <InteractivePiano
          startOctave={startOctave}
          octaves={4}
          voice={voice}
          activeMidis={activeChordMidis}
          enableKeyboard
          sustain={sustain}
        />
      </StudioCard>
    </div>
  );
};
