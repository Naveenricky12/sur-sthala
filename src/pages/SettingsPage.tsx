import React, { useState } from 'react';
import { Database, Download, LogOut, Moon, RotateCcw, Sun, Upload, UserCheck } from 'lucide-react';
import { useStudio, type NotationSystem, type UserProfile } from '../storage/studioStore';
import { NOTE_NAMES } from '../utils/musicTheory';
import { PageHeader, StudioCard } from '../components/common/StudioCard';

export const SettingsPage: React.FC = () => {
  const {
    state,
    supabaseClient,
    setTheme,
    setTonicPitchClass,
    setA4Hz,
    setNotationSystem,
    setDailyGoalMinutes,
    setWeeklyGoalMinutes,
    signInProfile,
    signOutToGuest,
    setSupabaseConfig,
    resetAllData,
    importStateJson,
  } = useStudio();

  const [nameInput, setNameInput] = useState(state.profile.name);
  const [emailInput, setEmailInput] = useState(state.profile.email);
  const [roleInput, setRoleInput] = useState<UserProfile['role']>(state.profile.role);

  const [sbUrl, setSbUrl] = useState(state.supabaseConfig.url);
  const [sbKey, setSbKey] = useState(state.supabaseConfig.anonKey);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    signInProfile(nameInput, emailInput, roleInput);
    setStatusMessage('Studio profile saved!');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sur-sthala-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importStateJson(String(reader.result ?? ''));
      setStatusMessage(ok ? 'Backup imported successfully!' : 'Invalid JSON backup file.');
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Studio Settings & Profile"
        subtitle="Manage your musician account, global Shruti/A4 calibration, theme, goals, and persistent storage."
        badge="PREFERENCES"
      />

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs font-semibold text-emerald-200">
          {statusMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Musician Profile & Auth */}
        <StudioCard glow>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-violet-400" />
              <h3 className="text-base font-bold">Musician Profile & Studio Account</h3>
            </div>
            {!state.profile.isGuest && (
              <button
                type="button"
                onClick={() => {
                  signOutToGuest();
                  setStatusMessage('Switched to guest profile.');
                }}
                className="flex items-center gap-1 text-xs text-rose-400 hover:underline"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            )}
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Display Name</label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Email</label>
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Skill / Focus</label>
              <select
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value as UserProfile['role'])}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm"
              >
                <option value="Beginner" className="bg-slate-900">Beginner</option>
                <option value="Intermediate" className="bg-slate-900">Intermediate</option>
                <option value="Vocalist" className="bg-slate-900">Vocalist</option>
                <option value="Instrumentalist" className="bg-slate-900">Instrumentalist</option>
                <option value="Producer" className="bg-slate-900">Producer</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-sm font-bold"
            >
              Save Studio Account
            </button>
          </form>
        </StudioCard>

        {/* Audio Calibration & Appearance */}
        <StudioCard className="space-y-4">
          <h3 className="text-base font-bold">Musical Calibration & Appearance</h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Default Shruti (Sa)</label>
              <select
                value={state.tonicPitchClass}
                onChange={(e) => setTonicPitchClass(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm font-bold"
              >
                {NOTE_NAMES.map((n, idx) => (
                  <option key={n} value={idx} className="bg-slate-900">
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Concert Pitch (A4 Hz)</label>
              <select
                value={state.a4Hz}
                onChange={(e) => setA4Hz(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm font-bold"
              >
                <option value={440} className="bg-slate-900">440 Hz (Standard)</option>
                <option value={432} className="bg-slate-900">432 Hz (Verdi / Warm)</option>
                <option value={442} className="bg-slate-900">442 Hz (Orchestral)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Notation Display</label>
              <select
                value={state.notationSystem}
                onChange={(e) => setNotationSystem(e.target.value as NotationSystem)}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm"
              >
                <option value="both" className="bg-slate-900">Western + Indian Swaras</option>
                <option value="western" className="bg-slate-900">Western Only</option>
                <option value="carnatic" className="bg-slate-900">Carnatic Swaras</option>
                <option value="hindustani" className="bg-slate-900">Hindustani Swaras</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Theme Mode</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold border ${
                    state.theme === 'dark' ? 'bg-violet-600/30 border-violet-400 text-white' : 'bg-white/5 border-white/10'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold border ${
                    state.theme === 'light' ? 'bg-cyan-500/25 border-cyan-400 text-slate-900' : 'bg-white/5 border-white/10'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Daily Goal (min)</label>
              <input
                type="number"
                min={5}
                max={360}
                value={state.dailyGoalMinutes}
                onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Weekly Goal (min)</label>
              <input
                type="number"
                min={15}
                max={2400}
                value={state.weeklyGoalMinutes}
                onChange={(e) => setWeeklyGoalMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-sm"
              />
            </div>
          </div>
        </StudioCard>

        {/* Optional Supabase Cloud Sync */}
        <StudioCard className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-cyan-400" />
              <h3 className="text-base font-bold">Optional Supabase Backend Sync</h3>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                supabaseClient ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-400'
              }`}
            >
              {supabaseClient ? 'Configured' : 'Local-First Active'}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            SUR STHALA stores all progress, sessions, and vocal recordings locally out of the box. Optionally connect your own Supabase project URL & anon key below.
          </p>
          <input
            type="url"
            placeholder="https://your-project.supabase.co"
            value={sbUrl}
            onChange={(e) => setSbUrl(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-xs"
          />
          <input
            type="password"
            placeholder="Supabase Anon Public Key"
            value={sbKey}
            onChange={(e) => setSbKey(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-black/40 border border-white/10 text-xs"
          />
          <button
            type="button"
            onClick={() => {
              setSupabaseConfig({ url: sbUrl, anonKey: sbKey });
              setStatusMessage('Supabase configuration saved.');
            }}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold"
          >
            Save Connection Settings
          </button>
        </StudioCard>

        {/* Data Backup & Reset */}
        <StudioCard className="space-y-4">
          <h3 className="text-base font-bold">Studio Data Backup & Reset</h3>
          <p className="text-xs text-slate-400">
            Export your practice logs, theory quiz progress, ear training scores, and custom talas as JSON, or restore from backup.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600/25 hover:bg-violet-600/40 border border-violet-500/40 text-xs font-bold"
            >
              <Download className="w-4 h-4" />
              <span>Export Studio JSON</span>
            </button>

            <label className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-xs font-bold cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Import Backup</span>
              <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
            </label>

            <button
              type="button"
              onClick={() => {
                resetAllData();
                setStatusMessage('Studio data reset to factory defaults.');
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-bold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset All Data</span>
            </button>
          </div>
        </StudioCard>
      </div>
    </div>
  );
};
