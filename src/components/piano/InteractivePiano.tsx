import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audioEngine, type InstrumentVoice } from '../../audio/audioEngine';
import { useStudio } from '../../storage/studioStore';
import { getSwaraForMidi, midiToFrequency, midiToNoteName } from '../../utils/musicTheory';

export interface InteractivePianoProps {
  startOctave?: number;
  octaves?: number;
  voice?: InstrumentVoice;
  highlightedMidis?: number[];
  highlightedPitchClasses?: number[];
  rootPitchClass?: number;
  activeMidis?: number[];
  sungMidi?: number | null;
  showWesternLabels?: boolean;
  showSwaraLabels?: boolean;
  enableKeyboard?: boolean;
  sustain?: boolean;
  compact?: boolean;
  onNotePlay?: (midi: number) => void;
}

const KEYBOARD_MAP: Record<string, number> = {
  // Lower mapped octave (base + 0..11)
  z: 0,
  s: 1,
  x: 2,
  d: 3,
  c: 4,
  v: 5,
  g: 6,
  b: 7,
  h: 8,
  n: 9,
  j: 10,
  m: 11,
  // Upper mapped octave (base + 12..24)
  q: 12,
  '2': 13,
  w: 14,
  '3': 15,
  e: 16,
  r: 17,
  '5': 18,
  t: 19,
  '6': 20,
  y: 21,
  '7': 22,
  u: 23,
  i: 24,
};

const REVERSE_KEY_HINT: Record<number, string> = Object.entries(KEYBOARD_MAP).reduce(
  (acc, [key, offset]) => {
    acc[offset] = key.toUpperCase();
    return acc;
  },
  {} as Record<number, string>,
);

