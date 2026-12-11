import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  Flame,
  Heart,
  Play,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ALL_NAV_ITEMS, getNavItemByPath } from '../config/navigation';
import { THEORY_LESSONS } from '../data/lessons';
import { useStudio } from '../storage/studioStore';
import { NOTE_NAMES } from '../utils/musicTheory';
import { NavIcon } from '../components/common/NavIcon';
import { PageHeader, StudioCard } from '../components/common/StudioCard';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    state,
    totalPracticeHours,
    todayPracticeMinutes,
    weeklyPracticeMinutes,
    currentStreakDays,
    achievements,
    toggleFavoriteTool,
    logPracticeSession,
  } = useStudio();

  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [quickModule, setQuickModule] = useState('Vocaler');
  const [quickMins, setQuickMins] = useState(15);
  const [quickNotes, setQuickNotes] = useState('Daily scale & shruti alignment');
  const [anchorNow] = useState(() => Date.now());

  const dailyPct = Math.min(100, Math.round((todayPracticeMinutes / state.dailyGoalMinutes) * 100));
  const weeklyPct = Math.min(100, Math.round((weeklyPracticeMinutes / state.weeklyGoalMinutes) * 100));
  const completedCount = Object.keys(state.completedLessons).length;
  const lessonPct = Math.round((completedCount / THEORY_LESSONS.length) * 100);

  const nextLesson = useMemo(() => {
    return THEORY_LESSONS.find((l) => state.completedLessons[l.id] === undefined) ?? THEORY_LESSONS[0];
  }, [state.completedLessons]);

  const recommendedLessons = useMemo(() => {
    const uncompleted = THEORY_LESSONS.filter((l) => state.completedLessons[l.id] === undefined);
    return (uncompleted.length > 0 ? uncompleted : THEORY_LESSONS).slice(0, 3);
  }, [state.completedLessons]);

  // Last 7 days daily practice minutes (real data from sessions)
  const dailyChartData = useMemo(() => {
    const days: { day: string; minutes: number; goal: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(anchorNow);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { weekday: 'short' });
      const minutes = state.sessions
        .filter((s) => s.date.slice(0, 10) === key)
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      days.push({ day: label, minutes, goal: state.dailyGoalMinutes });
    }
    return days;
  }, [state.sessions, state.dailyGoalMinutes, anchorNow]);

  // Weekly / Monthly cumulative progress (last 4 weeks)
  const monthlyProgressData = useMemo(() => {
    const weeks: { week: string; minutes: number; lessons: number }[] = [];
    const now = new Date(anchorNow);
    for (let w = 3; w >= 0; w--) {
      const end = new Date(now);
      end.setDate(now.getDate() - w * 7);
      const start = new Date(end);
      start.setDate(end.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);

      const minutes = state.sessions
        .filter((s) => {
          const dt = new Date(s.date);
          return dt >= start && dt <= end;
        })
        .reduce((acc, s) => acc + s.durationMinutes, 0);

      weeks.push({
        week: w === 0 ? 'This Wk' : `Wk -${w}`,
        minutes,
        lessons: w === 0 ? completedCount : 0,
      });
    }
    return weeks;
  }, [state.sessions, completedCount, anchorNow]);

  // Vocal Pitch Accuracy + Rhythm Accuracy series (from real vocalLogs & sessions)
  const accuracyChartData = useMemo(() => {
    const combined: { label: string; vocalAccuracy: number | null; rhythmAccuracy: number | null }[] = [];
    const recentVocal = [...state.vocalLogs].slice(0, 8).reverse();
    const recentRhythm = [...state.sessions]
      .filter((s) => s.rhythmAccuracy !== undefined)
      .slice(0, 8)
      .reverse();

    const len = Math.max(recentVocal.length, recentRhythm.length);
    for (let i = 0; i < len; i++) {
      combined.push({
        label: `#${i + 1}`,
        vocalAccuracy: recentVocal[i]?.avgAccuracy ?? null,
        rhythmAccuracy: recentRhythm[i]?.rhythmAccuracy ?? null,
      });
    }
    return combined;
  }, [state.vocalLogs, state.sessions]);

  // Ear Training & Learning Performance by category
  const earPerformanceData = useMemo(() => {
    const categories = ['notes', 'intervals', 'chords', 'scales', 'rhythm'] as const;
    return categories.map((cat) => {
      const items = state.earTrainingHistory.filter((e) => e.category === cat);
      const correct = items.filter((e) => e.correct).length;
      const accuracy = items.length > 0 ? Math.round((correct / items.length) * 100) : 0;
      return {
        category: cat.charAt(0).toUpperCase() + cat.slice(1),
        accuracy,
        attempts: items.length,
      };
    });
  }, [state.earTrainingHistory]);

  const recentToolItems = useMemo(
    () => state.recentTools.map((r) => getNavItemByPath(r)).filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [state.recentTools],
  );

  const favoriteToolItems = useMemo(
    () => state.favoriteTools.map((r) => getNavItemByPath(r)).filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [state.favoriteTools],
  );

  const quickTools = ALL_NAV_ITEMS.filter((i) => i.path.startsWith('/tools/') || i.path.startsWith('/instruments/')).slice(
    0,
    8,
  );

  const handleQuickLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    logPracticeSession({
      module: quickModule,
      durationMinutes: quickMins,
      notes: quickNotes,
    });
    setQuickLogOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${state.profile.name}`}
        subtitle={`Your personal music studio • Shruti set to ${NOTE_NAMES[state.tonicPitchClass]} (${state.a4Hz} Hz) • ${completedCount}/${THEORY_LESSONS.length} Theory Lessons completed`}
        badge="STUDIO DASHBOARD"
        actions={
          <>
            <button
              type="button"
              onClick={() => setQuickLogOpen((o) => !o)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold transition-colors"
            >
              <Plus className="w-4 h-4 text-cyan-400" />
              <span>Log Practice</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/tools/vocaler')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-bold shadow-lg shadow-violet-500/25 hover:opacity-95 transition-opacity"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Launch Vocaler</span>
            </button>
          </>
        }
      />

      {quickLogOpen && (
        <StudioCard glow>
          <form onSubmit={handleQuickLogSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Module / Instrument</label>
              <select
                value={quickModule}
                onChange={(e) => setQuickModule(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-slate-200 dark:border-white/10 text-sm"
              >
                <option value="Vocaler">Vocaler</option>
                <option value="Tanpura">Tanpura & Shruti</option>
                <option value="Tala Studio">Tala & Jalra Studio</option>
                <option value="Metronome">Metronome</option>
                <option value="Piano">Piano / Keyboard</option>
                <option value="Raga Explorer">Raga Explorer</option>
                <option value="Ear Training">Ear Training</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Duration (minutes)</label>
              <input
                type="number"
                min={1}
                max={240}
                value={quickMins}
                onChange={(e) => setQuickMins(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-slate-200 dark:border-white/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Practice Notes</label>
              <input
                type="text"
                value={quickNotes}
                onChange={(e) => setQuickNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-slate-200 dark:border-white/10 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-sm font-bold"
            >
              Save Session
            </button>
          </form>
        </StudioCard>
      )}

      {/* Top KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StudioCard glow>
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Daily Practice Goal</div>
              <div className="text-2xl font-extrabold font-mono-num mt-1">
                {todayPracticeMinutes} <span className="text-sm font-normal text-slate-400">/ {state.dailyGoalMinutes} min</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-violet-500/15 flex items-center justify-center text-violet-400">
              <Target className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-500"
              style={{ width: `${dailyPct}%` }}
            />
          </div>
          <div className="mt-2 text-xs text-slate-400">{dailyPct}% of today&apos;s target</div>
        </StudioCard>

        <StudioCard>
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Practice Hours</div>
              <div className="text-2xl font-extrabold font-mono-num mt-1">{totalPracticeHours} hrs</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 flex items-center justify-center text-cyan-400">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 text-xs text-slate-400">
            Weekly total: <strong className="text-slate-200">{weeklyPracticeMinutes} min</strong> ({weeklyPct}% of{' '}
            {state.weeklyGoalMinutes}m goal)
          </div>
        </StudioCard>

        <StudioCard>
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Practice Streak</div>
              <div className="text-2xl font-extrabold font-mono-num mt-1">
                {currentStreakDays} {currentStreakDays === 1 ? 'Day' : 'Days'}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center text-amber-400">
              <Flame className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 text-xs text-slate-400">
            {achievements.filter((a) => a.unlocked).length} of {achievements.length} studio badges unlocked
          </div>
        </StudioCard>

        <StudioCard>
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Curriculum Progress</div>
              <div className="text-2xl font-extrabold font-mono-num mt-1">{lessonPct}%</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
              style={{ width: `${lessonPct}%` }}
            />
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {completedCount} / {THEORY_LESSONS.length} theory modules mastered
          </div>
        </StudioCard>
      </div>

      {/* Continue Learning + Quick Access Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <StudioCard glow className="lg:col-span-1 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-300 text-[11px] font-bold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>CONTINUE LEARNING</span>
            </div>
            <h2 className="text-xl font-bold">
              Lesson {nextLesson.order}: {nextLesson.title}
            </h2>
            <p className="text-sm text-slate-400 mt-2">{nextLesson.summary}</p>
            <div className="mt-4 flex items-center gap-3 text-xs text-slate-400">
              <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10">{nextLesson.category}</span>
              <span>~{nextLesson.durationMinutes} min</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/learn/theory?lesson=${nextLesson.id}`)}
            className="mt-6 w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-cyan-500 text-white text-sm font-bold transition-all"
          >
            <span>Resume Lesson</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </StudioCard>

        <StudioCard className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold">Quick Access Studio Tools</h3>
              <p className="text-xs text-slate-400">Jump straight into practice instruments and analyzers</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/analytics/tracker')}
              className="text-xs text-cyan-400 hover:underline font-medium"
            >
              Open Practice Timer
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quickTools.map((tool) => {
              const isFav = state.favoriteTools.includes(tool.path);
              return (
                <div
                  key={tool.path}
                  onClick={() => navigate(tool.path)}
                  className="group relative p-3.5 rounded-xl bg-slate-100/70 dark:bg-white/5 hover:bg-violet-500/15 border border-slate-200 dark:border-white/10 hover:border-violet-500/40 cursor-pointer transition-all"
                >
                  <button
                    type="button"
                    aria-label="Toggle favorite"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavoriteTool(tool.path);
                    }}
                    className="absolute top-2.5 right-2.5 text-slate-400 hover:text-rose-400"
                  >
                    <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                  </button>
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-600/20 to-cyan-500/20 flex items-center justify-center text-violet-400 group-hover:text-cyan-300 mb-2.5">
                    <NavIcon name={tool.iconName} className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-bold truncate">{tool.label}</div>
                  <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">{tool.description}</div>
                </div>
              );
            })}
          </div>
        </StudioCard>
      </div>

      {/* Interactive Recharts Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <StudioCard>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold">Daily Practice Time (Last 7 Days)</h3>
              <p className="text-xs text-slate-400">Minutes logged per day vs. {state.dailyGoalMinutes}m goal</p>
            </div>
            <TrendingUp className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f111d',
                    border: '1px solid rgba(139,92,246,0.35)',
                    borderRadius: 12,
                    color: '#fff',
                  }}
                />
                <Bar dataKey="minutes" name="Minutes" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </StudioCard>

        <StudioCard>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold">Monthly Learning Progress (4 Weeks)</h3>
              <p className="text-xs text-slate-400">Practice minutes trend across recent weeks</p>
            </div>
            <Award className="w-4 h-4 text-violet-400" />
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyProgressData}>
                <defs>
                  <linearGradient id="monthGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="week" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f111d',
                    border: '1px solid rgba(34,211,238,0.35)',
                    borderRadius: 12,
                    color: '#fff',
                  }}
                />
                <Area type="monotone" dataKey="minutes" name="Minutes" stroke="#22d3ee" strokeWidth={2.5} fill="url(#monthGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </StudioCard>

        <StudioCard>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold">Vocal Pitch & Rhythm Accuracy</h3>
              <p className="text-xs text-slate-400">Real measurements saved from Vocaler & Rhythm sessions</p>
            </div>
          </div>
          {accuracyChartData.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-center px-6 rounded-xl bg-white/5 border border-dashed border-white/10">
              <p className="text-sm text-slate-400">No vocal pitch or rhythm accuracy logs recorded yet.</p>
              <button
                type="button"
                onClick={() => navigate('/tools/vocaler')}
                className="mt-3 px-3.5 py-1.5 rounded-lg bg-violet-600/20 text-violet-300 border border-violet-500/30 text-xs font-semibold"
              >
                Open Vocaler to Measure Real Pitch
              </button>
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={accuracyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f111d',
                      border: '1px solid rgba(139,92,246,0.35)',
                      borderRadius: 12,
                      color: '#fff',
                    }}
                  />
                  <Line type="monotone" dataKey="vocalAccuracy" name="Vocal Pitch %" stroke="#22d3ee" strokeWidth={2.5} connectNulls />
                  <Line type="monotone" dataKey="rhythmAccuracy" name="Rhythm %" stroke="#a855f7" strokeWidth={2.5} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </StudioCard>

        <StudioCard>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold">Ear Training & Learning Performance</h3>
              <p className="text-xs text-slate-400">Accuracy % across Notes, Intervals, Chords, Scales & Rhythm</p>
            </div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={earPerformanceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="category" stroke="#94a3b8" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f111d',
                    border: '1px solid rgba(34,211,238,0.35)',
                    borderRadius: 12,
                    color: '#fff',
                  }}
                />
                <Bar dataKey="accuracy" name="Accuracy %" fill="#06b6d4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </StudioCard>
      </div>

      {/* Recently Used, Favorite Instruments, Recommended Lessons */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <StudioCard>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">Recently Used Tools</h3>
          <div className="space-y-2">
            {recentToolItems.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-white/5 hover:bg-violet-500/15 border border-white/5 text-left transition-colors"
              >
                <NavIcon name={item.iconName} className="w-4 h-4 text-cyan-400" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold truncate">{item.label}</div>
                  <div className="text-[11px] text-slate-400 truncate">{item.description}</div>
                </div>
              </button>
            ))}
          </div>
        </StudioCard>

        <StudioCard>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">Favorite Instruments & Tools</h3>
          <div className="space-y-2">
            {favoriteToolItems.length === 0 ? (
              <p className="text-xs text-slate-400">Click the heart icon on any quick tool to pin your favorites.</p>
            ) : (
              favoriteToolItems.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-white/5 hover:bg-violet-500/15 border border-white/5 text-left transition-colors"
                >
                  <NavIcon name={item.iconName} className="w-4 h-4 text-rose-400" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">{item.label}</div>
                    <div className="text-[11px] text-slate-400 truncate">{item.description}</div>
                  </div>
                </button>
              ))
            )}
          </div>
        </StudioCard>

        <StudioCard>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">Recommended Lessons</h3>
          <div className="space-y-2">
            {recommendedLessons.map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => navigate(`/learn/theory?lesson=${lesson.id}`)}
                className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/5 hover:bg-cyan-500/15 border border-white/5 text-left transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">
                    {lesson.order}. {lesson.title}
                  </div>
                  <div className="text-[11px] text-slate-400">{lesson.category} • {lesson.durationMinutes} min</div>
                </div>
                <ArrowRight className="w-4 h-4 text-violet-400 shrink-0" />
              </button>
            ))}
          </div>
        </StudioCard>
      </div>
    </div>
  );
};
