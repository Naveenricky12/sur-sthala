import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { TalaDefinition } from '../data/talas';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type ThemeMode = 'dark' | 'light';
export type NotationSystem = 'both' | 'western' | 'carnatic' | 'hindustani';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'Beginner' | 'Intermediate' | 'Vocalist' | 'Instrumentalist' | 'Producer';
  isGuest: boolean;
  joinedAt: string;
}

export interface PracticeSession {
  id: string;
  date: string; // ISO string
  module: string;
  durationMinutes: number;
  notes: string;
  pitchAccuracy?: number;
  rhythmAccuracy?: number;
}

export interface EarTrainingAttempt {
  id: string;
  date: string;
  category: 'notes' | 'intervals' | 'chords' | 'scales' | 'rhythm' | 'pitch-match';
  difficulty: 'easy' | 'medium' | 'hard';
  correct: boolean;
}

export interface VocalCheckLog {
  id: string;
  date: string;
  exercise: string;
  avgAccuracy: number;
  stabilityScore: number;
  rangeMinHz: number;
  rangeMaxHz: number;
}

export interface StudioNotification {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  type: 'achievement' | 'goal' | 'info';
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export interface StudioState {
  profile: UserProfile;
  theme: ThemeMode;
  tonicPitchClass: number;
  a4Hz: number;
  dailyGoalMinutes: number;
  weeklyGoalMinutes: number;
  notationSystem: NotationSystem;
  sidebarCollapsed: boolean;
  sessions: PracticeSession[];
  completedLessons: Record<string, number>; // lessonId -> best quiz score %
  earTrainingHistory: EarTrainingAttempt[];
  vocalLogs: VocalCheckLog[];
  customTalas: TalaDefinition[];
  favoriteTools: string[];
  recentTools: string[];
  notifications: StudioNotification[];
  supabaseConfig: SupabaseConfig;
}

const STORAGE_KEY = 'sur-sthala-studio-v1';

const DEFAULT_STATE: StudioState = {
  profile: {
    id: 'local-musician',
    name: 'Studio Musician',
    email: 'musician@sursthala.studio',
    role: 'Beginner',
    isGuest: true,
    joinedAt: new Date().toISOString(),
  },
  theme: 'dark',
  tonicPitchClass: 0, // C
  a4Hz: 440,
  dailyGoalMinutes: 30,
  weeklyGoalMinutes: 180,
  notationSystem: 'both',
  sidebarCollapsed: false,
  sessions: [],
  completedLessons: {},
  earTrainingHistory: [],
  vocalLogs: [],
  customTalas: [],
  favoriteTools: ['/tools/vocaler', '/tools/tanpura', '/instruments/piano', '/learn/ragas'],
  recentTools: ['/tools/vocaler', '/tools/tala', '/tools/metronome', '/learn/theory'],
  notifications: [
    {
      id: 'welcome-1',
      title: 'Welcome to SUR STHALA',
      message: 'Set your Shruti (tonic) in the top bar or explore Ragas, Vocaler, and Tala Studio.',
      createdAt: new Date().toISOString(),
      read: false,
      type: 'info',
    },
  ],
  supabaseConfig: {
    url: '',
    anonKey: '',
  },
};

function loadInitialState(): StudioState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StudioState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      profile: { ...DEFAULT_STATE.profile, ...(parsed.profile ?? {}) },
      supabaseConfig: { ...DEFAULT_STATE.supabaseConfig, ...(parsed.supabaseConfig ?? {}) },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

interface StudioContextValue {
  state: StudioState;
  supabaseClient: SupabaseClient | null;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setTonicPitchClass: (pc: number) => void;
  setA4Hz: (hz: number) => void;
  setDailyGoalMinutes: (mins: number) => void;
  setWeeklyGoalMinutes: (mins: number) => void;
  setNotationSystem: (sys: NotationSystem) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  updateProfile: (partial: Partial<UserProfile>) => void;
  signInProfile: (name: string, email: string, role: UserProfile['role']) => void;
  signOutToGuest: () => void;
  logPracticeSession: (session: Omit<PracticeSession, 'id' | 'date'> & { date?: string }) => void;
  deletePracticeSession: (id: string) => void;
  markLessonCompleted: (lessonId: string, scorePercent: number) => void;
  logEarTrainingAttempt: (attempt: Omit<EarTrainingAttempt, 'id' | 'date'>) => void;
  logVocalSession: (log: Omit<VocalCheckLog, 'id' | 'date'>) => void;
  addCustomTala: (tala: TalaDefinition) => void;
  deleteCustomTala: (id: string) => void;
  toggleFavoriteTool: (route: string) => void;
  trackToolVisit: (route: string) => void;
  markAllNotificationsRead: () => void;
  setSupabaseConfig: (cfg: SupabaseConfig) => void;
  resetAllData: () => void;
  importStateJson: (jsonText: string) => boolean;
  // Active live practice stopwatch
  timerRunning: boolean;
  timerSeconds: number;
  timerModule: string;
  startPracticeTimer: (moduleName?: string) => void;
  pausePracticeTimer: () => void;
  saveAndResetTimer: (notes?: string) => void;
  setTimerModule: (moduleName: string) => void;
  // Derived analytics
  totalPracticeHours: number;
  todayPracticeMinutes: number;
  weeklyPracticeMinutes: number;
  currentStreakDays: number;
  achievements: AchievementBadge[];
}

const StudioContext = createContext<StudioContextValue | null>(null);

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<StudioState>(loadInitialState);

