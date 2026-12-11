import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StudioProvider } from './storage/studioStore';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { JalraPage } from './pages/JalraPage';
import { TalaStudioPage } from './pages/TalaStudioPage';
import { MetronomePage } from './pages/MetronomePage';
import { VocalerPage } from './pages/VocalerPage';
import { TanpuraPage } from './pages/TanpuraPage';
import { ShrutiBoxPage } from './pages/ShrutiBoxPage';
import { AudioAnalyzerPage } from './pages/AudioAnalyzerPage';
import { PianoPage } from './pages/PianoPage';
import { KeyboardPage } from './pages/KeyboardPage';
import { NoteExplorerPage } from './pages/NoteExplorerPage';
import { RagaExplorerPage } from './pages/RagaExplorerPage';
import { ChordExplorerPage } from './pages/ChordExplorerPage';
import { MusicTheoryPage } from './pages/MusicTheoryPage';
import { EarTrainingPage } from './pages/EarTrainingPage';
import { PracticeTrackerPage } from './pages/PracticeTrackerPage';
import { ProgressReportsPage } from './pages/ProgressReportsPage';
import { SettingsPage } from './pages/SettingsPage';

export const App: React.FC = () => {
  return (
    <StudioProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/tools/jalra" element={<JalraPage />} />
            <Route path="/tools/tala" element={<TalaStudioPage />} />
            <Route path="/tools/metronome" element={<MetronomePage />} />
            <Route path="/tools/vocaler" element={<VocalerPage />} />
            <Route path="/tools/tanpura" element={<TanpuraPage />} />
            <Route path="/tools/shruti-box" element={<ShrutiBoxPage />} />
            <Route path="/tools/analyzer" element={<AudioAnalyzerPage />} />
            <Route path="/instruments/piano" element={<PianoPage />} />
            <Route path="/instruments/keyboard" element={<KeyboardPage />} />
            <Route path="/learn/notes" element={<NoteExplorerPage />} />
            <Route path="/learn/ragas" element={<RagaExplorerPage />} />
            <Route path="/learn/chords" element={<ChordExplorerPage />} />
            <Route path="/learn/theory" element={<MusicTheoryPage />} />
            <Route path="/learn/ear-training" element={<EarTrainingPage />} />
            <Route path="/analytics/tracker" element={<PracticeTrackerPage />} />
            <Route path="/analytics/reports" element={<ProgressReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </StudioProvider>
  );
};

export default App;