export const InteractivePiano: React.FC<InteractivePianoProps> = ({
  startOctave = 3,
  octaves = 4,
  voice = 'piano',
  highlightedMidis = [],
  highlightedPitchClasses = [],
  rootPitchClass,
  activeMidis = [],
  sungMidi = null,
  showWesternLabels = true,
  showSwaraLabels = true,
  enableKeyboard = false,
  sustain = false,
  compact = false,
  onNotePlay,
}) => {
  const { state } = useStudio();
  const [pressedMidis, setPressedMidis] = useState<Set<number>>(new Set());
  const [kbOctaveOffset, setKbOctaveOffset] = useState(1); // maps Z/Q to startOctave + 1
  const pointerDownRef = useRef(false);

  const startMidi = (startOctave + 1) * 12; // e.g., C3 = 48
  const totalSemitones = octaves * 12;

  const keys = useMemo(() => {
    const list: {
      midi: number;
      note: string;
      octave: number;
      pitchClass: number;
      isSharp: boolean;
      swaraShort: string;
      kbHint?: string;
    }[] = [];

    const kbBaseMidi = startMidi + kbOctaveOffset * 12;

    for (let i = 0; i <= totalSemitones; i++) {
      const midi = startMidi + i;
      const info = midiToNoteName(midi);
      const swara = getSwaraForMidi(midi, state.tonicPitchClass);
      const kbOffset = midi - kbBaseMidi;
      list.push({
        midi,
        note: info.note,
        octave: info.octave,
        pitchClass: info.pitchClass,
        isSharp: info.isSharp,
        swaraShort: swara.short,
        kbHint: enableKeyboard ? REVERSE_KEY_HINT[kbOffset] : undefined,
      });
    }
    return list;
  }, [startMidi, totalSemitones, state.tonicPitchClass, kbOctaveOffset, enableKeyboard]);

  const whiteKeys = useMemo(() => keys.filter((k) => !k.isSharp), [keys]);
  const blackKeys = useMemo(() => keys.filter((k) => k.isSharp), [keys]);

  const triggerDown = useCallback(
    (midi: number) => {
      const freq = midiToFrequency(midi, state.a4Hz);
      void audioEngine.noteOn(`piano-${midi}`, freq, voice, 0.85);
      setPressedMidis((prev) => {
        const next = new Set(prev);
        next.add(midi);
        return next;
      });
      onNotePlay?.(midi);
    },
    [state.a4Hz, voice, onNotePlay],
  );

  const triggerUp = useCallback(
    (midi: number) => {
      if (!sustain) {
        audioEngine.noteOff(`piano-${midi}`, voice === 'pad' ? 0.55 : 0.25);
      }
      setPressedMidis((prev) => {
        if (!prev.has(midi)) return prev;
        const next = new Set(prev);
        next.delete(midi);
        return next;
      });
    },
    [sustain, voice],
  );

  // Release all sustained notes when sustain turns off
  useEffect(() => {
    if (!sustain) {
      keys.forEach((k) => {
        if (!pressedMidis.has(k.midi)) {
          audioEngine.noteOff(`piano-${k.midi}`, 0.2);
        }
      });
    }
  }, [sustain, keys, pressedMidis]);

  // Computer keyboard support
  useEffect(() => {
    if (!enableKeyboard) return;
    const heldKeys = new Set<string>();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === '[') {
        setKbOctaveOffset((o) => Math.max(0, o - 1));
        return;
      }
      if (key === ']') {
        setKbOctaveOffset((o) => Math.min(Math.max(0, octaves - 2), o + 1));
        return;
      }
      const offset = KEYBOARD_MAP[key];
      if (offset === undefined || heldKeys.has(key)) return;
      heldKeys.add(key);
      const midi = startMidi + kbOctaveOffset * 12 + offset;
      triggerDown(midi);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const offset = KEYBOARD_MAP[key];
      if (offset === undefined) return;
      heldKeys.delete(key);
      const midi = startMidi + kbOctaveOffset * 12 + offset;
      triggerUp(midi);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [enableKeyboard, kbOctaveOffset, octaves, startMidi, triggerDown, triggerUp]);

  useEffect(() => {
    const stopPointer = () => {
      pointerDownRef.current = false;
    };
    window.addEventListener('pointerup', stopPointer);
    return () => window.removeEventListener('pointerup', stopPointer);
  }, []);

  // Compute percentage left position for black keys relative to white keys
  const whiteIndexMap = useMemo(() => {
    const map = new Map<number, number>();
    whiteKeys.forEach((wk, idx) => map.set(wk.midi, idx));
    return map;
  }, [whiteKeys]);

  const whiteWidthPct = 100 / whiteKeys.length;
  const blackWidthPct = whiteWidthPct * 0.62;

  return (
    <div className="w-full select-none">
      {enableKeyboard && (
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2 px-1 flex-wrap gap-2">
          <span>
            Keyboard Active: <strong className="text-violet-400">Z–M</strong> (lower) &{' '}
            <strong className="text-cyan-400">Q–I</strong> (upper) • Press{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-200 border border-white/10">[</kbd>{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-200 border border-white/10">]</kbd> to shift
            typing octave (C{startOctave + kbOctaveOffset})
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setKbOctaveOffset((o) => Math.max(0, o - 1))}
              className="px-2 py-0.5 rounded bg-slate-200 dark:bg-white/10 hover:bg-violet-500/20 text-xs font-medium"
            >
              Oct -
            </button>
            <button
              type="button"
              onClick={() => setKbOctaveOffset((o) => Math.min(Math.max(0, octaves - 2), o + 1))}
              className="px-2 py-0.5 rounded bg-slate-200 dark:bg-white/10 hover:bg-violet-500/20 text-xs font-medium"
            >
              Oct +
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto pb-1">
        <div
          className={`relative w-full min-w-[680px] rounded-xl overflow-hidden border border-slate-300 dark:border-white/15 shadow-2xl bg-slate-950 ${
            compact ? 'h-36 sm:h-40' : 'h-48 sm:h-56'
          }`}
          onPointerLeave={() => {
            pointerDownRef.current = false;
          }}
        >
          {/* White keys */}
          <div className="flex h-full w-full">
            {whiteKeys.map((wk) => {
              const isPressed = pressedMidis.has(wk.midi) || activeMidis.includes(wk.midi);
              const isSung = sungMidi === wk.midi;
              const isHighlighted =
                highlightedMidis.includes(wk.midi) || highlightedPitchClasses.includes(wk.pitchClass);
              const isRoot = rootPitchClass !== undefined && wk.pitchClass === rootPitchClass;

              return (
                <button
                  key={wk.midi}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    pointerDownRef.current = true;
                    triggerDown(wk.midi);
                  }}
                  onPointerEnter={() => {
                    if (pointerDownRef.current) triggerDown(wk.midi);
                  }}
                  onPointerUp={() => triggerUp(wk.midi)}
                  onPointerLeave={() => {
                    if (pressedMidis.has(wk.midi)) triggerUp(wk.midi);
                  }}
                  className={`relative flex-1 h-full border-r border-slate-300/90 dark:border-slate-800/80 last:border-r-0 flex flex-col justify-end items-center pb-2 transition-all duration-75 ${
                    isSung
                      ? 'bg-gradient-to-b from-emerald-200 to-emerald-400 shadow-inner'
                      : isPressed
                        ? 'bg-gradient-to-b from-violet-200 to-cyan-300 translate-y-[2px]'
                        : isRoot
                          ? 'bg-gradient-to-b from-violet-50 to-violet-200'
                          : isHighlighted
                            ? 'bg-gradient-to-b from-cyan-50 to-cyan-100'
                            : 'bg-gradient-to-b from-white via-slate-50 to-slate-200 hover:from-slate-50 hover:to-violet-100'
                  }`}
                >
                  {isSung && (
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 ring-4 ring-emerald-400/50 mb-1 animate-pulse" />
                  )}
                  {!isSung && (isRoot || isHighlighted) && (
                    <span
                      className={`w-2 h-2 rounded-full mb-1 ${
                        isRoot ? 'bg-violet-600 ring-2 ring-violet-400/40' : 'bg-cyan-500'
                      }`}
                    />
                  )}
                  {wk.kbHint && (
                    <span className="text-[9px] font-mono-num font-bold text-violet-600/80 mb-0.5">{wk.kbHint}</span>
                  )}
                  {showSwaraLabels && (
                    <span className="text-[10px] font-semibold text-violet-700 leading-tight">{wk.swaraShort}</span>
                  )}
                  {showWesternLabels && (
                    <span
                      className={`text-[10px] font-bold leading-tight ${
                        wk.note === 'C' ? 'text-slate-950 underline decoration-violet-500' : 'text-slate-600'
                      }`}
                    >
                      {wk.note}
                      <span className="text-[8px] opacity-70">{wk.octave}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Black keys */}
          {blackKeys.map((bk) => {
            const prevWhiteIdx = whiteIndexMap.get(bk.midi - 1) ?? 0;
            const leftPct = (prevWhiteIdx + 1) * whiteWidthPct - blackWidthPct / 2;
            const isPressed = pressedMidis.has(bk.midi) || activeMidis.includes(bk.midi);
            const isSung = sungMidi === bk.midi;
            const isHighlighted =
              highlightedMidis.includes(bk.midi) || highlightedPitchClasses.includes(bk.pitchClass);
            const isRoot = rootPitchClass !== undefined && bk.pitchClass === rootPitchClass;

            return (
              <button
                key={bk.midi}
                type="button"
                style={{ left: `${leftPct}%`, width: `${blackWidthPct}%` }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  pointerDownRef.current = true;
                  triggerDown(bk.midi);
                }}
                onPointerEnter={() => {
                  if (pointerDownRef.current) triggerDown(bk.midi);
                }}
                onPointerUp={() => triggerUp(bk.midi)}
                onPointerLeave={() => {
                  if (pressedMidis.has(bk.midi)) triggerUp(bk.midi);
                }}
                className={`absolute top-0 h-[62%] z-20 rounded-b-lg border-x border-b border-black/80 shadow-lg flex flex-col justify-end items-center pb-1.5 transition-all duration-75 ${
                  isSung
                    ? 'bg-gradient-to-b from-emerald-500 to-emerald-700'
                    : isPressed
                      ? 'bg-gradient-to-b from-violet-500 to-cyan-500 translate-y-[2px]'
                      : isRoot
                        ? 'bg-gradient-to-b from-violet-700 to-violet-950 ring-1 ring-violet-400'
                        : isHighlighted
                          ? 'bg-gradient-to-b from-cyan-800 to-slate-900 ring-1 ring-cyan-400/70'
                          : 'bg-gradient-to-b from-slate-800 via-slate-900 to-black hover:from-slate-700'
                }`}
              >
                {bk.kbHint && <span className="text-[8px] font-mono-num text-cyan-300 mb-0.5">{bk.kbHint}</span>}
                {showSwaraLabels && (
                  <span className="text-[9px] font-medium text-violet-300 leading-tight">{bk.swaraShort}</span>
                )}
                {showWesternLabels && (
                  <span className="text-[9px] font-semibold text-slate-200 leading-tight">{bk.note}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
