export type BeatAccent = 'sam' | 'strong' | 'medium' | 'weak' | 'khali';

export interface TalaDefinition {
  id: string;
  name: string;
  tradition: 'Carnatic' | 'Hindustani' | 'Custom';
  beats: number;
  structureLabel: string;
  angas: string;
  pattern: BeatAccent[];
  beatLabels: string[];
  description: string;
}

export const BUILTIN_TALAS: TalaDefinition[] = [
  {
    id: 'adi',
    name: 'Adi Tala',
    tradition: 'Carnatic',
    beats: 8,
    structureLabel: '4 + 2 + 2 (Chatusra Jati Triputa)',
    angas: 'Laghu (4) • Dhrutam (2) • Dhrutam (2)',
    pattern: ['sam', 'weak', 'weak', 'weak', 'strong', 'khali', 'strong', 'khali'],
    beatLabels: ['Clap (Sam)', 'Pinky', 'Ring', 'Middle', 'Clap', 'Wave', 'Clap', 'Wave'],
    description:
      'The most popular 8-beat cycle in Carnatic music. Beats 1-4 are one Laghu (clap + 3 finger counts), followed by two Dhrutams (clap + wave each).',
  },
  {
    id: 'rupaka',
    name: 'Rupaka Tala',
    tradition: 'Carnatic',
    beats: 6,
    structureLabel: '2 + 4 (Chatusra Jati Rupaka)',
    angas: 'Dhrutam (2) • Laghu (4)',
    pattern: ['sam', 'khali', 'strong', 'weak', 'weak', 'weak'],
    beatLabels: ['Clap (Sam)', 'Wave', 'Clap', 'Pinky', 'Ring', 'Middle'],
    description:
      'An elegant 6-beat cycle (often felt in 3/4 or 6/8 waltz-like pulse) opening with a Dhrutam (clap + wave) followed by a 4-beat Laghu.',
  },
  {
    id: 'misra-chapu',
    name: 'Misra Chapu',
    tradition: 'Carnatic',
    beats: 7,
    structureLabel: '3 + 2 + 2 (Asymmetric 7)',
    angas: 'Tha-ki-ta (3) • Tha-ka (2) • Tha-ka (2)',
    pattern: ['sam', 'weak', 'weak', 'strong', 'weak', 'strong', 'weak'],
    beatLabels: ['Clap (Sam)', '—', '—', 'Clap', '—', 'Clap', '—'],
    description:
      'A flowing 7-beat folk-classical tala grouped 3 + 2 + 2. Feels energetic and lilting once you internalize "1-2-3, 1-2, 1-2".',
  },
  {
    id: 'khanda-chapu',
    name: 'Khanda Chapu',
    tradition: 'Carnatic',
    beats: 5,
    structureLabel: '2 + 3 (Asymmetric 5)',
    angas: 'Tha-ka (2) • Tha-ki-ta (3)',
    pattern: ['sam', 'weak', 'strong', 'weak', 'weak'],
    beatLabels: ['Clap (Sam)', '—', 'Clap', '—', '—'],
    description:
      'A brisk, driving 5-beat asymmetric tala grouped 2 + 3 ("Ta-Ka, Ta-Ki-Ta"). Common in brisk kritis and thillanas.',
  },
  {
    id: 'jhaptal',
    name: 'Jhaptal',
    tradition: 'Hindustani',
    beats: 10,
    structureLabel: '2 + 3 + 2 + 3',
    angas: 'Tali (1, 3, 8) • Khali (6)',
    pattern: ['sam', 'weak', 'strong', 'weak', 'weak', 'khali', 'weak', 'strong', 'weak', 'weak'],
    beatLabels: ['Dhi (Sam)', 'Na', 'Dhi', 'Dhi', 'Na', 'Ti (Khali)', 'Na', 'Dhi', 'Dhi', 'Na'],
    description:
      'Beloved 10-beat Hindustani tala with an asymmetric 2 + 3 + 2 + 3 groove and a characteristic empty wave (Khali) on beat 6.',
  },
  {
    id: 'ek-tala',
    name: 'Eka Tala (4-Beat)',
    tradition: 'Carnatic',
    beats: 4,
    structureLabel: '4 (Chatusra Laghu)',
    angas: 'Single Laghu (4)',
    pattern: ['sam', 'weak', 'medium', 'weak'],
    beatLabels: ['Clap (Sam)', 'Pinky', 'Ring', 'Middle'],
    description:
      'Simple 4-beat cycle ideal for complete beginners learning to lock vocal sarali varisai or instrument strokes to a steady pulse.',
  },
];
