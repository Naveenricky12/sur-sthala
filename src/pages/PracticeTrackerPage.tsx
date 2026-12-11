import React, { useState } from 'react';
import { Award, Calendar, CheckCircle2, Clock, Flame, Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useStudio } from '../storage/studioStore';
import { PageHeader, StudioCard } from '../components/common/StudioCard';

export const PracticeTrackerPage: React.FC = () => {
  const {
    state,
    timerRunning,
    timerSeconds,
    timerModule,
    startPracticeTimer,
    pausePracticeTimer,
    saveAndResetTimer,
    setTimerModule,
    logPracticeSession,
    deletePracticeSession,
    setDailyGoalMinutes,
    setWeeklyGoalMinutes,
    todayPracticeMinutes,
    weeklyPracticeMinutes,
    currentStreakDays,
    achievements,
  } = useStudio();

  const [manualModule, setManualModule] = useState('Vocaler');
  const [manualDuration, setManualDuration] = useState(20);
  const [manualNotes, setManualNotes] = useState('');
  const [timerNotes, setTimerNotes] = useState('Focused studio practice');

  const formatDuration = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map((n) => n.toString().padStart(2, '0')).join(':');
  };

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    logPracticeSession({
      module: manualModule,
      durationMinutes: manualDuration,
      notes: manualNotes.trim() || `${manualModule} practice`,
    });
    setManualNotes('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Music Practice Tracker"
        subtitle="Track live studio sessions, manage daily & weekly goals, maintain streaks, and unlock achievements."
        badge="ANALYTICS"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Live Stopwatch */}
        <StudioCard glow className="lg:col-span-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-violet-400">Live Practice Timer</span>
              <Clock className={`w-4 h-4 text-cyan-400 ${timerRunning ? 'animate-pulse' : ''}`} />
            </div>
            <div className="text-4xl font-extrabold font-mono-num tracking-tight text-center py-4 rounded-xl bg-black/25 border border-white/10">
              {formatDuration(timerSeconds)}
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Active Module</label>
                <select
                  value={timerModule}
                  onChange={(e) => setTimerModule(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm"
                >
                  <option value="General Practice">General Practice</option>
                  <option value="Vocaler">Vocaler (Vocal Pitch)</option>
                  <option value="Tanpura">Tanpura & Shruti</option>
                  <option value="Tala Studio">Tala & Jalra Studio</option>
                  <option value="Metronome">Metronome</option>
                  <option value="Piano">Piano / Keyboard</option>
                  <option value="Raga Explorer">Raga Practice</option>
                  <option value="Ear Training">Ear Training</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Session Notes</label>
                <input
                  type="text"
                  value={timerNotes}
                  onChange={(e) => setTimerNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => (timerRunning ? pausePracticeTimer() : startPracticeTimer())}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-sm font-bold"
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{timerRunning ? 'Pause' : 'Start'}</span>
            </button>
            <button
              type="button"
              onClick={() => saveAndResetTimer(timerNotes)}
              disabled={timerSeconds < 5}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-40 text-emerald-300 border border-emerald-500/30 text-sm font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Save</span>
            </button>
          </div>
        </StudioCard>

        {/* Goals & Custom Session Logger */}
        <StudioCard className="lg:col-span-2 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-xs text-slate-400">Daily Goal Progress</div>
              <div className="text-xl font-bold font-mono-num mt-1">
                {todayPracticeMinutes} / {state.dailyGoalMinutes}m
              </div>
              <input
                type="range"
                min={10}
                max={180}
                step={5}
                value={state.dailyGoalMinutes}
                onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                className="studio-slider w-full mt-2"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-xs text-slate-400">Weekly Goal Progress</div>
              <div className="text-xl font-bold font-mono-num mt-1">
                {weeklyPracticeMinutes} / {state.weeklyGoalMinutes}m
              </div>
              <input
                type="range"
                min={30}
                max={900}
                step={15}
                value={state.weeklyGoalMinutes}
                onChange={(e) => setWeeklyGoalMinutes(Number(e.target.value))}
                className="studio-slider w-full mt-2"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-gradient-to-br from-amber-500/15 to-orange-500/10 border border-amber-500/30">
              <div className="flex items-center gap-1.5 text-xs text-amber-300 font-semibold">
                <Flame className="w-4 h-4" />
                <span>Learning Streak</span>
              </div>
              <div className="text-2xl font-extrabold font-mono-num mt-1">{currentStreakDays} Days</div>
              <div className="text-[11px] text-slate-400 mt-1">Practice daily to keep your flame alive</div>
            </div>
          </div>

          <form onSubmit={handleManualAdd} className="pt-4 border-t border-white/10">
            <h3 className="text-sm font-bold mb-3">Log Custom Practice Session</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Tool / Topic</label>
                <select
                  value={manualModule}
                  onChange={(e) => setManualModule(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm"
                >
                  <option value="Vocaler">Vocaler</option>
                  <option value="Tala Studio">Tala Studio</option>
                  <option value="Jalra">Jalra Practice</option>
                  <option value="Metronome">Metronome</option>
                  <option value="Tanpura">Tanpura Riyaz</option>
                  <option value="Piano">Piano</option>
                  <option value="Raga Explorer">Raga Explorer</option>
                  <option value="Music Theory">Music Theory</option>
                  <option value="Ear Training">Ear Training</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Minutes</label>
                <input
                  type="number"
                  min={1}
                  max={360}
                  value={manualDuration}
                  onChange={(e) => setManualDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Practice Notes</label>
                <input
                  type="text"
                  placeholder="What did you work on?"
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm"
                />
              </div>
              <button
                type="submit"
                className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold"
              >
                <Plus className="w-4 h-4" />
                <span>Add Session</span>
              </button>
            </div>
          </form>
        </StudioCard>
      </div>

      {/* Achievements + Session History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <StudioCard>
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold">Studio Achievements</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {achievements.map((badge) => (
              <div
                key={badge.id}
                className={`p-3.5 rounded-xl border transition-all ${
                  badge.unlocked
                    ? 'bg-gradient-to-br from-violet-500/15 to-cyan-500/15 border-cyan-400/40'
                    : 'bg-white/5 border-white/10 opacity-55'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">{badge.title}</span>
                  {badge.unlocked && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                </div>
                <p className="text-xs text-slate-400 mt-1">{badge.description}</p>
              </div>
            ))}
          </div>
        </StudioCard>

        <StudioCard>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-cyan-400" />
              <h3 className="text-base font-bold">Session History ({state.sessions.length})</h3>
            </div>
          </div>
          <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
            {state.sessions.length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">
                No practice sessions logged yet. Start the timer or add a session above!
              </p>
            ) : (
              state.sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 border border-white/10"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold">{s.module}</span>
                      <span className="px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300 text-[11px] font-mono-num">
                        {s.durationMinutes} min
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">{s.notes}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {new Date(s.date).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deletePracticeSession(s.id)}
                    aria-label="Delete session"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </StudioCard>
      </div>
    </div>
  );
};
