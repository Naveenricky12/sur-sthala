export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export const ENHARMONIC_NAMES = [
  'C',
  'C# / Db',
  'D',
  'D# / Eb',
  'E',
  'F',
  'F# / Gb',
  'G',
  'G# / Ab',
  'A',
  'A# / Bb',
  'B',
] as const;

export interface SwaraDefinition {
  semitone: number;
  short: string;
  carnaticCode: string;
  carnaticName: string;
  hindustaniName: string;
  classification: 'Achala (Fixed)' | 'Shuddha' | 'Vikrita';
  solfege: string;
  ratioLabel: string;
  justRatio: number;
}

export const SWARA_MAP: SwaraDefinition[] = [
  {
    semitone: 0,
    short: 'Sa',
    carnaticCode: 'S',
    carnaticName: 'Shadjam',
    hindustaniName: 'Sa (Shadja)',
    classification: 'Achala (Fixed)',
    solfege: 'Do',
    ratioLabel: '1:1',
    justRatio: 1,
  },
  {
    semitone: 1,
    short: 'R1',
    carnaticCode: 'R1',
    carnaticName: 'Shuddha Rishabham',
    hindustaniName: 'Komal Re',
    classification: 'Vikrita',
    solfege: 'Ra',
    ratioLabel: '16:15',
    justRatio: 16 / 15,
  },
  {
    semitone: 2,
    short: 'R2',
    carnaticCode: 'R2 / G1',
    carnaticName: 'Chatushruti Rishabham / Shuddha Gandharam',
    hindustaniName: 'Shuddha Re',
    classification: 'Shuddha',
    solfege: 'Re',
    ratioLabel: '9:8',
    justRatio: 9 / 8,
  },
  {
    semitone: 3,
    short: 'G2',
    carnaticCode: 'R3 / G2',
    carnaticName: 'Sadharana Gandharam / Shatshruti Rishabham',
    hindustaniName: 'Komal Ga',
    classification: 'Vikrita',
    solfege: 'Me',
    ratioLabel: '6:5',
    justRatio: 6 / 5,
  },
  {
    semitone: 4,
    short: 'G3',
    carnaticCode: 'G3',
    carnaticName: 'Antara Gandharam',
    hindustaniName: 'Shuddha Ga',
    classification: 'Shuddha',
    solfege: 'Mi',
    ratioLabel: '5:4',
    justRatio: 5 / 4,
  },
  {
    semitone: 5,
    short: 'M1',
    carnaticCode: 'M1',
    carnaticName: 'Shuddha Madhyamam',
    hindustaniName: 'Shuddha Ma',
    classification: 'Shuddha',
    solfege: 'Fa',
    ratioLabel: '4:3',
    justRatio: 4 / 3,
  },
  {
    semitone: 6,
    short: 'M2',
    carnaticCode: 'M2',
    carnaticName: 'Prati Madhyamam',
    hindustaniName: 'Tivra Ma',
    classification: 'Vikrita',
    solfege: 'Fi',
    ratioLabel: '45:32',
    justRatio: 45 / 32,
  },
  {
    semitone: 7,
    short: 'Pa',
    carnaticCode: 'P',
    carnaticName: 'Panchamam',
    hindustaniName: 'Pa (Panchama)',
    classification: 'Achala (Fixed)',
    solfege: 'Sol',
    ratioLabel: '3:2',
    justRatio: 3 / 2,
  },
  {
    semitone: 8,
    short: 'D1',
    carnaticCode: 'D1',
    carnaticName: 'Shuddha Dhaivatam',
    hindustaniName: 'Komal Dha',
    classification: 'Vikrita',
    solfege: 'Le',
    ratioLabel: '8:5',
    justRatio: 8 / 5,
  },
  {
    semitone: 9,
    short: 'D2',
    carnaticCode: 'D2 / N1',
    carnaticName: 'Chatushruti Dhaivatam / Shuddha Nishadam',
    hindustaniName: 'Shuddha Dha',
    classification: 'Shuddha',
    solfege: 'La',
    ratioLabel: '5:3',
    justRatio: 5 / 3,
  },
  {
    semitone: 10,
    short: 'N2',
    carnaticCode: 'D3 / N2',
    carnaticName: 'Kaisiki Nishadam / Shatshruti Dhaivatam',
    hindustaniName: 'Komal Ni',
    classification: 'Vikrita',
    solfege: 'Te',
    ratioLabel: '9:5',
    justRatio: 9 / 5,
  },
  {
    semitone: 11,
    short: 'N3',
    carnaticCode: 'N3',
    carnaticName: 'Kakali Nishadam',
    hindustaniName: 'Shuddha Ni',
    classification: 'Shuddha',
    solfege: 'Ti',
    ratioLabel: '15:8',
    justRatio: 15 / 8,
  },
];

