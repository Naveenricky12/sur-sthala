export interface RagaPhrase {
  title: string;
  swaras: string[];
  semitones: number[];
}

export interface RagaDefinition {
  id: string;
  name: string;
  melakarta: string;
  tradition: 'Carnatic' | 'Hindustani / Carnatic';
  hindustaniEquivalent: string;
  westernEquivalent: string;
  aarohanamLabels: string[];
  avarohanamLabels: string[];
  aarohanamSemitones: number[];
  avarohanamSemitones: number[];
  swaraNames: string[];
  timeOfDay: string;
  mood: string;
  description: string;
  phrases: RagaPhrase[];
  exercises: string[];
}

export const RAGAS: RagaDefinition[] = [
  {
    id: 'mayamalavagowla',
    name: 'Mayamalavagowla',
    melakarta: '15th Melakarta (Sampoorna)',
    tradition: 'Hindustani / Carnatic',
    hindustaniEquivalent: 'Bhairav Thaat',
    westernEquivalent: 'Double Harmonic Major',
    aarohanamLabels: ['S', 'R1', 'G3', 'M1', 'P', 'D1', 'N3', "S'"],
    avarohanamLabels: ["S'", 'N3', 'D1', 'P', 'M1', 'G3', 'R1', 'S'],
    aarohanamSemitones: [0, 1, 4, 5, 7, 8, 11, 12],
    avarohanamSemitones: [12, 11, 8, 7, 5, 4, 1, 0],
    swaraNames: [
      'Shadjam (S)',
      'Shuddha Rishabham (R1)',
      'Antara Gandharam (G3)',
      'Shuddha Madhyamam (M1)',
      'Panchamam (P)',
      'Shuddha Dhaivatam (D1)',
      'Kakali Nishadam (N3)',
    ],
    timeOfDay: 'Dawn / Early Morning',
    mood: 'Devotional, solemn, meditative, symmetrical',
    description:
      'The foundational beginner raga of Carnatic music (Purandara Dasa taught Sarali Varisai in Mayamalavagowla). Its symmetric spacing between R1-G3 and D1-N3 trains pitch precision across wide intervals.',
    phrases: [
      { title: 'Classic Opening', swaras: ['S', 'R1', 'G3', 'M1', 'P'], semitones: [0, 1, 4, 5, 7] },
      { title: 'Upper Phrase', swaras: ['P', 'D1', 'N3', "S'", 'N3', 'D1', 'P'], semitones: [7, 8, 11, 12, 11, 8, 7] },
      { title: 'Signature Descent', swaras: ['M1', 'G3', 'R1', 'S'], semitones: [5, 4, 1, 0] },
    ],
    exercises: [
      'Practice Sarali Varisai 1: S R1 G3 M1 P D1 N3 S\' in slow 60 BPM Adi Tala.',
      'Hold R1 (1 semitone above Sa) and G3 (4 semitones) slowly without sliding.',
      'Sing S - R1 - S and P - D1 - P to master the crisp half-step oscillations.',
    ],
  },
  {
    id: 'shankarabharanam',
    name: 'Shankarabharanam',
    melakarta: '29th Melakarta (Dheerasankarabharanam)',
    tradition: 'Hindustani / Carnatic',
    hindustaniEquivalent: 'Bilawal Thaat',
    westernEquivalent: 'Major Scale (Ionian)',
    aarohanamLabels: ['S', 'R2', 'G3', 'M1', 'P', 'D2', 'N3', "S'"],
    avarohanamLabels: ["S'", 'N3', 'D2', 'P', 'M1', 'G3', 'R2', 'S'],
    aarohanamSemitones: [0, 2, 4, 5, 7, 9, 11, 12],
    avarohanamSemitones: [12, 11, 9, 7, 5, 4, 2, 0],
    swaraNames: [
      'Shadjam (S)',
      'Chatushruti Rishabham (R2)',
      'Antara Gandharam (G3)',
      'Shuddha Madhyamam (M1)',
      'Panchamam (P)',
      'Chatushruti Dhaivatam (D2)',
      'Kakali Nishadam (N3)',
    ],
    timeOfDay: 'Evening / All-purpose',
    mood: 'Majestic, joyful, bright, expansive',
    description:
      'Literally "The Ornament of Shiva". It shares the exact notes of the Western Major Scale, making it an ideal bridge for learners coming from piano or Western music theory.',
    phrases: [
      { title: 'Bright Ascent', swaras: ['S', 'R2', 'G3', 'M1', 'P'], semitones: [0, 2, 4, 5, 7] },
      { title: 'Noble Anchor', swaras: ['G3', 'M1', 'P', 'D2', 'N3', "S'"], semitones: [4, 5, 7, 9, 11, 12] },
      { title: 'Janta Phrase', swaras: ['P', 'M1', 'G3', 'R2', 'G3', 'S'], semitones: [7, 5, 4, 2, 4, 0] },
    ],
    exercises: [
      'Sing S R2 G3 M1 P D2 N3 S\' against a C Tanpura drone and check each swara in Vocaler.',
      'Practice Janta Varisai (double notes): S S R2 R2 G3 G3 M1 M1.',
      'Improvise short 4-note patterns ending on G3 or P.',
    ],
  },
  {
    id: 'kalyani',
    name: 'Kalyani',
    melakarta: '65th Melakarta (Mechakalyani)',
    tradition: 'Hindustani / Carnatic',
    hindustaniEquivalent: 'Yaman / Kalyan Thaat',
    westernEquivalent: 'Lydian Mode',
    aarohanamLabels: ['S', 'R2', 'G3', 'M2', 'P', 'D2', 'N3', "S'"],
    avarohanamLabels: ["S'", 'N3', 'D2', 'P', 'M2', 'G3', 'R2', 'S'],
    aarohanamSemitones: [0, 2, 4, 6, 7, 9, 11, 12],
    avarohanamSemitones: [12, 11, 9, 7, 6, 4, 2, 0],
    swaraNames: [
      'Shadjam (S)',
      'Chatushruti Rishabham (R2)',
      'Antara Gandharam (G3)',
      'Prati Madhyamam (M2)',
      'Panchamam (P)',
      'Chatushruti Dhaivatam (D2)',
      'Kakali Nishadam (N3)',
    ],
    timeOfDay: 'Evening / Night',
    mood: 'Auspicious, uplifting, luminous, romantic',
    description:
      'One of the grandest ragas in Indian classical music. Notice how raising M1 to M2 (Prati Madhyamam / Tivra Ma) transforms Shankarabharanam into the radiant Lydian sound of Kalyani.',
    phrases: [
      { title: 'Classic Yaman/Kalyani Entry', swaras: ['N3', 'R2', 'G3', 'M2', 'P'], semitones: [-1, 2, 4, 6, 7] },
      { title: 'Luminous Glide', swaras: ['G3', 'M2', 'D2', 'N3', "S'"], semitones: [4, 6, 9, 11, 12] },
      { title: 'Restful Cadence', swaras: ['P', 'M2', 'G3', 'R2', 'S'], semitones: [7, 6, 4, 2, 0] },
    ],
    exercises: [
      'Compare M1 (Shankarabharanam) vs M2 (Kalyani) by alternating G3-M1-P and G3-M2-P.',
      'Start a phrase below Sa on lower N3 (B) and land on R2-G3.',
      'Practice sustaining G3 and N3 for 4 beats each with Tanpura drone.',
    ],
  },
  {
    id: 'mohanam',
    name: 'Mohanam',
    melakarta: 'Janya of 28th Melakarta (Harikambhoji)',
    tradition: 'Hindustani / Carnatic',
    hindustaniEquivalent: 'Bhopali / Bhup',
    westernEquivalent: 'Major Pentatonic',
    aarohanamLabels: ['S', 'R2', 'G3', 'P', 'D2', "S'"],
    avarohanamLabels: ["S'", 'D2', 'P', 'G3', 'R2', 'S'],
    aarohanamSemitones: [0, 2, 4, 7, 9, 12],
    avarohanamSemitones: [12, 9, 7, 4, 2, 0],
    swaraNames: [
      'Shadjam (S)',
      'Chatushruti Rishabham (R2)',
      'Antara Gandharam (G3)',
      'Panchamam (P)',
      'Chatushruti Dhaivatam (D2)',
    ],
    timeOfDay: 'Evening / Anytime',
    mood: 'Peaceful, enchanting, melodic, universally loved',
    description:
      'An Audava (5-note pentatonic) raga omitting Ma and Ni completely. Mohanam is one of the easiest and most rewarding ragas for beginners to improvise in immediately.',
    phrases: [
      { title: 'Mohanam Signature', swaras: ['G3', 'P', 'D2', "S'", 'D2', 'P'], semitones: [4, 7, 9, 12, 9, 7] },
      { title: 'Gentle Wave', swaras: ['P', 'G3', 'R2', 'G3', 'S', 'R2', 'S'], semitones: [7, 4, 2, 4, 0, 2, 0] },
      { title: 'Ascending Leap', swaras: ['S', 'R2', 'G3', 'P', 'D2', "S'"], semitones: [0, 2, 4, 7, 9, 12] },
    ],
    exercises: [
      'Play any sequence of S, R2, G3, P, D2 over a Tanpura — notice every combination sounds harmonious!',
      'Sing the classic Bhopali motif: G3 - R2 - S - D2(low) - S - R2 - G3.',
      'Practice skipping notes cleanly: S - G3 - P - S\' and back.',
    ],
  },
  {
    id: 'hamsadhwani',
    name: 'Hamsadhwani',
    melakarta: 'Janya of 29th Melakarta (Shankarabharanam)',
    tradition: 'Hindustani / Carnatic',
    hindustaniEquivalent: 'Hamsadhwani',
    westernEquivalent: 'Major Pentatonic (1-2-3-5-7)',
    aarohanamLabels: ['S', 'R2', 'G3', 'P', 'N3', "S'"],
    avarohanamLabels: ["S'", 'N3', 'P', 'G3', 'R2', 'S'],
    aarohanamSemitones: [0, 2, 4, 7, 11, 12],
    avarohanamSemitones: [12, 11, 7, 4, 2, 0],
    swaraNames: [
      'Shadjam (S)',
      'Chatushruti Rishabham (R2)',
      'Antara Gandharam (G3)',
      'Panchamam (P)',
      'Kakali Nishadam (N3)',
    ],
    timeOfDay: 'Concert Opener / Evening',
    mood: 'Energetic, bright, celebratory, crisp',
    description:
      'Meaning "Sound of the Swan", Hamsadhwani swaps Mohanam\'s D2 for Kakali Nishadam (N3), giving it a sparkling concert-opening brightness (famous in Vatapi Ganapatim Bhaje).',
    phrases: [
      { title: 'Swara Opening', swaras: ['S', 'R2', 'G3', 'P', 'N3', "S'"], semitones: [0, 2, 4, 7, 11, 12] },
      { title: 'Sparkling Return', swaras: ["S'", 'N3', 'P', 'G3', 'R2', 'S'], semitones: [12, 11, 7, 4, 2, 0] },
      { title: 'Rhythmic Motif', swaras: ['G3', 'P', 'N3', 'P', 'G3', 'R2', 'S'], semitones: [4, 7, 11, 7, 4, 2, 0] },
    ],
    exercises: [
      'Focus on the leap between P and N3 (4 semitones) and the crisp half-step from N3 up to S\'.',
      'Practice playing Hamsadhwani patterns in Adi Tala at 90 BPM.',
      'Alternate Mohanam (uses D2) and Hamsadhwani (uses N3) to hear how one swara changes the whole mood.',
    ],
  },
  {
    id: 'kharaharapriya',
    name: 'Kharaharapriya',
    melakarta: '22nd Melakarta (Sampoorna)',
    tradition: 'Hindustani / Carnatic',
    hindustaniEquivalent: 'Kafi Thaat',
    westernEquivalent: 'Dorian Mode',
    aarohanamLabels: ['S', 'R2', 'G2', 'M1', 'P', 'D2', 'N2', "S'"],
    avarohanamLabels: ["S'", 'N2', 'D2', 'P', 'M1', 'G2', 'R2', 'S'],
    aarohanamSemitones: [0, 2, 3, 5, 7, 9, 10, 12],
    avarohanamSemitones: [12, 10, 9, 7, 5, 3, 2, 0],
    swaraNames: [
      'Shadjam (S)',
      'Chatushruti Rishabham (R2)',
      'Sadharana Gandharam (G2)',
      'Shuddha Madhyamam (M1)',
      'Panchamam (P)',
      'Chatushruti Dhaivatam (D2)',
      'Kaisiki Nishadam (N2)',
    ],
    timeOfDay: 'Afternoon / Evening',
    mood: 'Soulful, devotional, lyrical, expressive',
    description:
      'A major parent raga with a minor-3rd (G2) and minor-7th (N2) paired with a major-6th (D2) — identical to the Western Dorian mode. Beloved for deeply expressive melodies.',
    phrases: [
      { title: 'Dorian/Kafi Heart', swaras: ['S', 'R2', 'G2', 'M1', 'P'], semitones: [0, 2, 3, 5, 7] },
      { title: 'Soulful Arch', swaras: ['M1', 'P', 'D2', 'N2', 'D2', 'P'], semitones: [5, 7, 9, 10, 9, 7] },
      { title: 'Lyrical Close', swaras: ['P', 'M1', 'G2', 'R2', 'S'], semitones: [7, 5, 3, 2, 0] },
    ],
    exercises: [
      'Contrast R2-G2 (half step) with P-D2-N2 (symmetric upper tetrachord!).',
      'Sing S-R2-G2-M1 and P-D2-N2-S\' to feel the exact symmetry between lower and upper halves.',
      'Practice smooth gamaka-like gentle slides onto G2 and N2.',
    ],
  },
  {
    id: 'todi',
    name: 'Todi (Hanumatodi)',
    melakarta: '8th Melakarta (Carnatic) / Bhairavi & Todi',
    tradition: 'Hindustani / Carnatic',
    hindustaniEquivalent: 'Bhairavi Thaat (for Carnatic Hanumatodi)',
    westernEquivalent: 'Phrygian Mode',
    aarohanamLabels: ['S', 'R1', 'G2', 'M1', 'P', 'D1', 'N2', "S'"],
    avarohanamLabels: ["S'", 'N2', 'D1', 'P', 'M1', 'G2', 'R1', 'S'],
    aarohanamSemitones: [0, 1, 3, 5, 7, 8, 10, 12],
    avarohanamSemitones: [12, 10, 8, 7, 5, 3, 1, 0],
    swaraNames: [
      'Shadjam (S)',
      'Shuddha Rishabham (R1)',
      'Sadharana Gandharam (G2)',
      'Shuddha Madhyamam (M1)',
      'Panchamam (P)',
      'Shuddha Dhaivatam (D1)',
      'Kaisiki Nishadam (N2)',
    ],
    timeOfDay: 'Morning / Grand Concert',
    mood: 'Deep, intense, regal, poignant',
    description:
      'Known as Carnatic Hanumatodi (equivalent in swara positions to Hindustani Bhairavi Thaat & Western Phrygian mode). Every variable note is lowered (R1, G2, D1, N2), creating rich emotional depth.',
    phrases: [
      { title: 'Phrygian Pull', swaras: ['S', 'R1', 'G2', 'M1', 'P'], semitones: [0, 1, 3, 5, 7] },
      { title: 'Deep Descent', swaras: ['D1', 'P', 'M1', 'G2', 'R1', 'S'], semitones: [8, 7, 5, 3, 1, 0] },
      { title: 'Upper Resonance', swaras: ['M1', 'D1', 'N2', "S'", 'N2', 'D1', 'P'], semitones: [5, 8, 10, 12, 10, 8, 7] },
    ],
    exercises: [
      'Notice the half-step tension between S-R1 and P-D1.',
      'Hold G2 and D1 softly over the Tanpura drone.',
      'Practice slow descending phrases from S\' down to S.',
    ],
  },
  {
    id: 'bhairavi',
    name: 'Bhairavi (Carnatic Janya / Sindhu Bhairavi)',
    melakarta: 'Janya of 20th Melakarta (Natabhairavi)',
    tradition: 'Carnatic',
    hindustaniEquivalent: 'Kafi / Bhairavi Mood',
    westernEquivalent: 'Natural Minor / Dorian Blend (Bhashanga)',
    aarohanamLabels: ['S', 'R2', 'G2', 'M1', 'P', 'D2', 'N2', "S'"],
    avarohanamLabels: ["S'", 'N2', 'D1', 'P', 'M1', 'G2', 'R2', 'S'],
    aarohanamSemitones: [0, 2, 3, 5, 7, 9, 10, 12],
    avarohanamSemitones: [12, 10, 8, 7, 5, 3, 2, 0],
    swaraNames: [
      'Shadjam (S)',
      'Chatushruti Rishabham (R2)',
      'Sadharana Gandharam (G2)',
      'Shuddha Madhyamam (M1)',
      'Panchamam (P)',
      'Chatushruti Dhaivatam (D2 ascending)',
      'Shuddha Dhaivatam (D1 descending)',
      'Kaisiki Nishadam (N2)',
    ],
    timeOfDay: 'Anytime / Concert Finale',
    mood: 'Tender, devotional, timeless, bittersweet',
    description:
      'A classic Bhashanga raga: it ascends using D2 (major 6th, bright lift) and descends using D1 (minor 6th, tender pull), combining Dorian sweetness with Natural Minor pathos.',
    phrases: [
      { title: 'Ascending Lift (D2)', swaras: ['P', 'D2', 'N2', "S'"], semitones: [7, 9, 10, 12] },
      { title: 'Descending Pathos (D1)', swaras: ["S'", 'N2', 'D1', 'P', 'M1'], semitones: [12, 10, 8, 7, 5] },
      { title: 'Classic Resolution', swaras: ['G2', 'R2', 'G2', 'M1', 'R2', 'S'], semitones: [3, 2, 3, 5, 2, 0] },
    ],
    exercises: [
      'Listen carefully to the difference between ascending D2 and descending D1!',
      'Practice playing S R2 G2 M1 P D2 N2 S\' up and S\' N2 D1 P M1 G2 R2 S down.',
      'Sing gentle calls around M1 - G2 - R2 - S.',
    ],
  },
];
