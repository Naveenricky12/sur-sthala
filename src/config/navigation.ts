export interface NavItem {
  label: string;
  path: string;
  iconName: string;
  description: string;
  badge?: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      {
        label: 'Dashboard',
        path: '/',
        iconName: 'LayoutDashboard',
        description: 'Practice stats, goals, streaks & quick launch',
      },
    ],
  },
  {
    title: 'Music Tools',
    items: [
      {
        label: 'Jalra',
        path: '/tools/jalra',
        iconName: 'Sparkles',
        description: 'Indian cymbal sound variations & interactive percussion pad',
      },
      {
        label: 'Tala Studio',
        path: '/tools/tala',
        iconName: 'Disc3',
        description: 'Circular tala visualizer, Adi, Rupaka, Chapu & custom cycles',
      },
      {
        label: 'Metronome',
        path: '/tools/metronome',
        iconName: 'Timer',
        description: 'Precision Web Audio metronome (20-300 BPM, tap tempo, pendulum)',
      },
      {
        label: 'Vocaler',
        path: '/tools/vocaler',
        iconName: 'Mic',
        description: 'Real-time mic pitch detection, cents meter & vocal exercises',
        badge: 'LIVE MIC',
      },
      {
        label: 'Tanpura',
        path: '/tools/tanpura',
        iconName: 'Waves',
        description: 'Realistic 4-string classical drone with vibrating strings',
      },
      {
        label: 'Shruti Box',
        path: '/tools/shruti-box',
        iconName: 'Wind',
        description: 'Continuous reed drone box with male/female pitch presets',
      },
      {
        label: 'Audio Analyzer',
        path: '/tools/analyzer',
        iconName: 'Activity',
        description: 'Real-time FFT spectrum, waveform & bass/mid/treble meters',
      },
    ],
  },
  {
    title: 'Instruments',
    items: [
      {
        label: 'Piano',
        path: '/instruments/piano',
        iconName: 'Piano',
        description: '4-octave studio grand piano with Western & Swara labels',
      },
      {
        label: 'Keyboard',
        path: '/instruments/keyboard',
        iconName: 'Sliders',
        description: 'Multi-voice workstation synth, chord pads & Indian timbres',
      },
    ],
  },
  {
    title: 'Learn Music',
    items: [
      {
        label: 'Note Explorer',
        path: '/learn/notes',
        iconName: 'Music2',
        description: 'Shruti, Swaras, Western notes, Hz chart & staff notation',
      },
      {
        label: 'Raga Explorer',
        path: '/learn/ragas',
        iconName: 'Compass',
        description: 'Melakarta ragas, Aarohanam/Avarohanam & playable phrases',
      },
      {
        label: 'Chord Explorer',
        path: '/learn/chords',
        iconName: 'Layers',
        description: 'Scales, chords, inversions & progression builder',
      },
      {
        label: 'Music Theory',
        path: '/learn/theory',
        iconName: 'BookOpen',
        description: '16 beginner-friendly interactive lessons & quizzes',
      },
      {
        label: 'Ear Training',
        path: '/learn/ear-training',
        iconName: 'Ear',
        description: 'Train notes, intervals, chords, scales & pitch matching',
      },
    ],
  },
  {
    title: 'Analytics',
    items: [
      {
        label: 'Practice Tracker',
        path: '/analytics/tracker',
        iconName: 'Clock',
        description: 'Stopwatch, daily/weekly goals, session logs & badges',
      },
      {
        label: 'Progress Reports',
        path: '/analytics/reports',
        iconName: 'BarChart3',
        description: 'Weekly/monthly graphs, vocal pitch & rhythm accuracy trends',
      },
    ],
  },
  {
    title: 'System',
    items: [
      {
        label: 'Settings',
        path: '/settings',
        iconName: 'Settings',
        description: 'Profile, tonic/shruti calibration, theme & backup',
      },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

export function getNavItemByPath(path: string): NavItem | undefined {
  return ALL_NAV_ITEMS.find((item) => item.path === path);
}