export const SHRUTI_PRESETS = [
  { pitchClass: 0, label: 'C (1 Katta)', katta: '1', western: 'C', recommendedFor: 'Standard / Universal' },
  { pitchClass: 1, label: 'C# (1.5 Katta)', katta: '1.5', western: 'C#', recommendedFor: 'Male Concert Vocal' },
  { pitchClass: 2, label: 'D (2 Katta)', katta: '2', western: 'D', recommendedFor: 'Male Vocal / Flute' },
  { pitchClass: 3, label: 'D# (2.5 Katta)', katta: '2.5', western: 'D#', recommendedFor: 'High Male / Low Female' },
  { pitchClass: 4, label: 'E (3 Katta)', katta: '3', western: 'E', recommendedFor: 'Tenor / Alto' },
  { pitchClass: 5, label: 'F (4 Katta)', katta: '4', western: 'F', recommendedFor: 'Female Lower Range' },
  { pitchClass: 6, label: 'F# (4.5 Katta)', katta: '4.5', western: 'F#', recommendedFor: 'Female Classical' },
  { pitchClass: 7, label: 'G (5 Katta)', katta: '5', western: 'G', recommendedFor: 'Female Concert Vocal' },
  { pitchClass: 8, label: 'G# (5.5 Katta)', katta: '5.5', western: 'G#', recommendedFor: 'High Female / Violin' },
  { pitchClass: 9, label: 'A (6 Katta)', katta: '6', western: 'A', recommendedFor: 'Soprano / Mandolin' },
  { pitchClass: 10, label: 'A# (6.5 Katta)', katta: '6.5', western: 'A#', recommendedFor: 'High Soprano' },
  { pitchClass: 11, label: 'B (7 Katta)', katta: '7', western: 'B', recommendedFor: 'Bright Reed / Flute' },
];

export function midiToFrequency(midi: number, a4Hz = 440): number {
  return a4Hz * Math.pow(2, (midi - 69) / 12);
}

export function frequencyToMidiFloat(freq: number, a4Hz = 440): number {
  return 69 + 12 * Math.log2(freq / a4Hz);
}

export function midiToNoteName(midi: number): {
  note: string;
  octave: number;
  fullName: string;
  pitchClass: number;
  isSharp: boolean;
} {
  const pitchClass = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const note = NOTE_NAMES[pitchClass];
  return {
    note,
    octave,
    fullName: `${note}${octave}`,
    pitchClass,
    isSharp: note.includes('#'),
  };
}

export interface PitchAnalysisResult {
  frequency: number;
  midi: number;
  note: string;
  octave: number;
  fullName: string;
  pitchClass: number;
  cents: number;
  accuracy: number;
  swara: SwaraDefinition;
  status: 'in-tune' | 'close' | 'out-of-tune';
}

export function analyzeFrequency(freq: number, tonicPitchClass = 0, a4Hz = 440): PitchAnalysisResult {
  const midiFloat = frequencyToMidiFloat(freq, a4Hz);
  const nearestMidi = Math.round(midiFloat);
  const cents = Math.round((midiFloat - nearestMidi) * 100);
  const absCents = Math.abs(cents);
  const accuracy = Math.max(0, Math.min(100, Math.round(100 - absCents * 2)));

  let status: 'in-tune' | 'close' | 'out-of-tune' = 'out-of-tune';
  if (absCents <= 12) status = 'in-tune';
  else if (absCents <= 28) status = 'close';

  const { note, octave, fullName, pitchClass } = midiToNoteName(nearestMidi);
  const relativeSemitone = ((pitchClass - tonicPitchClass) % 12 + 12) % 12;
  const swara = SWARA_MAP[relativeSemitone];

  return {
    frequency: freq,
    midi: nearestMidi,
    note,
    octave,
    fullName,
    pitchClass,
    cents,
    accuracy,
    swara,
    status,
  };
}

