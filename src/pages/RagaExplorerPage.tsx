import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Compass, Play, Sparkles, Square } from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { RAGAS } from '../data/ragas';
import { useStudio } from '../storage/studioStore';
import { NOTE_NAMES } from '../utils/musicTheory';
import { PageHeader, StudioCard } from '../components/common/StudioCard';
import { InteractivePiano } from '../components/piano/InteractivePiano';

export const RagaExplorerPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { state, setTonicPitchClass } = useStudio();
  const qRaga = searchParams.get('raga');
  const [localId, setLocalId] = useState(RAGAS[0].id);
  const selectedId = qRaga && RAGAS.some((r) => r.id === qRaga) ? qRaga : localId;
  const setSelectedId = (id: string) => {
    setLocalId(id);
    setSearchParams({ raga: id });
  };
  const [activePlaybackMidis, setActivePlaybackMidis] = useState<number[]>([]);
  const [isPlayingSeq, setIsPlayingSeq] = useState(false);

  useEffect(() => {
    return () => {
      audioEngine.clearSequence();
    };
  }, []);

  const raga = useMemo(() => RAGAS.find((r) => r.id === selectedId) ?? RAGAS[0], [selectedId]);
  const baseSaMidi = 60 + state.tonicPitchClass;

  const highlightedPitchClasses = useMemo(() => {
    const pcs = new Set<number>();
    raga.aarohanamSemitones.forEach((s) => pcs.add((state.tonicPitchClass + (s % 12)) % 12));
    raga.avarohanamSemitones.forEach((s) => pcs.add((state.tonicPitchClass + (s % 12)) % 12));
    return Array.from(pcs);
  }, [raga, state.tonicPitchClass]);

  const playSemitones = (semitones: number[], stepMs = 360) => {
    const midis = semitones.map((s) => baseSaMidi + s);
    setIsPlayingSeq(true);
    void audioEngine.playSequence(
      midis,
      stepMs,
      'harmonium',
      state.a4Hz,
      (_idx, midi) => setActivePlaybackMidis([midi]),
      () => {
        setActivePlaybackMidis([]);
        setIsPlayingSeq(false);
      },
    );
  };

  const stopPlayback = () => {
    audioEngine.clearSequence();
    setActivePlaybackMidis([]);
    setIsPlayingSeq(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Indian Classical Raga Explorer"
        subtitle="Master Aarohanam, Avarohanam, Melakarta classification, characteristic phrases & interactive swara playback."
        badge="RAGA ACADEMY"
        actions={
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs">
            <span className="text-slate-400">Shruti (Sa):</span>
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

      {/* Raga Selector Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {RAGAS.map((r) => {
          const active = r.id === raga.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                stopPlayback();
                setSelectedId(r.id);
              }}
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                active
                  ? 'studio-panel-glow bg-gradient-to-br from-violet-600/25 to-cyan-500/15 border-cyan-400/60'
                  : 'studio-panel hover:border-violet-400/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">{r.name}</span>
                <Compass className={`w-4 h-4 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
              </div>
              <div className="text-[11px] text-slate-400 mt-1 truncate">{r.melakarta}</div>
            </button>
          );
        })}
      </div>

      {/* Main Raga Detail Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <StudioCard glow className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-violet-500/20 text-violet-300 border border-violet-500/30">
                  {raga.melakarta}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  {raga.timeOfDay}
                </span>
              </div>
              <h2 className="text-3xl font-extrabold mt-2">{raga.name}</h2>
              <p className="text-xs text-slate-400 mt-1">
                Hindustani: <strong className="text-slate-200">{raga.hindustaniEquivalent}</strong> • Western:{' '}
                <strong className="text-slate-200">{raga.westernEquivalent}</strong>
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => playSemitones(raga.aarohanamSemitones)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs font-bold shadow-lg"
              >
                <ArrowUp className="w-3.5 h-3.5" />
                <span>Play Aarohanam</span>
              </button>
              <button
                type="button"
                onClick={() => playSemitones(raga.avarohanamSemitones)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-500 text-white text-xs font-bold shadow-lg"
              >
                <ArrowDown className="w-3.5 h-3.5" />
                <span>Play Avarohanam</span>
              </button>
              {isPlayingSeq && (
                <button
                  type="button"
                  onClick={stopPlayback}
                  className="flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/35 text-xs font-bold"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Stop</span>
                </button>
              )}
            </div>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">{raga.description}</p>

          {/* Clickable Aarohanam & Avarohanam Swara Pills */}
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-black/30 border border-white/10">
              <div className="text-[11px] font-bold uppercase tracking-wider text-violet-400 mb-2">
                Aarohanam (Ascending) — Click any swara to hear it
              </div>
              <div className="flex flex-wrap gap-2">
                {raga.aarohanamLabels.map((lbl, idx) => {
                  const midi = baseSaMidi + raga.aarohanamSemitones[idx];
                  const active = activePlaybackMidis.includes(midi);
                  return (
                    <button
                      key={`asc-${idx}`}
                      type="button"
                      onClick={() => void audioEngine.playNote(midi, 0.75, 'harmonium', false, state.a4Hz)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-mono-num font-bold border transition-all ${
                        active
                          ? 'bg-cyan-400 text-slate-950 border-white scale-105'
                          : 'bg-white/5 hover:bg-violet-500/25 border-white/15 text-white'
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-black/30 border border-white/10">
              <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 mb-2">
                Avarohanam (Descending) — Click any swara to hear it
              </div>
              <div className="flex flex-wrap gap-2">
                {raga.avarohanamLabels.map((lbl, idx) => {
                  const midi = baseSaMidi + raga.avarohanamSemitones[idx];
                  const active = activePlaybackMidis.includes(midi);
                  return (
                    <button
                      key={`desc-${idx}`}
                      type="button"
                      onClick={() => void audioEngine.playNote(midi, 0.75, 'harmonium', false, state.a4Hz)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-mono-num font-bold border transition-all ${
                        active
                          ? 'bg-violet-400 text-slate-950 border-white scale-105'
                          : 'bg-white/5 hover:bg-cyan-500/25 border-white/15 text-white'
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </StudioCard>

        {/* Swaras, Characteristic Phrases & Practice Exercises */}
        <div className="lg:col-span-5 space-y-5">
          <StudioCard>
            <h3 className="text-base font-bold mb-2">Swaras Used & Mood</h3>
            <div className="text-xs text-amber-300 font-semibold mb-3">Mood: {raga.mood}</div>
            <div className="flex flex-wrap gap-1.5">
              {raga.swaraNames.map((s) => (
                <span key={s} className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs">
                  {s}
                </span>
              ))}
            </div>
          </StudioCard>

          <StudioCard>
            <h3 className="text-base font-bold mb-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Characteristic Phrases (Sancharas)</span>
            </h3>
            <div className="space-y-2.5">
              {raga.phrases.map((phrase) => (
                <div
                  key={phrase.title}
                  className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/5 border border-white/10"
                >
                  <div>
                    <div className="text-xs font-bold">{phrase.title}</div>
                    <div className="text-xs font-mono-num text-cyan-300 mt-0.5">{phrase.swaras.join(' – ')}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => playSemitones(phrase.semitones, 320)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-violet-600/30 hover:bg-violet-600/50 text-xs font-bold"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Play</span>
                  </button>
                </div>
              ))}
            </div>
          </StudioCard>

          <StudioCard>
            <h3 className="text-base font-bold mb-2">Beginner Practice Exercises</h3>
            <ul className="space-y-2 text-xs text-slate-300 list-disc pl-4">
              {raga.exercises.map((ex, i) => (
                <li key={i}>{ex}</li>
              ))}
            </ul>
          </StudioCard>
        </div>
      </div>

      {/* Interactive Piano Visualization */}
      <StudioCard>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-base font-bold">{raga.name} Keyboard Map</h3>
            <p className="text-xs text-slate-400">
              Violet dots mark tonic Sa ({NOTE_NAMES[state.tonicPitchClass]}); cyan dots mark all swaras belonging to{' '}
              {raga.name}.
            </p>
          </div>
        </div>
        <InteractivePiano
          startOctave={3}
          octaves={3}
          voice="harmonium"
          highlightedPitchClasses={highlightedPitchClasses}
          rootPitchClass={state.tonicPitchClass}
          activeMidis={activePlaybackMidis}
          compact
        />
      </StudioCard>
    </div>
  );
};
