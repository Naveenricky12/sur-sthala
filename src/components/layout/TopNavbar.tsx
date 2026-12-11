import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Clock,
  Keyboard,
  Menu,
  Moon,
  Search,
  Sun,
  User,
  X,
} from 'lucide-react';
import { ALL_NAV_ITEMS } from '../../config/navigation';
import { RAGAS } from '../../data/ragas';
import { THEORY_LESSONS } from '../../data/lessons';
import { useStudio } from '../../storage/studioStore';
import { NOTE_NAMES } from '../../utils/musicTheory';
import { NavIcon } from '../common/NavIcon';

interface TopNavbarProps {
  onOpenMobileMenu: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({ onOpenMobileMenu }) => {
  const navigate = useNavigate();
  const {
    state,
    toggleTheme,
    setTonicPitchClass,
    markAllNotificationsRead,
    timerRunning,
    timerSeconds,
    startPracticeTimer,
    pausePracticeTimer,
  } = useStudio();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === '?' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setShortcutsOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const tools = ALL_NAV_ITEMS.filter(
      (item) => !q || item.label.toLowerCase().includes(q) || item.description.toLowerCase().includes(q),
    ).map((item) => ({
      type: 'Module' as const,
      title: item.label,
      subtitle: item.description,
      route: item.path,
      iconName: item.iconName,
    }));

    const ragas = RAGAS.filter(
      (r) => !q || r.name.toLowerCase().includes(q) || r.melakarta.toLowerCase().includes(q),
    ).map((r) => ({
      type: 'Raga' as const,
      title: r.name,
      subtitle: `${r.melakarta} • ${r.mood}`,
      route: `/learn/ragas?raga=${r.id}`,
      iconName: 'Compass',
    }));

    const lessons = THEORY_LESSONS.filter(
      (l) => !q || l.title.toLowerCase().includes(q) || l.summary.toLowerCase().includes(q),
    ).map((l) => ({
      type: 'Lesson' as const,
      title: `${l.order}. ${l.title}`,
      subtitle: l.summary,
      route: `/learn/theory?lesson=${l.id}`,
      iconName: 'BookOpen',
    }));

    return [...tools, ...ragas, ...lessons].slice(0, 12);
  }, [searchQuery]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <>
      <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 flex items-center justify-between gap-3 bg-white/75 dark:bg-[#090b13]/80 backdrop-blur-xl border-b border-slate-200 dark:border-white/10">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open menu"
            className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Search trigger */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2.5 w-full max-w-md px-3.5 py-2 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm text-slate-500 dark:text-slate-400 hover:border-violet-500/40 transition-colors"
          >
            <Search className="w-4 h-4 text-violet-500 shrink-0" />
            <span className="truncate flex-1 text-left">Search ragas, lessons, instruments, tools...</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono-num rounded bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          {/* Quick Shruti / Tonic Selector */}
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Shruti (Sa):</span>
            <select
              aria-label="Global Tonic Shruti"
              value={state.tonicPitchClass}
              onChange={(e) => setTonicPitchClass(Number(e.target.value))}
              className="bg-transparent font-bold text-violet-600 dark:text-cyan-300 focus:outline-none cursor-pointer"
            >
              {NOTE_NAMES.map((n, idx) => (
                <option key={n} value={idx} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                  {n}
                </option>
              ))}
            </select>
          </div>

          {/* Quick Practice Timer Pill */}
          <button
            type="button"
            onClick={() => (timerRunning ? pausePracticeTimer() : startPracticeTimer())}
            title="Click to start/pause practice stopwatch"
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-mono-num transition-all ${
              timerRunning
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-violet-500/40'
            }`}
          >
            <Clock className={`w-3.5 h-3.5 ${timerRunning ? 'animate-pulse' : ''}`} />
            <span>{formatTimer(timerSeconds)}</span>
          </button>

          {/* Keyboard shortcuts button */}
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            title="Keyboard Shortcuts (?)"
            className="hidden sm:flex w-9 h-9 rounded-xl items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 border border-transparent hover:border-white/10"
          >
            <Keyboard className="w-4 h-4" />
          </button>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            title={`Switch to ${state.theme === 'dark' ? 'light' : 'dark'} theme`}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 border border-transparent hover:border-white/10"
          >
            {state.theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-violet-600" />}
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((o) => !o);
                setProfileOpen(false);
              }}
              aria-label="Notifications"
              className="relative w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-400 ring-2 ring-slate-950" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl studio-panel-glow p-3 z-50">
                <div className="flex items-center justify-between mb-2 pb-2 border-b border-white/10">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Notifications</span>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs text-violet-400 hover:text-cyan-300"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {state.notifications.slice(0, 6).map((n) => (
                    <div
                      key={n.id}
                      className={`p-2.5 rounded-xl text-xs ${
                        n.read ? 'bg-white/5 opacity-75' : 'bg-violet-500/10 border border-violet-500/25'
                      }`}
                    >
                      <div className="font-semibold text-slate-900 dark:text-white">{n.title}</div>
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5">{n.message}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Profile menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((o) => !o);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-xl bg-gradient-to-r from-violet-600/15 to-cyan-500/15 border border-violet-500/30 hover:border-cyan-400/50 transition-all"
            >
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-400 flex items-center justify-center text-white text-xs font-bold">
                {state.profile.name.slice(0, 1).toUpperCase()}
              </div>
              <span className="hidden sm:inline text-xs font-semibold max-w-[100px] truncate">
                {state.profile.name}
              </span>
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl studio-panel-glow p-3 z-50">
                <div className="flex items-center gap-2.5 pb-2.5 mb-2 border-b border-white/10">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-cyan-400 flex items-center justify-center text-white">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{state.profile.name}</div>
                    <div className="text-xs text-slate-400 truncate">{state.profile.role}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/analytics/tracker');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs hover:bg-white/10 transition-colors"
                >
                  Practice Tracker & Streak
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/settings');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs hover:bg-white/10 transition-colors"
                >
                  Profile, Shruti & Settings
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Global Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl studio-panel-glow overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
              <Search className="w-5 h-5 text-violet-400" />
              <input
                autoFocus
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tools, ragas, music theory lessons..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {searchResults.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-400">No matches found.</div>
              ) : (
                searchResults.map((res, i) => (
                  <button
                    key={`${res.route}-${i}`}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery('');
                      navigate(res.route);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-violet-500/15 text-left transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-cyan-400 shrink-0">
                      <NavIcon name={res.iconName} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold truncate">{res.title}</div>
                      <div className="text-xs text-slate-400 truncate">{res.subtitle}</div>
                    </div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white/5 text-slate-400">
                      {res.type}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Modal */}
      {shortcutsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl studio-panel-glow p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">Studio Keyboard Shortcuts</h3>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-sm">
              {[
                ['Ctrl / Cmd + K', 'Open Global Search'],
                ['?', 'Toggle Shortcuts Guide'],
                ['Z – M', 'Lower Octave Piano Keys (Piano / Keyboard)'],
                ['Q – I', 'Upper Octave Piano Keys (Piano / Keyboard)'],
                ['[ / ]', 'Shift Keyboard Typing Octave Down / Up'],
                ['Space', 'Start / Pause Metronome (when on Metronome)'],
                ['Esc', 'Close Modals & Menus'],
              ].map(([key, desc]) => (
                <div key={key} className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
                  <span className="text-slate-400">{desc}</span>
                  <kbd className="px-2 py-0.5 text-xs font-mono-num rounded bg-white/10 border border-white/15">{key}</kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
