import React, { useCallback, useMemo, useRef, useState } from 'react';
import { PitchDetector } from 'pitchy';
import { CheckCircle2, Ear, Mic, MicOff, Play, Sparkles, XCircle } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { audioEngine } from '../audio/audioEngine';
import { useStudio } from '../storage/studioStore';
import {
  CHORD_TYPES,
  INTERVAL_NAMES,
  NOTE_NAMES,
  WESTERN_SCALES,
  analyzeFrequency,
  midiToNoteName,
} from '../utils/musicTheory';
import { PageHeader, StudioCard } from '../components/common/StudioCard';
import { InteractivePiano } from '../components/piano/InteractivePiano';

type EarMode = 'notes' | 'intervals' | 'chords' | 'scales' | 'pitch-match' | 'rhythm' | 'direction';
type Difficulty = 'easy' | 'medium' | 'hard';

interface QuestionState {
  prompt: string;
  options: string[];
  correctAnswer: string;
  targetMidi?: number;
  playFn: () => void;
}

const MODE_LIST: { id: EarMode; label: string }[] = [
  { id: 'notes', label: 'Identify Notes' },
  { id: 'intervals', label: 'Intervals' },
  { id: 'chords', label: 'Chords' },
  { id: 'scales', label: 'Major / Minor Scales' },
  { id: 'direction', label: 'Asc / Descending' },
  { id: 'rhythm', label: 'Rhythm Patterns' },
  { id: 'pitch-match', label: 'Pitch Match (Key/Mic)' },
];

