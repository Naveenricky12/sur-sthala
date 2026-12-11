import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, Play, Sparkles, Volume2 } from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { THEORY_LESSONS, type AudioDemo } from '../data/lessons';
import { useStudio } from '../storage/studioStore';
import { SWARA_MAP } from '../utils/musicTheory';
import { PageHeader, StudioCard } from '../components/common/StudioCard';
import { InteractivePiano } from '../components/piano/InteractivePiano';

export const MusicTheoryPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { state, markLessonCompleted } = useStudio();

  const qLesson = searchParams.get('lesson');
  const [localId, setLocalId] = useState(THEORY_LESSONS[0].id);
  const selectedId = qLesson && THEORY_LESSONS.some((l) => l.id === qLesson) ? qLesson : localId;
  const setSelectedId = (id: string) => {
    setLocalId(id);
    setSearchParams({ lesson: id });
  };
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [freqSlider, setFreqSlider] = useState(440);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const lesson = useMemo(
    () => THEORY_LESSONS.find((l) => l.id === selectedId) ?? THEORY_LESSONS[0],
    [selectedId],
  );

  const filteredLessons = useMemo(
    () =>
      categoryFilter === 'All'
        ? THEORY_LESSONS
        : THEORY_LESSONS.filter((l) => l.category === categoryFilter),
    [categoryFilter],
  );

  const playDemo = async (demo: AudioDemo) => {
    if (demo.kind === 'notes' && demo.midis) {
      await audioEngine.playSequence(demo.midis, demo.stepMs ?? 340, 'piano', state.a4Hz);
    } else if (demo.kind === 'chord' && demo.midis) {
      await audioEngine.playChord(demo.midis, 1.2, 'piano', state.a4Hz);
    } else if (demo.kind === 'frequencies' && demo.freqs) {
      for (const f of demo.freqs) {
        await audioEngine.playNote(f, 0.9, 'flute', true, state.a4Hz);
      }
    } else if (demo.kind === 'rhythm') {
      const bpm = demo.bpm ?? 100;
      const ms = (60 / bpm) * 1000;
      for (let i = 0; i < 4; i++) {
        window.setTimeout(() => {
          void audioEngine.ensureContext().then(() => {
            audioEngine.scheduleMetronomeClick('woodblock', i === 0 ? 'accent' : 'normal', undefined, 0.85);
          });
        }, i * ms);
      }
    }
  };

  const handleSubmitQuiz = () => {
    setQuizSubmitted(true);
    const correct = lesson.quiz.filter((q, idx) => quizAnswers[idx] === q.correctIndex).length;
    const scorePct = Math.round((correct / lesson.quiz.length) * 100);
    markLessonCompleted(lesson.id, scorePct);
  };

  const completedCount = Object.keys(state.completedLessons).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Music Theory Learning Center"
        subtitle="16 beginner-friendly interactive lessons bridging Western music theory & Indian classical foundations."
        badge={`${completedCount}/${THEORY_LESSONS.length} COMPLETED`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Curriculum Sidebar List */}
        <StudioCard className="lg:col-span-4 space-y-3 h-fit">
          <div className="flex flex-wrap gap-1.5 pb-2 border-b border-white/10">
            {['All', 'Foundations', 'Melody & Harmony', 'Rhythm & Notation', 'Indian Classical'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                  categoryFilter === cat
                    ? 'bg-violet-600 text-white'
                    : 'bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="max-h-[540px] overflow-y-auto space-y-1.5 pr-1">
            {filteredLessons.map((item) => {
              const active = item.id === lesson.id;
              const bestScore = state.completedLessons[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setQuizAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-xl border text-left transition-all ${
                    active
                      ? 'bg-gradient-to-r from-violet-600/25 to-cyan-500/15 border-cyan-400/50 text-white'
                      : 'bg-white/5 border-white/5 hover:border-white/20 text-slate-300'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">
                      {item.order}. {item.title}
                    </div>
                    <div className="text-[10px] text-slate-400">{item.category} • {item.durationMinutes} min</div>
                  </div>
                  {bestScore !== undefined && (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {bestScore}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </StudioCard>

        {/* Active Lesson Content */}
        <div className="lg:col-span-8 space-y-5">
          <StudioCard glow className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  Lesson {lesson.order} • {lesson.category}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold mt-2">{lesson.title}</h2>
                <p className="text-sm text-slate-400 mt-1">{lesson.summary}</p>
              </div>
            </div>

            {/* Lesson Sections */}
            <div className="space-y-4">
              {lesson.sections.map((sec, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <h3 className="text-base font-bold text-violet-300">{sec.heading}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed mt-1.5">{sec.body}</p>
                  {sec.tip && (
                    <div className="mt-2.5 p-2.5 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-xs text-cyan-200 flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>{sec.tip}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Interactive Audio Demos */}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-2.5">Audio Examples</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {lesson.audioDemos.map((demo, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => void playDemo(demo)}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-violet-600/15 hover:bg-violet-600/25 border border-violet-500/30 text-left transition-colors"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{demo.label}</div>
                      <div className="text-[11px] text-slate-400">{demo.description}</div>
                    </div>
                    <Play className="w-4 h-4 text-cyan-300 fill-current shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Visual Lab per Lesson Type */}
            <div className="p-4 rounded-xl bg-black/35 border border-white/10">
              <div className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-3">
                Interactive Lesson Diagram
              </div>

              {lesson.interactiveType === 'frequency-slider' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-extrabold font-mono-num">{freqSlider} Hz</span>
                    <button
                      type="button"
                      onClick={() => void audioEngine.playNote(freqSlider, 0.8, 'flute', true, state.a4Hz)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-cyan-500 text-slate-950 text-xs font-bold"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Hear {freqSlider} Hz</span>
                    </button>
                  </div>
                  <input
                    type="range"
                    min={110}
                    max={880}
                    value={freqSlider}
                    onChange={(e) => setFreqSlider(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                  <div className="flex justify-between text-[11px] font-mono-num text-slate-400">
                    <span>110 Hz (A2)</span>
                    <span>220 Hz (A3)</span>
                    <span>440 Hz (A4)</span>
                    <span>880 Hz (A5)</span>
                  </div>
                </div>
              )}

              {lesson.interactiveType === 'keyboard-highlight' && (
                <InteractivePiano
                  startOctave={3}
                  octaves={3}
                  highlightedMidis={lesson.highlightMidis ?? [60, 64, 67]}
                  rootPitchClass={0}
                  compact
                />
              )}

              {lesson.interactiveType === 'swara-bridge' && (
                <div className="grid grid-cols-7 gap-2">
                  {[0, 2, 4, 5, 7, 9, 11].map((semi, idx) => {
                    const sw = SWARA_MAP[semi];
                    const letters = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
                    return (
                      <button
                        key={semi}
                        type="button"
                        onClick={() => void audioEngine.playNote(60 + semi, 0.7, 'harmonium', false, state.a4Hz)}
                        className="p-2.5 rounded-xl bg-white/5 hover:bg-violet-500/25 border border-white/10 text-center"
                      >
                        <div className="text-sm font-bold text-white">{letters[idx]}</div>
                        <div className="text-xs font-bold text-cyan-300">{sw.short}</div>
                        <div className="text-[10px] text-slate-400">{sw.solfege}</div>
                      </button>
                    );
                  })}
                </div>
              )}

              {(lesson.interactiveType === 'rhythm-pulse' || lesson.interactiveType === 'staff-preview') && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex gap-2">
                    {[1, 2, 3, 4].map((beat) => (
                      <button
                        key={beat}
                        type="button"
                        onClick={() => {
                          void audioEngine.ensureContext().then(() => {
                            audioEngine.scheduleMetronomeClick('woodblock', beat === 1 ? 'accent' : 'normal', undefined, 0.9);
                          });
                        }}
                        className={`w-12 h-12 rounded-xl font-mono-num font-bold border ${
                          beat === 1
                            ? 'bg-violet-600/35 border-violet-400 text-white'
                            : 'bg-white/5 border-white/15 text-slate-300'
                        }`}
                      >
                        {beat}
                      </button>
                    ))}
                  </div>
                  <div className="text-xs text-slate-400">Tap beats 1–4 in order to feel Downbeat (1) vs Offbeats (2, 3, 4).</div>
                </div>
              )}
            </div>

            {/* Practice Activity */}
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200">
              <strong className="uppercase tracking-wider block mb-1">Hands-on Practice Activity</strong>
              {lesson.practiceActivity}
            </div>
          </StudioCard>

          {/* Lesson Quiz */}
          <StudioCard>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-violet-400" />
                <h3 className="text-base font-bold">Quick Knowledge Check</h3>
              </div>
              {state.completedLessons[lesson.id] !== undefined && (
                <span className="text-xs font-bold text-emerald-400">
                  Best Score: {state.completedLessons[lesson.id]}%
                </span>
              )}
            </div>

            <div className="space-y-4">
              {lesson.quiz.map((q, qIdx) => (
                <div key={qIdx} className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-sm font-semibold mb-2.5">
                    {qIdx + 1}. {q.question}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, optIdx) => {
                      const picked = quizAnswers[qIdx] === optIdx;
                      const isCorrect = optIdx === q.correctIndex;
                      let style = 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25';
                      if (quizSubmitted) {
                        if (isCorrect) style = 'bg-emerald-500/25 border-emerald-400 text-emerald-200 font-bold';
                        else if (picked) style = 'bg-rose-500/25 border-rose-400 text-rose-200';
                      } else if (picked) {
                        style = 'bg-violet-600/30 border-violet-400 text-white font-semibold';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                          className={`p-2.5 rounded-xl border text-left text-xs transition-all ${style}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <div className="mt-2 text-xs text-cyan-300">{q.explanation}</div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between">
              <button
                type="button"
                disabled={Object.keys(quizAnswers).length < lesson.quiz.length || quizSubmitted}
                onClick={handleSubmitQuiz}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 disabled:opacity-40 text-white text-xs font-bold"
              >
                Submit Quiz & Mark Complete
              </button>
              {quizSubmitted && (
                <button
                  type="button"
                  onClick={() => {
                    setQuizAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Retake Quiz
                </button>
              )}
            </div>
          </StudioCard>
        </div>
      </div>
    </div>
  );
};
