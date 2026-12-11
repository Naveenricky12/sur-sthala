import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { THEORY_LESSONS } from '../data/lessons';
import { useStudio } from '../storage/studioStore';
import { PageHeader, StudioCard } from '../components/common/StudioCard';

const PIE_COLORS = ['#8b5cf6', '#22d3ee', '#ec4899', '#10b981', '#f59e0b', '#6366f1'];

export const ProgressReportsPage: React.FC = () => {
  const { state, totalPracticeHours, currentStreakDays } = useStudio();
  const [anchorNow] = useState(() => Date.now());

  const last14Days = useMemo(() => {
    const arr: { date: string; minutes: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(anchorNow);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const minutes = state.sessions
        .filter((s) => s.date.slice(0, 10) === key)
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      arr.push({
        date: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        minutes,
      });
    }
    return arr;
  }, [state.sessions, anchorNow]);

  const moduleBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    state.sessions.forEach((s) => {
      map.set(s.module, (map.get(s.module) ?? 0) + s.durationMinutes);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [state.sessions]);

  const vocalHistory = useMemo(
    () =>
      [...state.vocalLogs]
        .slice(0, 12)
        .reverse()
        .map((v, i) => ({
          session: `Run ${i + 1}`,
          accuracy: v.avgAccuracy,
          stability: v.stabilityScore,
        })),
    [state.vocalLogs],
  );

  const earAccuracy = useMemo(() => {
    const total = state.earTrainingHistory.length;
    const correct = state.earTrainingHistory.filter((e) => e.correct).length;
    return total > 0 ? Math.round((correct / total) * 100) : 0;
  }, [state.earTrainingHistory]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Progress Reports & Analytics"
        subtitle="Comprehensive metrics across your practice hours, instrument breakdown, vocal intonation, and theory mastery."
        badge="REPORTS"
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StudioCard>
          <div className="text-xs text-slate-400">Cumulative Hours</div>
          <div className="text-2xl font-extrabold font-mono-num mt-1">{totalPracticeHours} hrs</div>
        </StudioCard>
        <StudioCard>
          <div className="text-xs text-slate-400">Logged Sessions</div>
          <div className="text-2xl font-extrabold font-mono-num mt-1">{state.sessions.length}</div>
        </StudioCard>
        <StudioCard>
          <div className="text-xs text-slate-400">Ear Training Score</div>
          <div className="text-2xl font-extrabold font-mono-num mt-1">{earAccuracy}%</div>
        </StudioCard>
        <StudioCard>
          <div className="text-xs text-slate-400">Theory Completed</div>
          <div className="text-2xl font-extrabold font-mono-num mt-1">
            {Object.keys(state.completedLessons).length} / {THEORY_LESSONS.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Streak: {currentStreakDays} days</div>
        </StudioCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <StudioCard>
          <h3 className="text-base font-bold mb-1">14-Day Practice Consistency</h3>
          <p className="text-xs text-slate-400 mb-4">Daily minutes spent practicing across all studio tools</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={last14Days}>
                <defs>
                  <linearGradient id="reportArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#0f111d', borderRadius: 12, border: '1px solid #8b5cf6' }} />
                <Area type="monotone" dataKey="minutes" stroke="#8b5cf6" strokeWidth={2.5} fill="url(#reportArea)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </StudioCard>

        <StudioCard>
          <h3 className="text-base font-bold mb-1">Time Allocation by Module</h3>
          <p className="text-xs text-slate-400 mb-4">Minutes distribution across instruments and studios</p>
          {moduleBreakdown.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              Log practice sessions to view your instrument breakdown.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={moduleBreakdown} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={4}>
                    {moduleBreakdown.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#0f111d', borderRadius: 12, border: '1px solid #22d3ee' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </StudioCard>

        <StudioCard className="lg:col-span-2">
          <h3 className="text-base font-bold mb-1">Vocaler Pitch Accuracy & Stability History</h3>
          <p className="text-xs text-slate-400 mb-4">Real microphone analysis logs saved from Vocaler</p>
          {vocalHistory.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-slate-400">
              No saved Vocaler microphone runs yet. Save a pitch session inside Vocaler to track intonation progress.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={vocalHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="session" stroke="#94a3b8" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f111d', borderRadius: 12, border: '1px solid #22d3ee' }} />
                  <Bar dataKey="accuracy" name="Pitch Accuracy %" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="stability" name="Stability %" fill="#a855f7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </StudioCard>
      </div>
    </div>
  );
};