export const EarTrainingPage: React.FC = () => {
  const { state, logEarTrainingAttempt } = useStudio();
  const [mode, setMode] = useState<EarMode>('intervals');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [sessionStreak, setSessionStreak] = useState(0);
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const [micListening, setMicListening] = useState(false);

  const micStreamRef = useRef<MediaStream | null>(null);
  const micRafRef = useRef<number | null>(null);

  const generateQuestion = useCallback(
    (targetMode: EarMode, diff: Difficulty): QuestionState => {
      const rootMidi = 60 + Math.floor(Math.random() * 7); // C4..F#4

      if (targetMode === 'notes') {
        const pool = diff === 'easy' ? [0, 2, 4, 5, 7, 9, 11] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
        const chosenPc = pool[Math.floor(Math.random() * pool.length)];
        const midi = 60 + chosenPc;
        const ans = NOTE_NAMES[chosenPc];
        return {
          prompt: `Listen carefully to the note (Reference C4 plays first in Easy mode). Which note is it?`,
          options: pool.slice(0, diff === 'easy' ? 7 : 12).map((p) => NOTE_NAMES[p]),
          correctAnswer: ans,
          targetMidi: midi,
          playFn: () => {
            if (diff === 'easy') {
              void audioEngine.playSequence([60, midi], 520, 'piano', state.a4Hz);
            } else {
              void audioEngine.playNote(midi, 1.0, 'piano', false, state.a4Hz);
            }
          },
        };
      }

      if (targetMode === 'intervals') {
        const pool =
          diff === 'easy'
            ? INTERVAL_NAMES.filter((i) => i.difficulty === 'easy' && i.semitones > 0)
            : diff === 'medium'
              ? INTERVAL_NAMES.filter((i) => i.difficulty !== 'hard' && i.semitones > 0)
              : INTERVAL_NAMES.filter((i) => i.semitones > 0);
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        return {
          prompt: 'Listen to the two notes played sequentially. Identify the interval:',
          options: pool.map((i) => i.name),
          correctAnswer: chosen.name,
          playFn: () => void audioEngine.playSequence([rootMidi, rootMidi + chosen.semitones], 460, 'piano', state.a4Hz),
        };
      }

      if (targetMode === 'chords') {
        const pool =
          diff === 'easy'
            ? CHORD_TYPES.slice(0, 3)
            : diff === 'medium'
              ? CHORD_TYPES.slice(0, 6)
              : CHORD_TYPES;
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        const midis = chosen.intervals.map((iv) => rootMidi + iv);
        return {
          prompt: 'Listen to the harmony. Which chord quality is playing?',
          options: pool.map((c) => c.name),
          correctAnswer: chosen.name,
          playFn: () => void audioEngine.playChord(midis, 1.3, 'piano', state.a4Hz, 28),
        };
      }

      if (targetMode === 'scales') {
        const pool = diff === 'easy' ? WESTERN_SCALES.slice(0, 2) : WESTERN_SCALES.slice(0, 6);
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        const midis = [...chosen.intervals.map((i) => rootMidi + i), rootMidi + 12];
        return {
          prompt: 'Listen to the ascending ladder of notes. Identify the scale:',
          options: pool.map((s) => s.name),
          correctAnswer: chosen.name,
          playFn: () => void audioEngine.playSequence(midis, 250, 'piano', state.a4Hz),
        };
      }

      if (targetMode === 'direction') {
        const isAsc = Math.random() > 0.5;
        const gap = diff === 'easy' ? 4 + Math.floor(Math.random() * 5) : 1 + Math.floor(Math.random() * 3);
        const pair = isAsc ? [rootMidi, rootMidi + gap] : [rootMidi + gap, rootMidi];
        return {
          prompt: 'Did the second note move higher (Ascending) or lower (Descending)?',
          options: ['Ascending (Up)', 'Descending (Down)'],
          correctAnswer: isAsc ? 'Ascending (Up)' : 'Descending (Down)',
          playFn: () => void audioEngine.playSequence(pair, 440, 'piano', state.a4Hz),
        };
      }

      if (targetMode === 'rhythm') {
        const patterns: { name: string; delays: number[] }[] = [
          { name: 'Steady 4-Beat (Quarter Notes)', delays: [0, 450, 900, 1350] },
          { name: 'Gallop (Long - Short - Short)', delays: [0, 600, 820, 1040] },
          { name: 'Triplet Pulse (Ta-ki-ta)', delays: [0, 300, 600, 900, 1200, 1500] },
          { name: 'Syncopated Off-Beat', delays: [0, 320, 780, 1100] },
        ];
        const chosen = patterns[Math.floor(Math.random() * patterns.length)];
        return {
          prompt: 'Listen to the rhythmic click sequence. Identify the rhythm pattern:',
          options: patterns.map((p) => p.name),
          correctAnswer: chosen.name,
          playFn: () => {
            void audioEngine.ensureContext().then(() => {
              chosen.delays.forEach((d, idx) => {
                window.setTimeout(() => {
                  audioEngine.scheduleMetronomeClick('woodblock', idx === 0 ? 'accent' : 'normal', undefined, 0.9);
                }, d);
              });
            });
          },
        };
      }

      // pitch-match
      const targetPc = Math.floor(Math.random() * 12);
      const targetMidi = 60 + targetPc;
      const targetInfo = midiToNoteName(targetMidi);
      return {
        prompt: 'Click "Play Audio" to hear the target pitch, then match it on the piano below or with your microphone!',
        options: [],
        correctAnswer: targetInfo.fullName,
        targetMidi,
        playFn: () => void audioEngine.playNote(targetMidi, 1.1, 'harmonium', false, state.a4Hz),
      };
    },
    [state.a4Hz],
  );

  const [question, setQuestion] = useState<QuestionState>(() => generateQuestion('intervals', 'easy'));

  const nextQuestion = (nextMode = mode, nextDiff = difficulty) => {
    setFeedback(null);
    const q = generateQuestion(nextMode, nextDiff);
    setQuestion(q);
    q.playFn();
  };

  const handleAnswer = (answer: string) => {
    if (feedback) return;
    const correct = answer === question.correctAnswer;
    setFeedback({
      correct,
      message: correct ? `Correct! (${question.correctAnswer})` : `Not quite — correct answer: ${question.correctAnswer}`,
    });
    setSessionStreak((s) => (correct ? s + 1 : 0));

    const categoryMap: Record<EarMode, 'notes' | 'intervals' | 'chords' | 'scales' | 'rhythm' | 'pitch-match'> = {
      notes: 'notes',
      intervals: 'intervals',
      chords: 'chords',
      scales: 'scales',
      rhythm: 'rhythm',
      direction: 'intervals',
      'pitch-match': 'pitch-match',
    };
    logEarTrainingAttempt({
      category: categoryMap[mode],
      difficulty,
      correct,
    });
  };

  const stopMicMatch = () => {
    if (micRafRef.current !== null) cancelAnimationFrame(micRafRef.current);
    if (micStreamRef.current) micStreamRef.current.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    setMicListening(false);
  };

  const startMicMatch = async () => {
    if (!question.targetMidi) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const src = ctx.createMediaStreamSource(stream);
      const an = ctx.createAnalyser();
      an.fftSize = 2048;
      src.connect(an);
      micStreamRef.current = stream;
      setMicListening(true);

      const detector = PitchDetector.forFloat32Array(an.fftSize);
      const buf = new Float32Array(an.fftSize);
      const targetMidi = question.targetMidi;

      const tick = () => {
        an.getFloatTimeDomainData(buf);
        const [freq, clarity] = detector.findPitch(buf, ctx.sampleRate);
        if (clarity > 0.9 && freq > 70 && freq < 1200) {
          const info = analyzeFrequency(freq, state.tonicPitchClass, state.a4Hz);
          if (info.midi === targetMidi && Math.abs(info.cents) <= 22) {
            stopMicMatch();
            handleAnswer(question.correctAnswer);
            void ctx.close();
            return;
          }
        }
        micRafRef.current = requestAnimationFrame(tick);
      };
      micRafRef.current = requestAnimationFrame(tick);
    } catch {
      setMicListening(false);
    }
  };

  const progressChart = useMemo(() => {
    const cats = ['notes', 'intervals', 'chords', 'scales', 'rhythm', 'pitch-match'] as const;
    return cats.map((c) => {
      const list = state.earTrainingHistory.filter((e) => e.category === c);
      const right = list.filter((e) => e.correct).length;
      return {
        category: c,
        accuracy: list.length ? Math.round((right / list.length) * 100) : 0,
        total: list.length,
      };
    });
  }, [state.earTrainingHistory]);

  const totalAttempts = state.earTrainingHistory.length;
  const totalCorrect = state.earTrainingHistory.filter((e) => e.correct).length;
  const overallAcc = totalAttempts ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Interactive Ear Training Lab"
        subtitle="Train your ear to recognize notes, intervals, chords, scales, pitch matching, and rhythms with real audio."
        badge="EAR ACADEMY"
        actions={
          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-mono-num">
              Streak: <strong className="text-amber-400">{sessionStreak}</strong>
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-mono-num">
              Overall: <strong className="text-cyan-400">{overallAcc}%</strong>
            </span>
          </div>
        }
      />

      {/* Mode & Difficulty Controls */}
      <StudioCard className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {MODE_LIST.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                stopMicMatch();
                setMode(m.id);
                nextQuestion(m.id, difficulty);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                mode === m.id
                  ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white border-transparent'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 bg-white/5 p-1 rounded-xl border border-white/10">
          {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDifficulty(d);
                nextQuestion(mode, d);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold capitalize ${
                difficulty === d ? 'bg-violet-600 text-white' : 'text-slate-400'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </StudioCard>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Challenge Area */}
        <StudioCard glow className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Ear className="w-5 h-5 text-cyan-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-violet-300">Active Challenge</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={question.playFn}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-bold shadow-lg"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play Audio</span>
              </button>
              <button
                type="button"
                onClick={() => nextQuestion()}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold"
              >
                New Question
              </button>
            </div>
          </div>

          <p className="text-base font-semibold">{question.prompt}</p>

          {mode === 'pitch-match' ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={micListening ? stopMicMatch : () => void startMicMatch()}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white ${
                    micListening ? 'bg-rose-600 animate-pulse' : 'bg-emerald-600 hover:bg-emerald-500'
                  }`}
                >
                  {micListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>{micListening ? 'Listening for Sung Pitch...' : 'Match Using Microphone'}</span>
                </button>
                <span className="text-xs text-slate-400">Or click the matching key on the piano below:</span>
              </div>

              <InteractivePiano
                startOctave={4}
                octaves={1}
                compact
                onNotePlay={(midi) => {
                  const played = midiToNoteName(midi).fullName;
                  handleAnswer(played);
                }}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {question.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => handleAnswer(opt)}
                  className={`p-3.5 rounded-xl border text-left text-sm font-semibold transition-all ${
                    feedback && opt === question.correctAnswer
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                      : 'bg-white/5 hover:bg-violet-500/20 border-white/10 text-slate-200'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {feedback && (
            <div
              className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                feedback.correct
                  ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                  : 'bg-rose-500/15 border-rose-400/50 text-rose-200'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-bold">
                {feedback.correct ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                <span>{feedback.message}</span>
              </div>
              <button
                type="button"
                onClick={() => nextQuestion()}
                className="px-4 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold text-white"
              >
                Next →
              </button>
            </div>
          )}
        </StudioCard>

        {/* Progress Graph */}
        <StudioCard className="lg:col-span-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-base font-bold">Ear Training Progress</h3>
              <p className="text-xs text-slate-400">Accuracy % across {totalAttempts} total answered drills</p>
            </div>
            <Sparkles className="w-4 h-4 text-violet-400" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={progressChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="category" stroke="#94a3b8" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#0f111d', borderRadius: 12, border: '1px solid #22d3ee' }} />
                <Bar dataKey="accuracy" name="Accuracy %" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </StudioCard>
      </div>
    </div>
  );
};