export function getSwaraForMidi(midi: number, tonicPitchClass = 0): SwaraDefinition {
  const pitchClass = ((midi % 12) + 12) % 12;
  const rel = ((pitchClass - tonicPitchClass) % 12 + 12) % 12;
  return SWARA_MAP[rel];
}

export interface ScaleDefinition {
  id: string;
  name: string;
  intervals: number[];
  formula: string;
  mood: string;
  description: string;
}

export const WESTERN_SCALES: ScaleDefinition[] = [
  {
    id: 'major',
    name: 'Major (Ionian)',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    formula: 'W - W - H - W - W - W - H',
    mood: 'Bright, uplifting, consonant',
    description: 'The foundational Western diatonic scale. Equivalent to Shankarabharanam / Bilawal.',
  },
  {
    id: 'minor',
    name: 'Natural Minor (Aeolian)',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    formula: 'W - H - W - W - H - W - W',
    mood: 'Melancholic, emotional, reflective',
    description: 'The most common minor scale in pop, classical, and film scores. Equivalent to Natabhairavi.',
  },
  {
    id: 'harmonic-minor',
    name: 'Harmonic Minor',
    intervals: [0, 2, 3, 5, 7, 8, 11],
    formula: 'W - H - W - W - H - 3H - H',
    mood: 'Dramatic, exotic, classical tension',
    description: 'Raises the 7th degree of natural minor for a strong leading-tone pull back to the root.',
  },
  {
    id: 'melodic-minor',
    name: 'Melodic Minor (Jazz/Asc)',
    intervals: [0, 2, 3, 5, 7, 9, 11],
    formula: 'W - H - W - W - W - W - H',
    mood: 'Smooth, sophisticated, jazz-rich',
    description: 'Combines a minor 3rd with major 6th and 7th for smooth melodic motion.',
  },
  {
    id: 'pentatonic-major',
    name: 'Major Pentatonic',
    intervals: [0, 2, 4, 7, 9],
    formula: '1 - 2 - 3 - 5 - 6',
    mood: 'Open, joyful, folk-universal',
    description: 'Five-note scale without semitones. Identical to Carnatic Raga Mohanam / Hindustani Bhopali.',
  },
  {
    id: 'pentatonic-minor',
    name: 'Minor Pentatonic',
    intervals: [0, 3, 5, 7, 10],
    formula: '1 - b3 - 4 - 5 - b7',
    mood: 'Soulful, rock, bluesy',
    description: 'Essential 5-note improvisation scale across rock, pop, R&B, and Indian Dhani.',
  },
  {
    id: 'blues',
    name: 'Blues Scale',
    intervals: [0, 3, 5, 6, 7, 10],
    formula: '1 - b3 - 4 - b5 - 5 - b7',
    mood: 'Expressive, gritty, soulful',
    description: 'Minor pentatonic enhanced with the expressive flat-5th "blue note".',
  },
  {
    id: 'chromatic',
    name: 'Chromatic',
    intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    formula: 'All 12 semitones',
    mood: 'Symmetric, colorful, complete',
    description: 'Every single semitone step in the 12-tone equal temperament octave.',
  },
];

export interface ChordDefinition {
  id: string;
  name: string;
  symbol: string;
  intervals: number[];
  formula: string;
  quality: string;
  description: string;
}