  // Live practice timer
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerModule, setTimerModule] = useState('General Practice');
  const [anchorNow] = useState(() => Date.now());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full fallback
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const supabaseClient = useMemo(() => {
    if (state.supabaseConfig.url.trim() && state.supabaseConfig.anonKey.trim()) {
      try {
        return createClient(state.supabaseConfig.url.trim(), state.supabaseConfig.anonKey.trim());
      } catch {
        return null;
      }
    }
    return null;
  }, [state.supabaseConfig]);

  const pushNotification = useCallback(
    (title: string, message: string, type: StudioNotification['type'] = 'info') => {
      setState((prev) => ({
        ...prev,
        notifications: [
          {
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title,
            message,
            createdAt: new Date().toISOString(),
            read: false,
            type,
          },
          ...prev.notifications,
        ].slice(0, 25),
      }));
    },
    [],
  );

  const setTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const setTonicPitchClass = useCallback((tonicPitchClass: number) => {
    setState((prev) => ({ ...prev, tonicPitchClass: ((tonicPitchClass % 12) + 12) % 12 }));
  }, []);

  const setA4Hz = useCallback((a4Hz: number) => {
    setState((prev) => ({ ...prev, a4Hz }));
  }, []);

  const setDailyGoalMinutes = useCallback((dailyGoalMinutes: number) => {
    setState((prev) => ({ ...prev, dailyGoalMinutes: Math.max(5, Math.min(360, dailyGoalMinutes)) }));
  }, []);

  const setWeeklyGoalMinutes = useCallback((weeklyGoalMinutes: number) => {
    setState((prev) => ({ ...prev, weeklyGoalMinutes: Math.max(15, Math.min(2400, weeklyGoalMinutes)) }));
  }, []);

  const setNotationSystem = useCallback((notationSystem: NotationSystem) => {
    setState((prev) => ({ ...prev, notationSystem }));
  }, []);

  const setSidebarCollapsed = useCallback((sidebarCollapsed: boolean) => {
    setState((prev) => ({ ...prev, sidebarCollapsed }));
  }, []);

  const updateProfile = useCallback((partial: Partial<UserProfile>) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...partial } }));
  }, []);

  const signInProfile = useCallback(
    (name: string, email: string, role: UserProfile['role']) => {
      setState((prev) => ({
        ...prev,
        profile: {
          id: `user-${email.toLowerCase().replace(/[^a-z0-9]/g, '') || 'studio'}`,
          name: name.trim() || 'Studio Musician',
          email: email.trim() || 'musician@sursthala.studio',
          role,
          isGuest: false,
          joinedAt: new Date().toISOString(),
        },
      }));
      pushNotification('Studio Profile Active', `Signed in as ${name.trim() || 'Studio Musician'}.`, 'info');
    },
    [pushNotification],
  );

  const signOutToGuest = useCallback(() => {
    setState((prev) => ({
      ...prev,
      profile: { ...DEFAULT_STATE.profile, joinedAt: new Date().toISOString() },
    }));
  }, []);

  const logPracticeSession = useCallback(
    (session: Omit<PracticeSession, 'id' | 'date'> & { date?: string }) => {
      const entry: PracticeSession = {
        id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date: session.date ?? new Date().toISOString(),
        module: session.module,
        durationMinutes: Math.max(1, Math.round(session.durationMinutes)),
        notes: session.notes,
        pitchAccuracy: session.pitchAccuracy,
        rhythmAccuracy: session.rhythmAccuracy,
      };
      setState((prev) => ({
        ...prev,
        sessions: [entry, ...prev.sessions],
      }));
      pushNotification(
        'Practice Session Logged',
        `${entry.durationMinutes} min in ${entry.module} saved to your studio log.`,
        'goal',
      );
    },
    [pushNotification],
  );

  const deletePracticeSession = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== id),
    }));
  }, []);

  const markLessonCompleted = useCallback(
    (lessonId: string, scorePercent: number) => {
      setState((prev) => {
        const best = Math.max(prev.completedLessons[lessonId] ?? 0, scorePercent);
        return {
          ...prev,
          completedLessons: {
            ...prev.completedLessons,
            [lessonId]: best,
          },
        };
      });
      pushNotification('Lesson Completed', `Quiz score: ${scorePercent}% recorded.`, 'achievement');
    },
    [pushNotification],
  );

  const logEarTrainingAttempt = useCallback((attempt: Omit<EarTrainingAttempt, 'id' | 'date'>) => {
    setState((prev) => ({
      ...prev,
      earTrainingHistory: [
        {
          id: `ear-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          date: new Date().toISOString(),
          ...attempt,
        },
        ...prev.earTrainingHistory,
      ].slice(0, 250),
    }));
  }, []);

  const logVocalSession = useCallback((log: Omit<VocalCheckLog, 'id' | 'date'>) => {
    setState((prev) => ({
      ...prev,
      vocalLogs: [
        {
          id: `vox-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          date: new Date().toISOString(),
          ...log,
        },
        ...prev.vocalLogs,
      ].slice(0, 100),
    }));
  }, []);

  const addCustomTala = useCallback((tala: TalaDefinition) => {
    setState((prev) => ({
      ...prev,
      customTalas: [tala, ...prev.customTalas.filter((t) => t.id !== tala.id)],
    }));
  }, []);

  const deleteCustomTala = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customTalas: prev.customTalas.filter((t) => t.id !== id),
    }));
  }, []);

  const toggleFavoriteTool = useCallback((route: string) => {
    setState((prev) => {
      const exists = prev.favoriteTools.includes(route);
      return {
        ...prev,
        favoriteTools: exists
          ? prev.favoriteTools.filter((r) => r !== route)
          : [route, ...prev.favoriteTools].slice(0, 8),
      };
    });
  }, []);

  const trackToolVisit = useCallback((route: string) => {
    if (route === '/' || route === '/settings') return;
    setState((prev) => {
      const filtered = prev.recentTools.filter((r) => r !== route);
      return {
        ...prev,
        recentTools: [route, ...filtered].slice(0, 6),
      };
    });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const setSupabaseConfig = useCallback((supabaseConfig: SupabaseConfig) => {
    setState((prev) => ({ ...prev, supabaseConfig }));
  }, []);

  const resetAllData = useCallback(() => {
    setState(DEFAULT_STATE);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const importStateJson = useCallback((jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<StudioState>;
      if (!parsed || typeof parsed !== 'object') return false;
      setState({
        ...DEFAULT_STATE,
        ...parsed,
        profile: { ...DEFAULT_STATE.profile, ...(parsed.profile ?? {}) },
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const startPracticeTimer = useCallback((moduleName?: string) => {
    if (moduleName) setTimerModule(moduleName);
    setTimerRunning(true);
  }, []);

  const pausePracticeTimer = useCallback(() => {
    setTimerRunning(false);
  }, []);

  const saveAndResetTimer = useCallback(
    (notes = 'Timed studio practice session') => {
      const mins = Math.max(1, Math.round(timerSeconds / 60));
      if (timerSeconds >= 5) {
        logPracticeSession({
          module: timerModule,
          durationMinutes: mins,
          notes,
        });
      }
      setTimerRunning(false);
      setTimerSeconds(0);
    },
    [logPracticeSession, timerModule, timerSeconds],
  );

  // Derived metrics
  const { totalPracticeHours, todayPracticeMinutes, weeklyPracticeMinutes, currentStreakDays } = useMemo(() => {
    const totalMin = state.sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const now = new Date(anchorNow);
    const todayKey = now.toISOString().slice(0, 10);
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 6);
    weekAgo.setHours(0, 0, 0, 0);

    let todayMin = 0;
    let weekMin = 0;
    const activeDaySet = new Set<string>();

    state.sessions.forEach((s) => {
      const d = new Date(s.date);
      const dayKey = s.date.slice(0, 10);
      activeDaySet.add(dayKey);
      if (dayKey === todayKey) todayMin += s.durationMinutes;
      if (d >= weekAgo) weekMin += s.durationMinutes;
    });

    // Calculate streak
    let streak = 0;
    const cursor = new Date(anchorNow);
    if (!activeDaySet.has(cursor.toISOString().slice(0, 10))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (activeDaySet.has(cursor.toISOString().slice(0, 10))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    return {
      totalPracticeHours: Number((totalMin / 60).toFixed(1)),
      todayPracticeMinutes: todayMin,
      weeklyPracticeMinutes: weekMin,
      currentStreakDays: streak,
    };
  }, [state.sessions, anchorNow]);

  const achievements = useMemo<AchievementBadge[]>(() => {
    const lessonCount = Object.keys(state.completedLessons).length;
    const bestVocal = state.vocalLogs.reduce((m, v) => Math.max(m, v.avgAccuracy), 0);
    const earCorrect = state.earTrainingHistory.filter((e) => e.correct).length;
    return [
      {
        id: 'first-session',
        title: 'First Studio Session',
        description: 'Log your first practice session in SUR STHALA.',
        icon: 'Flame',
        unlocked: state.sessions.length >= 1,
      },
      {
        id: 'pitch-sharp',
        title: 'Swara Precision',
        description: 'Score 90%+ vocal pitch accuracy in Vocaler.',
        icon: 'Mic',
        unlocked: bestVocal >= 90,
      },
      {
        id: 'theory-scholar',
        title: 'Theory Apprentice',
        description: 'Complete at least 5 Music Theory lessons.',
        icon: 'BookOpen',
        unlocked: lessonCount >= 5,
      },
      {
        id: 'golden-ear',
        title: 'Golden Ear',
        description: 'Answer 15 Ear Training challenges accurately.',
        icon: 'Ear',
        unlocked: earCorrect >= 15,
      },
      {
        id: 'streak-3',
        title: 'Consistent Artist',
        description: 'Maintain a 3-day practice streak.',
        icon: 'Calendar',
        unlocked: currentStreakDays >= 3,
      },
      {
        id: 'tala-creator',
        title: 'Laya Architect',
        description: 'Create a custom Tala pattern in Tala Studio.',
        icon: 'Disc',
        unlocked: state.customTalas.length >= 1,
      },
    ];
  }, [state.completedLessons, state.vocalLogs, state.earTrainingHistory, currentStreakDays, state.sessions.length, state.customTalas.length]);

  const value: StudioContextValue = {
    state,
    supabaseClient,
    setTheme,
    toggleTheme,
    setTonicPitchClass,
    setA4Hz,
    setDailyGoalMinutes,
    setWeeklyGoalMinutes,
    setNotationSystem,
    setSidebarCollapsed,
    updateProfile,
    signInProfile,
    signOutToGuest,
    logPracticeSession,
    deletePracticeSession,
    markLessonCompleted,
    logEarTrainingAttempt,
    logVocalSession,
    addCustomTala,
    deleteCustomTala,
    toggleFavoriteTool,
    trackToolVisit,
    markAllNotificationsRead,
    setSupabaseConfig,
    resetAllData,
    importStateJson,
    timerRunning,
    timerSeconds,
    timerModule,
    startPracticeTimer,
    pausePracticeTimer,
    saveAndResetTimer,
    setTimerModule,
    totalPracticeHours,
    todayPracticeMinutes,
    weeklyPracticeMinutes,
    currentStreakDays,
    achievements,
  };

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
};

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}
