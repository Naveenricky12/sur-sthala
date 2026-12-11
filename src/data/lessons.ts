export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AudioDemo {
  label: string;
  description: string;
  kind: 'notes' | 'chord' | 'rhythm' | 'frequencies';
  midis?: number[];
  freqs?: number[];
  bpm?: number;
  stepMs?: number;
}

export interface TheoryLesson {
  id: string;
  order: number;
  title: string;
  category: 'Foundations' | 'Melody & Harmony' | 'Rhythm & Notation' | 'Indian Classical';
  durationMinutes: number;
  summary: string;
  interactiveType: 'frequency-slider' | 'keyboard-highlight' | 'rhythm-pulse' | 'staff-preview' | 'swara-bridge';
  highlightMidis?: number[];
  sections: {
    heading: string;
    body: string;
    tip?: string;
  }[];
  audioDemos: AudioDemo[];
  practiceActivity: string;
  quiz: QuizQuestion[];
}

export const THEORY_LESSONS: TheoryLesson[] = [
  {
    id: 'what-is-music',
    order: 1,
    title: 'What Is Music?',
    category: 'Foundations',
    durationMinutes: 4,
    summary: 'Discover how organized sound, silence, melody, harmony, and rhythm combine to create emotion.',
    interactiveType: 'keyboard-highlight',
    highlightMidis: [60, 64, 67],
    sections: [
      {
        heading: 'Sound Organized in Time',
        body: 'Music is the art of arranging sound and silence over time. Even a single sung note or drumbeat becomes music when you give it intention, pulse, and phrasing.',
        tip: 'Silence (rests) is just as important as sound — it lets melodies breathe!',
      },
      {
        heading: 'The Three Pillars',
        body: 'Almost every style of music — from Carnatic vocal to modern electronic production — rests on three pillars: Melody (notes moving one after another), Harmony (notes sounding together), and Rhythm (how beats are spaced in time).',
      },
    ],
    audioDemos: [
      { label: 'Hear a Melody', description: 'Notes played one after another (C - E - G - C)', kind: 'notes', midis: [60, 64, 67, 72], stepMs: 360 },
      { label: 'Hear Harmony', description: 'Notes played together as a C Major chord', kind: 'chord', midis: [60, 64, 67] },
      { label: 'Hear Rhythm', description: 'A steady 4-beat pulse at 100 BPM', kind: 'rhythm', bpm: 100 },
    ],
    practiceActivity: 'Click "Hear a Melody", then "Hear Harmony". Notice how melody tells a story step by step while harmony creates instant color.',
    quiz: [
      {
        question: 'Which three pillars form the foundation of music?',
        options: ['Volume, Reverb, Distortion', 'Melody, Harmony, Rhythm', 'Piano, Guitar, Drums', 'Treble, Bass, Echo'],
        correctIndex: 1,
        explanation: 'Melody (horizontal line), Harmony (vertical chords), and Rhythm (time/pulse) are the universal pillars of music.',
      },
      {
        question: 'What role does silence play in music?',
        options: ['It is a mistake', 'It shapes phrasing and gives space to notes', 'It lowers the pitch', 'It only exists in percussion'],
        correctIndex: 1,
        explanation: 'Intentional rests and pauses give music contrast, tension, and phrasing.',
      },
      {
        question: 'Playing C, E, and G at the exact same moment creates:',
        options: ['Harmony (a chord)', 'Tempo', 'A time signature', 'An octave jump'],
        correctIndex: 0,
        explanation: 'Multiple pitches sounding simultaneously create harmony.',
      },
    ],
  },
  {
    id: 'sound-and-frequency',
    order: 2,
    title: 'Sound and Frequency',
    category: 'Foundations',
    durationMinutes: 5,
    summary: 'Learn how air vibrations create sound waves and why frequency in Hertz (Hz) controls high vs. low notes.',
    interactiveType: 'frequency-slider',
    sections: [
      {
        heading: 'Vibrations Become Waves',
        body: 'When a guitar string, vocal cord, or speaker cone vibrates, it pushes air molecules back and forth. Your ear turns those vibrations into sound.',
      },
      {
        heading: 'Frequency Measured in Hertz (Hz)',
        body: 'Frequency counts how many complete vibrations happen every second. Concert A (A4) vibrates 440 times per second (440 Hz). Slower vibrations sound low and deep; faster vibrations sound high and bright.',
        tip: 'Try the interactive Hz slider below to hear 220 Hz, 440 Hz, and 880 Hz live!',
      },
    ],
    audioDemos: [
      { label: 'Low A3 (220 Hz)', description: '220 vibrations per second', kind: 'frequencies', freqs: [220] },
      { label: 'Concert A4 (440 Hz)', description: 'Standard tuning reference (440 Hz)', kind: 'frequencies', freqs: [440] },
      { label: 'High A5 (880 Hz)', description: 'Double the frequency of A4', kind: 'frequencies', freqs: [880] },
    ],
    practiceActivity: 'Move the interactive frequency slider between 220 Hz and 880 Hz and listen to how doubling Hz jumps exactly one octave higher.',
    quiz: [
      {
        question: 'What does 440 Hz mean?',
        options: ['440 decibels loud', '440 vibrations per second', '440 beats per minute', '440 notes in a scale'],
        correctIndex: 1,
        explanation: 'Hertz (Hz) measures cycles or vibrations per second.',
      },
      {
        question: 'If a note vibrates faster, its pitch becomes:',
        options: ['Lower', 'Softer', 'Higher', 'Slower in tempo'],
        correctIndex: 2,
        explanation: 'Higher frequency produces a higher pitch.',
      },
      {
        question: 'What happens when you double 220 Hz to 440 Hz?',
        options: ['You get an A note one octave higher', 'You get a C# note', 'The volume doubles', 'The rhythm speeds up'],
        correctIndex: 0,
        explanation: 'A 2:1 frequency ratio always produces the exact same note one octave higher.',
      },
    ],
  },
  {
    id: 'pitch-and-notes',
    order: 3,
    title: 'Pitch and Notes',
    category: 'Foundations',
    durationMinutes: 4,
    summary: 'Understand why musicians name specific steady frequencies as "notes" instead of using raw Hz numbers.',
    interactiveType: 'keyboard-highlight',
    highlightMidis: [60, 62, 64, 65, 67, 69, 71],
    sections: [
      {
        heading: 'From Continuous Sound to Named Notes',
        body: 'A siren glides through thousands of frequencies continuously. Music picks specific, harmonious frequency steps called pitches or notes — like C, D, E (or Sa, Re, Ga) — so instruments and voices can tune together.',
      },
      {
        heading: 'Sharp (#) and Flat (b)',
        body: 'In between main white keys sit black keys called sharps (# raises a note slightly) and flats (b lowers a note slightly). Together, Western and Indian systems divide the octave into 12 clear steps.',
      },
    ],
    audioDemos: [
      { label: 'Hear C4 -> C#4 -> D4', description: 'Step up smoothly through adjacent notes', kind: 'notes', midis: [60, 61, 62], stepMs: 450 },
      { label: 'Hear Sa - Pa (C4 - G4)', description: 'A pure consonant fifth interval', kind: 'notes', midis: [60, 67], stepMs: 500 },
    ],
    practiceActivity: 'Play C4, C#4, and D4 on the highlighted keyboard below and listen to how C# sits right between C and D.',
    quiz: [
      {
        question: 'What does a sharp (#) symbol do to a note?',
        options: ['Makes it louder', 'Raises it by one step (semitone)', 'Lowers it by one octave', 'Doubles its duration'],
        correctIndex: 1,
        explanation: 'A sharp (#) raises a note by one semitone.',
      },
      {
        question: 'How many distinct pitch steps exist inside a standard 12-tone octave?',
        options: ['7', '8', '12', '24'],
        correctIndex: 2,
        explanation: 'There are 12 semitone steps (7 white + 5 black keys on a piano) before the pattern repeats.',
      },
      {
        question: 'Which symbol lowers a note by one semitone?',
        options: ['b (Flat)', '# (Sharp)', 'f (Forte)', 'T (Tempo)'],
        correctIndex: 0,
        explanation: 'A flat (b) lowers a pitch by one semitone.',
      },
    ],
  },
  {
    id: 'musical-alphabet',
    order: 4,
    title: 'The Musical Alphabet',
    category: 'Foundations',
    durationMinutes: 4,
    summary: 'Master the 7 repeating letters A–G in Western music and their mirror Sa–Ni in Indian music.',
    interactiveType: 'swara-bridge',
    highlightMidis: [60, 62, 64, 65, 67, 69, 71, 72],
    sections: [
      {
        heading: 'Only Seven Letters: A B C D E F G',
        body: 'Unlike the 26-letter English alphabet, the musical alphabet uses only 7 letters: A, B, C, D, E, F, G. After G, it loops straight back to A!',
      },
      {
        heading: 'Indian Swara Parallel: Sa Ri Ga Ma Pa Da Ni',
        body: 'Indian classical music similarly cycles through 7 core swaras: Sa, Ri, Ga, Ma, Pa, Da, Ni, then returns to upper Sa. If C is chosen as your tonic (Sa), C=Sa, D=Ri, E=Ga, F=Ma, G=Pa, A=Da, B=Ni.',
      },
    ],
    audioDemos: [
      { label: 'Play C D E F G A B C', description: 'All 7 letters looping back to C', kind: 'notes', midis: [60, 62, 64, 65, 67, 69, 71, 72], stepMs: 320 },
    ],
    practiceActivity: 'Say "C D E F G A B C" aloud while listening to the audio demo, then switch to "Sa Ri Ga Ma Pa Da Ni Sa".',
    quiz: [
      {
        question: 'Which note comes immediately after G in the musical alphabet?',
        options: ['H', 'A', 'Z', 'C'],
        correctIndex: 1,
        explanation: 'The musical alphabet loops from G directly back to A.',
      },
      {
        question: 'When C is chosen as Sa, which Western note corresponds to Pa?',
        options: ['D', 'E', 'F', 'G'],
        correctIndex: 3,
        explanation: 'Counting 5 steps from C (C=Sa, D=Ri, E=Ga, F=Ma, G=Pa) lands on G.',
      },
      {
        question: 'How many core note letters are in the Western musical alphabet?',
        options: ['5', '7', '10', '12'],
        correctIndex: 1,
        explanation: 'A, B, C, D, E, F, and G — seven core letters.',
      },
    ],
  },
  {
    id: 'octaves',
    order: 5,
    title: 'Octaves',
    category: 'Foundations',
    durationMinutes: 4,
    summary: 'See why C3, C4, and C5 share the same musical identity at double or half the frequency.',
    interactiveType: 'keyboard-highlight',
    highlightMidis: [48, 60, 72, 84],
    sections: [
      {
        heading: 'Same Name, Higher or Lower Register',
        body: 'An octave is the distance between one note and the next note with the same name (like C4 to C5). Even though C5 sounds brighter and higher than C4, our ears hear them as the "same" note color because C5 vibrates at exactly twice the Hz of C4.',
      },
      {
        heading: 'Mandra, Madhya, and Tara Sthayi',
        body: 'In Indian classical music, octaves are called Sthayis: Mandra Sthayi (lower register), Madhya Sthayi (middle register), and Tara Sthayi (upper register).',
      },
    ],
    audioDemos: [
      { label: 'Hear C3 - C4 - C5', description: 'Three octaves of C ringing in sequence', kind: 'notes', midis: [48, 60, 72], stepMs: 550 },
      { label: 'Hear Octave Harmony', description: 'C4 and C5 played together', kind: 'chord', midis: [60, 72] },
    ],
    practiceActivity: 'Click the highlighted C keys across the keyboard and notice the recurring pattern of 2 black keys + 3 black keys.',
    quiz: [
      {
        question: 'If C4 is ~261.6 Hz, what frequency is C5 (one octave higher)?',
        options: ['~361.6 Hz', '~523.3 Hz (double)', '~130.8 Hz (half)', '~440 Hz'],
        correctIndex: 1,
        explanation: 'Moving up one octave always doubles the frequency.',
      },
      {
        question: 'In Indian music, what is the upper octave called?',
        options: ['Mandra Sthayi', 'Madhya Sthayi', 'Tara Sthayi', 'Adi Tala'],
        correctIndex: 2,
        explanation: 'Tara Sthayi is the upper octave, Madhya is middle, and Mandra is lower.',
      },
      {
        question: 'Why do C4 and C5 blend almost like one sound?',
        options: ['Exact 2:1 frequency ratio', 'Same volume', 'They are adjacent semitones', 'They have no harmonics'],
        correctIndex: 0,
        explanation: 'A 2:1 ratio aligns every second wave peak cleanly.',
      },
    ],
  },
  {
    id: 'semitones',
    order: 6,
    title: 'Semitones & Whole Tones',
    category: 'Foundations',
    durationMinutes: 5,
    summary: 'Learn the building-block distances (Half Steps and Whole Steps) that build every scale and raga.',
    interactiveType: 'keyboard-highlight',
    highlightMidis: [60, 61, 62, 64, 65],
    sections: [
      {
        heading: 'The Smallest Step: A Semitone (Half Step)',
        body: 'A semitone is the distance from any key on a piano to the very next key (white OR black). For example, C to C# is 1 semitone, and E to F is also 1 semitone (notice there is no black key between E and F!).',
      },
      {
        heading: 'Whole Tones (2 Semitones)',
        body: 'Two semitones equal one Whole Tone (Whole Step). From C to D skips over C#, making it 2 semitones (1 whole tone).',
      },
    ],
    audioDemos: [
      { label: 'Semitone (C to C#)', description: 'Tense, close 1-semitone step', kind: 'notes', midis: [60, 61], stepMs: 450 },
      { label: 'Natural Semitone (E to F)', description: '1 semitone between two white keys', kind: 'notes', midis: [64, 65], stepMs: 450 },
      { label: 'Whole Tone (C to D)', description: 'Smooth 2-semitone step', kind: 'notes', midis: [60, 62], stepMs: 450 },
    ],
    practiceActivity: 'Find both places on the keyboard where two white keys touch with no black key in between (E-F and B-C).',
    quiz: [
      {
        question: 'How many semitones are in one Whole Tone?',
        options: ['1', '2', '3', '4'],
        correctIndex: 1,
        explanation: 'A whole tone (whole step) equals 2 semitones.',
      },
      {
        question: 'Which pair of white keys is separated by only ONE semitone?',
        options: ['C to D', 'G to A', 'E to F', 'F to G'],
        correctIndex: 2,
        explanation: 'E–F and B–C have no black key between them, so they are 1 semitone apart.',
      },
      {
        question: 'Moving from F# up to G is what distance?',
        options: ['1 semitone', '2 semitones', '3 semitones', '1 octave'],
        correctIndex: 0,
        explanation: 'G is the very next key above F#, so it is 1 semitone.',
      },
    ],
  },
  {
    id: 'scales',
    order: 7,
    title: 'Scales',
    category: 'Melody & Harmony',
    durationMinutes: 6,
    summary: 'See how selecting specific patterns of whole and half steps creates Major, Minor, and Pentatonic moods.',
    interactiveType: 'keyboard-highlight',
    highlightMidis: [60, 62, 64, 65, 67, 69, 71, 72],
    sections: [
      {
        heading: 'What Is a Scale?',
        body: 'A scale is a ladder of notes arranged in ascending or descending order from a home note (root / Sa). Different step formulas create completely different emotional worlds.',
      },
      {
        heading: 'Major vs. Minor vs. Pentatonic',
        body: 'Major uses W-W-H-W-W-W-H (bright & joyful). Natural Minor uses W-H-W-W-H-W-W (reflective & emotional). Major Pentatonic uses just 5 notes (1-2-3-5-6, open and universally melodic like Raga Mohanam).',
      },
    ],
    audioDemos: [
      { label: 'C Major Scale', description: 'Bright W-W-H-W-W-W-H ladder', kind: 'notes', midis: [60, 62, 64, 65, 67, 69, 71, 72], stepMs: 280 },
      { label: 'C Natural Minor Scale', description: 'Emotional W-H-W-W-H-W-W ladder', kind: 'notes', midis: [60, 62, 63, 65, 67, 68, 70, 72], stepMs: 280 },
      { label: 'C Major Pentatonic', description: '5-note Mohanam / Bhopali scale', kind: 'notes', midis: [60, 62, 64, 67, 69, 72], stepMs: 320 },
    ],
    practiceActivity: 'Listen to C Major vs C Minor back-to-back. Notice how lowering the 3rd, 6th, and 7th changes the mood instantly.',
    quiz: [
      {
        question: 'What is the step formula for any Major scale?',
        options: ['W-H-W-W-H-W-W', 'W-W-H-W-W-W-H', 'H-H-H-W-W-W-H', 'All whole steps'],
        correctIndex: 1,
        explanation: 'Every Major scale follows Whole-Whole-Half-Whole-Whole-Whole-Half.',
      },
      {
        question: 'How many notes are in a Pentatonic scale?',
        options: ['5', '6', '7', '12'],
        correctIndex: 0,
        explanation: '"Penta" means five — pentatonic scales contain 5 notes per octave.',
      },
      {
        question: 'Which scale matches Carnatic Raga Shankarabharanam?',
        options: ['Blues scale', 'Major scale', 'Chromatic scale', 'Harmonic minor'],
        correctIndex: 1,
        explanation: 'Shankarabharanam uses the exact same 7 intervals as the Western Major scale.',
      },
    ],
  },
  {
    id: 'intervals',
    order: 8,
    title: 'Intervals',
    category: 'Melody & Harmony',
    durationMinutes: 6,
    summary: 'Measure the musical distance between any two notes and train your ear to recognize each interval color.',
    interactiveType: 'keyboard-highlight',
    highlightMidis: [60, 64, 67, 72],
    sections: [
      {
        heading: 'Measuring Distance Between Two Pitches',
        body: 'An interval is the gap between two notes. We name intervals by counting letter steps (2nd, 3rd, 4th, 5th...) and quality (Major, Minor, Perfect).',
      },
      {
        heading: 'Consonant Anchors',
        body: 'Perfect 4th (5 semitones, Sa-Ma), Perfect 5th (7 semitones, Sa-Pa), and Octave (12 semitones, Sa-Sa\') sound ultra-stable. Major 3rds sound happy; Minor 3rds sound tender.',
      },
    ],
    audioDemos: [
      { label: 'Minor 3rd (C - Eb)', description: '3 semitones — tender/sad', kind: 'notes', midis: [60, 63], stepMs: 420 },
      { label: 'Major 3rd (C - E)', description: '4 semitones — bright/warm', kind: 'notes', midis: [60, 64], stepMs: 420 },
      { label: 'Perfect 5th (C - G)', description: '7 semitones — Sa to Pa power anchor', kind: 'notes', midis: [60, 67], stepMs: 420 },
    ],
    practiceActivity: 'Play C-E and C-Eb, then test yourself in the Ear Training module on Interval Recognition.',
    quiz: [
      {
        question: 'How many semitones make a Perfect 5th (Sa to Pa)?',
        options: ['4', '5', '7', '10'],
        correctIndex: 2,
        explanation: 'A Perfect 5th spans 7 semitones (e.g., C to G).',
      },
      {
        question: 'Which interval defines the difference between a Major and Minor mood?',
        options: ['Unison', 'The 3rd (Major 3rd vs Minor 3rd)', 'The Octave', 'The 5th'],
        correctIndex: 1,
        explanation: 'A Major 3rd (4 semitones) sounds bright, whereas a Minor 3rd (3 semitones) sounds darker/melancholic.',
      },
      {
        question: 'C to F is 5 semitones. What interval is this?',
        options: ['Major 3rd', 'Perfect 4th', 'Tritone', 'Major 6th'],
        correctIndex: 1,
        explanation: '5 semitones above the root is a Perfect 4th (Shuddha Madhyamam / M1).',
      },
    ],
  },
  {
    id: 'chords',
    order: 9,
    title: 'Chords',
    category: 'Melody & Harmony',
    durationMinutes: 6,
    summary: 'Stack thirds to build Major, Minor, Diminished, and Seventh chords and hear harmonic progressions.',
    interactiveType: 'keyboard-highlight',
    highlightMidis: [60, 64, 67, 71],
    sections: [
      {
        heading: 'Triads: Stacking Three Notes',
        body: 'A basic chord (triad) combines Root + 3rd + 5th. Play every other white key starting on C (skip D, play E, skip F, play G) and you get a C Major triad!',
      },
      {
        heading: 'Changing One Note Changes Everything',
        body: 'Lower the middle note (E -> Eb) and C Major becomes C Minor. Add a 4th note (B or Bb) on top to get rich 7th chords used in jazz and film scoring.',
      },
    ],
    audioDemos: [
      { label: 'C Major (C-E-G)', description: 'Bright 1 - 3 - 5 triad', kind: 'chord', midis: [60, 64, 67] },
      { label: 'C Minor (C-Eb-G)', description: 'Warm 1 - b3 - 5 triad', kind: 'chord', midis: [60, 63, 67] },
      { label: 'C Major 7 (C-E-G-B)', description: 'Lush 4-note jazz chord', kind: 'chord', midis: [60, 64, 67, 71] },
    ],
    practiceActivity: 'Open Chord Explorer after this lesson and build a classic I - V - vi - IV (C - G - Am - F) progression.',
    quiz: [
      {
        question: 'Which notes form a C Major triad?',
        options: ['C - D - E', 'C - E - G', 'C - Eb - G', 'C - F - A'],
        correctIndex: 1,
        explanation: 'Root (C), Major 3rd (E), and Perfect 5th (G) form C Major.',
      },
      {
        question: 'How do you turn any Major triad into a Minor triad?',
        options: ['Raise the 5th', 'Lower the 3rd by 1 semitone', 'Remove the root', 'Double the octave'],
        correctIndex: 1,
        explanation: 'Lowering the 3rd by one semitone changes a Major triad to Minor.',
      },
      {
        question: 'How many notes are in a standard 7th chord?',
        options: ['2', '3', '4', '6'],
        correctIndex: 2,
        explanation: 'A 7th chord stacks Root, 3rd, 5th, and 7th — four notes total.',
      },
    ],
  },
  {
    id: 'rhythm',
    order: 10,
    title: 'Rhythm & Note Values',
    category: 'Rhythm & Notation',
    durationMinutes: 5,
    summary: 'Feel steady beat pulse, subdivisions (quarter, eighth, sixteenth, triplets), and rhythmic accents.',
    interactiveType: 'rhythm-pulse',
    sections: [
      {
        heading: 'The Heartbeat of Music',
        body: 'Rhythm is how sounds are placed in time against a steady pulse (the beat). Just like walking or a heartbeat, a consistent pulse lets singers and drummers stay locked together.',
      },
      {
        heading: 'Subdividing the Beat',
        body: 'One full beat is often a Quarter Note (1 sound per beat). Split it in 2 for Eighth Notes ("1-and 2-and"), split it in 3 for Triplets ("Ta-ki-ta"), or split it in 4 for Sixteenth Notes ("Ta-ka-dhi-mi").',
      },
    ],
    audioDemos: [
      { label: 'Steady Pulse (90 BPM)', description: 'Quarter-note groove', kind: 'rhythm', bpm: 90 },
      { label: 'Energetic Pulse (130 BPM)', description: 'Upbeat rhythmic drive', kind: 'rhythm', bpm: 130 },
    ],
    practiceActivity: 'Clap along with the interactive pulse bar below, counting "1 - 2 - 3 - 4" evenly.',
    quiz: [
      {
        question: 'How many Eighth Notes fit inside one Quarter Note beat?',
        options: ['1', '2', '3', '4'],
        correctIndex: 1,
        explanation: 'Two eighth notes equal the duration of one quarter note.',
      },
      {
        question: 'Splitting one beat into three equal parts creates:',
        options: ['Sixteenths', 'Triplets', 'Whole notes', 'Syncopation'],
        correctIndex: 1,
        explanation: 'Triplets divide one beat into 3 equal pulses (often spoken "Ta-ki-ta").',
      },
      {
        question: 'In Carnatic konnakol, "Ta-ka-dhi-mi" corresponds to which subdivision?',
        options: ['4 notes per beat (Chatusra)', '3 notes per beat', '5 notes per beat', '1 note per bar'],
        correctIndex: 0,
        explanation: 'Ta-ka-dhi-mi has 4 crisp syllables per beat (16th-note feel).',
      },
    ],
  },
  {
    id: 'tempo',
    order: 11,
    title: 'Tempo (BPM)',
    category: 'Rhythm & Notation',
    durationMinutes: 4,
    summary: 'Learn how Beats Per Minute (BPM) sets musical speed from calm meditative ballads to high-energy grooves.',
    interactiveType: 'rhythm-pulse',
    sections: [
      {
        heading: 'Measuring Speed in BPM',
        body: 'Tempo is the speed of the beat, measured in Beats Per Minute (BPM). At 60 BPM, one beat ticks exactly once every second. At 120 BPM, two beats happen every second.',
      },
      {
        heading: 'Classical Tempo Markings & Laya',
        body: 'Western scores use Italian words like Largo (50 BPM), Andante (80 BPM), Allegro (125 BPM), Presto (175 BPM). Indian music calls tempo "Laya": Vilamba (slow), Madhya (medium), and Druta (fast).',
      },
    ],
    audioDemos: [
      { label: 'Slow / Vilamba (60 BPM)', description: '1 beat per second — meditative', kind: 'rhythm', bpm: 60 },
      { label: 'Medium / Madhya (100 BPM)', description: 'Natural walking/singing pace', kind: 'rhythm', bpm: 100 },
      { label: 'Fast / Druta (150 BPM)', description: 'Energetic concert tempo', kind: 'rhythm', bpm: 150 },
    ],
    practiceActivity: 'Open the Professional Metronome tool and try Tap Tempo by tapping your spacebar or mouse to a song in your head.',
    quiz: [
      {
        question: 'How many beats happen per second at 60 BPM?',
        options: ['0.5 beats/sec', '1 beat/sec', '2 beats/sec', '60 beats/sec'],
        correctIndex: 1,
        explanation: '60 beats divided by 60 seconds equals exactly 1 beat per second.',
      },
      {
        question: 'In Indian classical music, what is the term for tempo?',
        options: ['Raga', 'Shruti', 'Laya', 'Gamaka'],
        correctIndex: 2,
        explanation: 'Laya refers to tempo (Vilamba = slow, Madhya = medium, Druta = fast).',
      },
      {
        question: 'Which Italian term describes a lively, fast tempo (~120-150 BPM)?',
        options: ['Largo', 'Adagio', 'Allegro', 'Pianissimo'],
        correctIndex: 2,
        explanation: 'Allegro means bright, brisk, and fast.',
      },
    ],
  },
  {
    id: 'time-signatures',
    order: 12,
    title: 'Time Signatures',
    category: 'Rhythm & Notation',
    durationMinutes: 5,
    summary: 'Decode 4/4, 3/4, 6/8, and odd meters like 5/4 and 7/8 so you always know how beats group into bars.',
    interactiveType: 'rhythm-pulse',
    sections: [
      {
        heading: 'Top Number & Bottom Number',
        body: 'A time signature stacks two numbers at the start of music. The TOP number tells you how many beats are in each bar (measure). The BOTTOM number tells you which note gets one beat (4 = quarter note, 8 = eighth note).',
      },
      {
        heading: 'Common Meters',
        body: '4/4 ("Common Time") counts 1-2-3-4 (pop, rock, Adi Tala feel). 3/4 counts 1-2-3 (waltz). 6/8 gives a swaying "1-2-3, 4-5-6" feel. Odd meters like 5/4 and 7/8 mirror Khanda and Misra Chapu talas!',
      },
    ],
    audioDemos: [
      { label: '4/4 Groove (100 BPM)', description: 'Strong accent every 4 beats', kind: 'rhythm', bpm: 100 },
    ],
    practiceActivity: 'Test 3/4, 4/4, 5/4, and 7/8 inside the Metronome tool and notice how the accented beat 1 resets your rhythmic gravity.',
    quiz: [
      {
        question: 'In 3/4 time, how many quarter-note beats are in each measure?',
        options: ['2', '3', '4', '6'],
        correctIndex: 1,
        explanation: 'The top number (3) indicates 3 beats per measure.',
      },
      {
        question: 'Which time signature is nicknamed "Common Time"?',
        options: ['2/4', '3/4', '4/4', '7/8'],
        correctIndex: 2,
        explanation: '4/4 is the most widespread meter in modern Western music.',
      },
      {
        question: 'What does the bottom "8" in 6/8 mean?',
        options: ['8 bars total', 'Play 8 times faster', 'The eighth note gets 1 count', '8 instruments play'],
        correctIndex: 2,
        explanation: 'Bottom 8 means eighth-note pulse; 6/8 has six eighth-note counts grouped in two swaying triplets.',
      },
    ],
  },
  {
    id: 'key-signatures',
    order: 13,
    title: 'Key Signatures',
    category: 'Melody & Harmony',
    durationMinutes: 5,
    summary: 'Understand musical "home base" (key) and why sharps or flats appear at the beginning of a piece.',
    interactiveType: 'keyboard-highlight',
    highlightMidis: [62, 64, 66, 67, 69, 71, 73, 74],
    sections: [
      {
        heading: 'Every Song Needs a Home',
        body: 'When a song is "in the Key of C Major", C feels like home — the melody wants to settle back on C. If you shift the song higher for a singer to D Major, you need F# and C# so the Major scale formula (W-W-H-W-W-W-H) stays intact.',
      },
      {
        heading: 'Why Key Signatures Exist',
        body: 'Instead of writing # next to every single F and C on the page, composers place those sharps once at the start of the staff. That shorthand is the Key Signature!',
      },
    ],
    audioDemos: [
      { label: 'Key of C Major (0 sharps)', description: 'All white keys: C D E F G A B C', kind: 'notes', midis: [60, 62, 64, 65, 67, 69, 71, 72], stepMs: 280 },
      { label: 'Key of D Major (F# & C#)', description: 'Same bright formula shifted up to D', kind: 'notes', midis: [62, 64, 66, 67, 69, 71, 73, 74], stepMs: 280 },
    ],
    practiceActivity: 'Compare the highlighted D Major notes above with C Major — notice how F# and C# preserve the exact happy Major shape.',
    quiz: [
      {
        question: 'How many sharps or flats are in the Key of C Major?',
        options: ['0', '1 sharp', '2 sharps', '1 flat'],
        correctIndex: 0,
        explanation: 'C Major uses only natural (white) notes — zero sharps and zero flats.',
      },
      {
        question: 'Why does changing keys require adding sharps or flats?',
        options: ['To make the piece harder', 'To preserve the scale\'s exact whole/half step pattern', 'To speed up the tempo', 'To lower the volume'],
        correctIndex: 1,
        explanation: 'Starting on a new root requires adjusting specific notes so the W-W-H-W-W-W-H intervals stay true.',
      },
      {
        question: 'Which two notes are sharp in the Key of D Major?',
        options: ['F# and C#', 'B# and E#', 'G# and A#', 'C# and G#'],
        correctIndex: 0,
        explanation: 'D Major has two sharps: F# and C#.',
      },
    ],
  },
  {
    id: 'musical-notation',
    order: 14,
    title: 'Musical Notation (Staff & Clefs)',
    category: 'Rhythm & Notation',
    durationMinutes: 6,
    summary: 'Read notes on the 5-line Treble staff visually — from Middle C up to high F without memorizing blindly.',
    interactiveType: 'staff-preview',
    highlightMidis: [60, 64, 67, 69, 71, 72, 74, 76, 77],
    sections: [
      {
        heading: 'The 5-Line Musical Grid',
        body: 'Staff notation works like a visual pitch graph: higher dots on the 5 lines and 4 spaces sound higher; lower dots sound lower. Reading left-to-right shows time.',
      },
      {
        heading: 'Treble Clef Tricks (E-G-B-D-F & F-A-C-E)',
        body: 'In the Treble Clef (used for vocals, violin, flute, and right-hand piano), the 5 lines bottom-to-top are E - G - B - D - F ("Every Good Boy Does Fine"), and the 4 spaces spell F - A - C - E!',
      },
    ],
    audioDemos: [
      { label: 'Treble Lines (E-G-B-D-F)', description: 'Hear the 5 treble staff lines bottom to top', kind: 'notes', midis: [64, 67, 71, 74, 77], stepMs: 420 },
      { label: 'Treble Spaces (F-A-C-E)', description: 'Hear the 4 treble staff spaces bottom to top', kind: 'notes', midis: [65, 69, 72, 76], stepMs: 420 },
    ],
    practiceActivity: 'Inspect the interactive 5-line staff preview below and click notes in Note Explorer to see them placed live on the staff.',
    quiz: [
      {
        question: 'What word do the 4 spaces of the Treble Clef spell from bottom to top?',
        options: ['BEAD', 'FACE', 'CAFE', 'AGED'],
        correctIndex: 1,
        explanation: 'From bottom space to top space, Treble Clef spells F - A - C - E.',
      },
      {
        question: 'How many horizontal lines make up a standard musical staff?',
        options: ['4', '5', '6', '7'],
        correctIndex: 1,
        explanation: 'A standard musical staff has 5 horizontal lines and 4 spaces.',
      },
      {
        question: 'Where does Middle C sit relative to the Treble staff?',
        options: ['On the top line', 'On a short ledger line just below the bottom line', 'In the 3rd space', 'Above the clef'],
        correctIndex: 1,
        explanation: 'Middle C (C4) sits on its own short ledger line directly below the Treble staff.',
      },
    ],
  },
  {
    id: 'carnatic-basics',
    order: 15,
    title: 'Carnatic Music Basics',
    category: 'Indian Classical',
    durationMinutes: 6,
    summary: 'Explore Shruti (drone reference), the 7 Sapta Swaras, 12 Swarasthanas, and relative pitch singing.',
    interactiveType: 'swara-bridge',
    highlightMidis: [60, 61, 64, 65, 67, 68, 71, 72],
    sections: [
      {
        heading: 'Relative Pitch Anchored by Shruti',
        body: 'Unlike Western fixed pitch (where C is always ~261.6 Hz), Indian classical music anchors to YOUR voice\'s comfortable pitch (Shruti). Whatever pitch you choose becomes "Sa" (Shadjam), sustained continuously by a Tanpura or Shruti Box.',
      },
      {
        heading: 'Achala vs. Prakriti/Vikriti Swaras',
        body: 'Sa (1st) and Pa (5th) never move — they are Achala (fixed) swaras. The other five notes (Ri, Ga, Ma, Da, Ni) have Shuddha/Vikrita variants giving 12 swarasthanas (and 16 named Carnatic classifications for Melakarta ragas).',
      },
    ],
    audioDemos: [
      { label: 'Mayamalavagowla (Sarali Scale)', description: 'S R1 G3 M1 P D1 N3 S\'', kind: 'notes', midis: [60, 61, 64, 65, 67, 68, 71, 72], stepMs: 360 },
    ],
    practiceActivity: 'Switch to Tanpura, select your preferred Shruti (e.g. C or G), and practice matching Sa and Pa in Vocaler.',
    quiz: [
      {
        question: 'Which two swaras are fixed (Achala) and never have sharp/flat variants?',
        options: ['Ri and Ga', 'Sa and Pa', 'Ma and Ni', 'Ga and Da'],
        correctIndex: 1,
        explanation: 'Sa (Shadjam) and Pa (Panchamam) are immovable anchor pillars.',
      },
      {
        question: 'What is Shruti in Indian classical practice?',
        options: ['A drum solo', 'The chosen tonic pitch / drone reference', 'A fast tempo', 'A concert hall'],
        correctIndex: 1,
        explanation: 'Shruti is your chosen tonal center (Sa) matched to your vocal comfort.',
      },
      {
        question: 'Who systematized beginner Carnatic Sarali Varisai lessons in Mayamalavagowla?',
        options: ['Purandara Dasa', 'Mozart', 'Beethoven', 'Bach'],
        correctIndex: 0,
        explanation: 'Saint Purandara Dasa (16th century) structured foundational Carnatic pedagogy.',
      },
    ],
  },
  {
    id: 'raga-and-tala',
    order: 16,
    title: 'Raga and Tala',
    category: 'Indian Classical',
    durationMinutes: 6,
    summary: 'Unite melody (Raga) and cyclic rhythm (Tala) — the twin heartbeat of Indian classical performance.',
    interactiveType: 'swara-bridge',
    highlightMidis: [60, 62, 64, 67, 69, 72],
    sections: [
      {
        heading: 'Raga: More Than Just a Scale',
        body: 'A Raga defines ascending notes (Aarohanam), descending notes (Avarohanam), characteristic phrases (Sancharas/Pakad), and subtle ornaments (Gamakas) designed to evoke a specific mood (Rasa).',
      },
      {
        heading: 'Tala: Cyclic Time Architecture',
        body: 'While Western music counts bars linearly, Indian Tala moves in repeating circles (Avartanam) marked by hand claps (Tali/Laghu), waves (Khali/Visarjita), and finger counts — always returning home to Beat 1 (Sam)!',
      },
    ],
    audioDemos: [
      { label: 'Raga Mohanam (Aarohanam)', description: 'S R2 G3 P D2 S\' ascending', kind: 'notes', midis: [60, 62, 64, 67, 69, 72], stepMs: 340 },
      { label: 'Raga Mohanam (Avarohanam)', description: 'S\' D2 P G3 R2 S descending', kind: 'notes', midis: [72, 69, 67, 64, 62, 60], stepMs: 340 },
    ],
    practiceActivity: 'Visit Raga Explorer to play Mohanam, then open Tala Studio to hear Adi Tala\'s 8-beat circle!',
    quiz: [
      {
        question: 'What are Aarohanam and Avarohanam?',
        options: ['Two drums', 'Ascending and descending note pathways of a raga', 'Fast and slow tempos', 'Loud and soft volumes'],
        correctIndex: 1,
        explanation: 'Aarohanam is the ascending path and Avarohanam is the descending path.',
      },
      {
        question: 'What is Beat 1 of a Tala cycle called?',
        options: ['Sam', 'Khali', 'Laghu', 'Shruti'],
        correctIndex: 0,
        explanation: 'Sam (Sama) is the energetic Beat 1 anchor where melodic phrases and rhythmic cycles resolve.',
      },
      {
        question: 'How does Adi Tala subdivide its 8 beats?',
        options: ['3 + 3 + 2', '4 + 2 + 2', '5 + 3', '2 + 2 + 2 + 2'],
        correctIndex: 1,
        explanation: 'Adi Tala consists of 1 Laghu (4 beats) + 2 Dhrutams (2 + 2 beats).',
      },
    ],
  },
];