export const CHORD_TYPES: ChordDefinition[] = [
  {
    id: 'major',
    name: 'Major Triad',
    symbol: '',
    intervals: [0, 4, 7],
    formula: '1 - 3 - 5',
    quality: 'Bright & Stable',
    description: 'Built from Root, Major 3rd (4 semitones), and Perfect 5th (7 semitones).',
  },
  {
    id: 'minor',
    name: 'Minor Triad',
    symbol: 'm',
    intervals: [0, 3, 7],
    formula: '1 - b3 - 5',
    quality: 'Warm & Melancholic',
    description: 'Lower the 3rd by one semitone from Major for an introspective mood.',
  },
  {
    id: 'diminished',
    name: 'Diminished Triad',
    symbol: 'dim',
    intervals: [0, 3, 6],
    formula: '1 - b3 - b5',
    quality: 'Tense & Suspenseful',
    description: 'Two stacked minor thirds creating dramatic pull toward resolution.',
  },
  {
    id: 'augmented',
    name: 'Augmented Triad',
    symbol: 'aug',
    intervals: [0, 4, 8],
    formula: '1 - 3 - #5',
    quality: 'Dreamy & Unsettled',
    description: 'Two stacked major thirds with a raised 5th for floating tension.',
  },
  {
    id: 'dom7',
    name: 'Dominant 7th',
    symbol: '7',
    intervals: [0, 4, 7, 10],
    formula: '1 - 3 - 5 - b7',
    quality: 'Bluesy & Resolving',
    description: 'Major triad plus a minor 7th — drives progressions forward cleanly.',
  },
  {
    id: 'maj7',
    name: 'Major 7th',
    symbol: 'maj7',
    intervals: [0, 4, 7, 11],
    formula: '1 - 3 - 5 - 7',
    quality: 'Lush & Jazzy',
    description: 'Rich, warm chord loved in lo-fi, neo-soul, jazz, and film music.',
  },
  {
    id: 'min7',
    name: 'Minor 7th',
    symbol: 'm7',
    intervals: [0, 3, 7, 10],
    formula: '1 - b3 - 5 - b7',
    quality: 'Smooth & Soulful',
    description: 'Minor triad with a gentle minor 7th extension.',
  },
  {
    id: 'sus2',
    name: 'Suspended 2nd',
    symbol: 'sus2',
    intervals: [0, 2, 7],
    formula: '1 - 2 - 5',
    quality: 'Open & Airy',
    description: 'Replaces the 3rd with a Major 2nd for an open, modern acoustic sound.',
  },
  {
    id: 'sus4',
    name: 'Suspended 4th',
    symbol: 'sus4',
    intervals: [0, 5, 7],
    formula: '1 - 4 - 5',
    quality: 'Anticipatory & Uplifting',
    description: 'Replaces the 3rd with a Perfect 4th, eager to resolve to Major or Minor.',
  },
];

export function invertChordMidis(baseMidis: number[], inversion: number): number[] {
  const result = [...baseMidis];
  for (let i = 0; i < inversion; i++) {
    const first = result.shift();
    if (first !== undefined) {
      result.push(first + 12);
    }
  }
  return result;
}

export const INTERVAL_NAMES: { semitones: number; name: string; short: string; difficulty: 'easy' | 'medium' | 'hard' }[] = [
  { semitones: 0, name: 'Unison (Sa)', short: 'P1', difficulty: 'easy' },
  { semitones: 1, name: 'Minor 2nd (R1)', short: 'm2', difficulty: 'hard' },
  { semitones: 2, name: 'Major 2nd (R2)', short: 'M2', difficulty: 'medium' },
  { semitones: 3, name: 'Minor 3rd (G2)', short: 'm3', difficulty: 'easy' },
  { semitones: 4, name: 'Major 3rd (G3)', short: 'M3', difficulty: 'easy' },
  { semitones: 5, name: 'Perfect 4th (M1)', short: 'P4', difficulty: 'easy' },
  { semitones: 6, name: 'Tritone (M2)', short: 'TT', difficulty: 'hard' },
  { semitones: 7, name: 'Perfect 5th (Pa)', short: 'P5', difficulty: 'easy' },
  { semitones: 8, name: 'Minor 6th (D1)', short: 'm6', difficulty: 'medium' },
  { semitones: 9, name: 'Major 6th (D2)', short: 'M6', difficulty: 'medium' },
  { semitones: 10, name: 'Minor 7th (N2)', short: 'm7', difficulty: 'hard' },
  { semitones: 11, name: 'Major 7th (N3)', short: 'M7', difficulty: 'hard' },
  { semitones: 12, name: 'Octave (Sa\')', short: 'P8', difficulty: 'easy' },
];
