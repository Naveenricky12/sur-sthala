import { midiToFrequency } from '../utils/musicTheory';

export type InstrumentVoice = 'piano' | 'rhodes' | 'pad' | 'harmonium' | 'sitar' | 'flute';
export type JalraSoundType = 'brass' | 'manjira' | 'bell' | 'kartal';
export type MetronomeSoundType = 'studio' | 'woodblock' | 'bell' | 'rim';
export type TanpuraTimbre = 'classic' | 'concert-bass' | 'temple-reed' | 'warm-harmonium';

export interface ActiveTransportInfo {
  source: 'none' | 'tanpura' | 'shruti' | 'metronome' | 'tala' | 'playback';
  title: string;
  subtitle: string;
  route: string;
  isPlaying: boolean;
}

type TransportListener = (info: ActiveTransportInfo) => void;
type StringPluckListener = (stringIdx: number) => void;
type AudioStateListener = (state: 'uninitialized' | AudioContextState) => void;

interface ActiveVoiceNode {
  stop: (releaseSec?: number) => void;
}

class SurSthalaAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterVolume = 0.85;

  private activeNotes = new Map<string, ActiveVoiceNode>();
  private sequenceTimers: number[] = [];

  // Drone (Tanpura / Shruti Box) state
  private droneTimer: number | null = null;
  private droneGain: GainNode | null = null;
  private shrutiNodes: { stop: () => void }[] = [];
  private droneActive = false;
  private droneMode: 'tanpura' | 'shruti' = 'tanpura';
  private droneConfig = {
    tonicPitchClass: 0,
    a4Hz: 440,
    fifthType: 'Pa' as 'Pa' | 'Ma' | 'Ni',
    octaveOffset: 0,
    timbre: 'classic' as TanpuraTimbre,
    volume: 0.55,
    cycleSpeed: 1.0,
  };
  private stringPluckListeners = new Set<StringPluckListener>();
  private audioStateListeners = new Set<AudioStateListener>();

  // Transport state
  private transport: ActiveTransportInfo = {
    source: 'none',
    title: 'Studio Ready',
    subtitle: 'Select an instrument, drone, or rhythm to begin',
    route: '/',
    isPlaying: false,
  };
  private transportListeners = new Set<TransportListener>();
  private externalStopHandlers = new Map<string, () => void>();

  constructor() {
    if (typeof window !== 'undefined') {
      const unlock = () => {
        const ctx = this.ensureContextSync();
        if (ctx.state === 'suspended') {
          void ctx.resume().then(() => this.emitAudioState());
        } else {
          this.emitAudioState();
        }
      };
      ['pointerdown', 'mousedown', 'touchstart', 'keydown', 'click'].forEach((evt) => {
        window.addEventListener(evt, unlock, { capture: true, passive: true });
      });
    }
  }

  private emitAudioState(): void {
    const state = this.getAudioState();
    this.audioStateListeners.forEach((cb) => cb(state));
  }

  public getAudioState(): 'uninitialized' | AudioContextState {
    return this.ctx ? this.ctx.state : 'uninitialized';
  }

  public subscribeAudioState(listener: AudioStateListener): () => void {
    this.audioStateListeners.add(listener);
    listener(this.getAudioState());
    return () => {
      this.audioStateListeners.delete(listener);
    };
  }

  /**
   * Synchronously initializes and resumes the native Web AudioContext so
   * browser autoplay policies never block audio triggered during a click/key gesture.
   */
  public ensureContextSync(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 3;
      this.compressor.attack.value = 0.003;
      this.compressor.release.value = 0.2;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.82;

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.ctx.addEventListener('statechange', () => {
        this.emitAudioState();
      });
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => this.emitAudioState()).catch(() => {});
    }
    this.emitAudioState();
    return this.ctx;
  }

  public async ensureContext(): Promise<AudioContext> {
    const ctx = this.ensureContextSync();
    if (ctx.state === 'suspended') {
      try {
        await Promise.race([
          ctx.resume(),
          new Promise<void>((resolve) => window.setTimeout(resolve, 120)),
        ]);
      } catch {
        // Proceed with created context; Web Audio plays once resumed
      }
    }
    this.emitAudioState();
    return ctx;
  }

  public getContext(): AudioContext | null {
    return this.ctx;
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  public setMasterVolume(vol: number): void {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
    }
  }

  public playTestTone(): void {
    this.ensureContextSync();
    void this.playSequence([60, 64, 67, 72], 140, 'piano', 440);
  }

  public subscribeTransport(listener: TransportListener): () => void {
    this.transportListeners.add(listener);
    listener(this.transport);
    return () => {
      this.transportListeners.delete(listener);
    };
  }

  public setTransport(info: ActiveTransportInfo): void {
    this.transport = info;
    this.transportListeners.forEach((cb) => cb(info));
  }

  public registerStopHandler(source: string, handler: () => void): () => void {
    this.externalStopHandlers.set(source, handler);
    return () => {
      this.externalStopHandlers.delete(source);
    };
  }

  public stopActiveTransport(): void {
    if (this.droneActive) {
      this.stopDrone();
    }
    const handler = this.externalStopHandlers.get(this.transport.source);
    if (handler) {
      handler();
    }
    this.clearSequence();
    this.setTransport({
      source: 'none',
      title: 'Studio Ready',
      subtitle: 'Select an instrument, drone, or rhythm to begin',
      route: '/',
      isPlaying: false,
    });
  }

  public subscribeStringPluck(listener: StringPluckListener): () => void {
    this.stringPluckListeners.add(listener);
    return () => {
      this.stringPluckListeners.delete(listener);
    };
  }

  private clampFreq(ctx: AudioContext, hz: number): number {
    return Math.max(20, Math.min(ctx.sampleRate * 0.44, hz));
  }

  // ==================== INSTRUMENT SYNTHESIS ====================

  public async noteOn(
    keyId: string,
    frequency: number,
    voice: InstrumentVoice = 'piano',
    velocity = 0.85,
  ): Promise<void> {
    const ctx = this.ensureContextSync();
    if (!this.compressor) return;

    // Stop existing voice with same keyId cleanly
    const existing = this.activeNotes.get(keyId);
    if (existing) {
      existing.stop(0.04);
      this.activeNotes.delete(keyId);
    }

    const now = ctx.currentTime;
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const peakGain = Math.max(0.08, Math.min(0.75, velocity * 0.48));

    const oscillators: OscillatorNode[] = [];
    const extraNodes: AudioNode[] = [];

    if (voice === 'piano') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.clampFreq(ctx, frequency * 9), now);
      filter.frequency.exponentialRampToValueAtTime(this.clampFreq(ctx, Math.max(400, frequency * 2.5)), now + 1.8);
      filter.Q.value = 0.8;

      const partials: [number, OscillatorType, number][] = [
        [1, 'triangle', 1.0],
        [2, 'sine', 0.45],
        [3, 'sine', 0.18],
        [4, 'sine', 0.08],
      ];

      partials.forEach(([ratio, type, amp], idx) => {
        const osc = ctx.createOscillator();
        const pGain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(this.clampFreq(ctx, frequency * ratio), now);
        if (idx === 1) osc.detune.value = 1.5;
        pGain.gain.value = amp;
        osc.connect(pGain);
        pGain.connect(filter);
        osc.start(now);
        oscillators.push(osc);
        extraNodes.push(pGain);
      });

      // Subtle hammer attack transient
      const hammerOsc = ctx.createOscillator();
      const hammerGain = ctx.createGain();
      hammerOsc.type = 'sine';
      hammerOsc.frequency.setValueAtTime(this.clampFreq(ctx, frequency * 5.2), now);
      hammerGain.gain.setValueAtTime(peakGain * 0.2, now);
      hammerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
      hammerOsc.connect(hammerGain);
      hammerGain.connect(this.compressor);
      hammerOsc.start(now);
      hammerOsc.stop(now + 0.04);

      gainNode.gain.setValueAtTime(0.0001, now);
      gainNode.gain.linearRampToValueAtTime(peakGain, now + 0.009);
      gainNode.gain.exponentialRampToValueAtTime(peakGain * 0.5, now + 0.35);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 4.2);
    } else if (voice === 'rhodes') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.clampFreq(ctx, frequency * 6), now);
      filter.frequency.exponentialRampToValueAtTime(this.clampFreq(ctx, frequency * 1.8), now + 1.2);

      const carrier = ctx.createOscillator();
      const tine = ctx.createOscillator();
      const tineGain = ctx.createGain();
      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(this.clampFreq(ctx, frequency), now);
      tine.type = 'sine';
      tine.frequency.setValueAtTime(this.clampFreq(ctx, frequency * 4), now);
      tineGain.gain.setValueAtTime(0.32, now);
      tineGain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

      carrier.connect(filter);
      tine.connect(tineGain);
      tineGain.connect(filter);
      carrier.start(now);
      tine.start(now);
      oscillators.push(carrier, tine);
      extraNodes.push(tineGain);

      gainNode.gain.setValueAtTime(0.0001, now);
      gainNode.gain.linearRampToValueAtTime(peakGain * 1.05, now + 0.012);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 3.4);
    } else if (voice === 'pad') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.clampFreq(ctx, Math.min(5000, frequency * 4.2)), now);
      filter.Q.value = 1.2;

      [-7, 0, 7].forEach((detune) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(this.clampFreq(ctx, frequency), now);
        osc.detune.value = detune;
        osc.connect(filter);
        osc.start(now);
        oscillators.push(osc);
      });

      gainNode.gain.setValueAtTime(0.0001, now);
      gainNode.gain.linearRampToValueAtTime(peakGain * 0.55, now + 0.22);
    } else if (voice === 'harmonium') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(this.clampFreq(ctx, frequency * 2.2), now);
      filter.Q.value = 0.7;

      [
        [1, -4, 0.6],
        [1, 4, 0.6],
        [2, 0, 0.3],
      ].forEach(([ratio, detune, amp]) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(this.clampFreq(ctx, frequency * ratio), now);
        osc.detune.value = detune;
        g.gain.value = amp;
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        oscillators.push(osc);
        extraNodes.push(g);
      });

      gainNode.gain.setValueAtTime(0.0001, now);
      gainNode.gain.linearRampToValueAtTime(peakGain * 0.9, now + 0.04);
    } else if (voice === 'sitar') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(this.clampFreq(ctx, frequency * 3.8), now);
      filter.frequency.exponentialRampToValueAtTime(this.clampFreq(ctx, frequency * 1.4), now + 1.4);
      filter.Q.value = 2.4;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(this.clampFreq(ctx, frequency * 0.995), now);
      osc1.frequency.exponentialRampToValueAtTime(this.clampFreq(ctx, frequency), now + 0.08);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(this.clampFreq(ctx, frequency * 2), now);

      osc1.connect(filter);
      osc2.connect(filter);
      osc1.start(now);
      osc2.start(now);
      oscillators.push(osc1, osc2);

      gainNode.gain.setValueAtTime(0.0001, now);
      gainNode.gain.linearRampToValueAtTime(peakGain * 1.1, now + 0.008);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 2.6);
    } else {
      // Flute / Bansuri
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.clampFreq(ctx, frequency * 3.5), now);

      const osc = ctx.createOscillator();
      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(this.clampFreq(ctx, frequency), now);
      vib.frequency.value = 5.2;
      vibGain.gain.value = frequency * 0.008;
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);

      osc.connect(filter);
      osc.start(now);
      vib.start(now);
      oscillators.push(osc, vib);
      extraNodes.push(vibGain);

      gainNode.gain.setValueAtTime(0.0001, now);
      gainNode.gain.linearRampToValueAtTime(peakGain * 0.9, now + 0.08);
    }

    filter.connect(gainNode);
    gainNode.connect(this.compressor);

    let stopped = false;
    const stop = (releaseSec = voice === 'pad' ? 0.55 : 0.24) => {
      if (stopped) return;
      stopped = true;
      const t = ctx.currentTime;
      try {
        gainNode.gain.cancelScheduledValues(t);
        gainNode.gain.setTargetAtTime(0.0001, t, Math.max(0.02, releaseSec / 4));
      } catch {
        // Ignore if node already detached
      }
      window.setTimeout(() => {
        oscillators.forEach((o) => {
          try {
            o.stop();
            o.disconnect();
          } catch {
            // noop
          }
        });
        extraNodes.forEach((n) => {
          try {
            n.disconnect();
          } catch {
            // noop
          }
        });
        try {
          filter.disconnect();
          gainNode.disconnect();
        } catch {
          // noop
        }
      }, releaseSec * 1000 + 80);
    };

    this.activeNotes.set(keyId, { stop });
  }

  public noteOff(keyId: string, releaseSec?: number): void {
    const voice = this.activeNotes.get(keyId);
    if (voice) {
      voice.stop(releaseSec);
      this.activeNotes.delete(keyId);
    }
  }

  public releaseAllNotes(): void {
    this.activeNotes.forEach((voice) => voice.stop(0.12));
    this.activeNotes.clear();
  }

  public async playNote(
    midiOrFreq: number,
    durationSec = 0.6,
    voice: InstrumentVoice = 'piano',
    isFreq = false,
    a4Hz = 440,
  ): Promise<void> {
    const freq = isFreq ? midiOrFreq : midiToFrequency(midiOrFreq, a4Hz);
    const keyId = `oneshot-${Math.round(freq * 10)}-${Date.now()}-${Math.random()}`;
    await this.noteOn(keyId, freq, voice, 0.85);
    window.setTimeout(() => {
      this.noteOff(keyId, 0.24);
    }, durationSec * 1000);
  }

  public async playChord(
    midis: number[],
    durationSec = 1.1,
    voice: InstrumentVoice = 'piano',
    a4Hz = 440,
    strumMs = 22,
  ): Promise<void> {
    this.ensureContextSync();
    midis.forEach((m, i) => {
      if (i === 0 || strumMs <= 0) {
        void this.playNote(m, durationSec, voice, false, a4Hz);
      } else {
        const tid = window.setTimeout(() => {
          void this.playNote(m, durationSec, voice, false, a4Hz);
        }, i * strumMs);
        this.sequenceTimers.push(tid);
      }
    });
  }

  public clearSequence(): void {
    this.sequenceTimers.forEach((id) => window.clearTimeout(id));
    this.sequenceTimers = [];
  }

  public async playSequence(
    midis: number[],
    stepMs = 340,
    voice: InstrumentVoice = 'piano',
    a4Hz = 440,
    onStep?: (index: number, midi: number) => void,
    onComplete?: () => void,
  ): Promise<void> {
    this.clearSequence();
    this.ensureContextSync();

    midis.forEach((midi, idx) => {
      const playStep = () => {
        onStep?.(idx, midi);
        void this.playNote(midi, Math.max(0.28, (stepMs / 1000) * 0.9), voice, false, a4Hz);
      };
      if (idx === 0) {
        playStep();
      } else {
        const tid = window.setTimeout(playStep, idx * stepMs);
        this.sequenceTimers.push(tid);
      }
    });

    const endId = window.setTimeout(() => {
      onComplete?.();
    }, midis.length * stepMs + 100);
    this.sequenceTimers.push(endId);
  }

  // ==================== TANPURA & SHRUTI BOX ====================

  public isDronePlaying(): boolean {
    return this.droneActive;
  }

  public getDroneMode(): 'tanpura' | 'shruti' {
    return this.droneMode;
  }

  public async startDrone(options: {
    mode: 'tanpura' | 'shruti';
    tonicPitchClass: number;
    a4Hz?: number;
    fifthType?: 'Pa' | 'Ma' | 'Ni';
    octaveOffset?: number;
    timbre?: TanpuraTimbre;
    volume?: number;
    cycleSpeed?: number;
  }): Promise<void> {
    const ctx = this.ensureContextSync();
    this.stopDrone(true);

    this.droneMode = options.mode;
    this.droneConfig = {
      tonicPitchClass: options.tonicPitchClass,
      a4Hz: options.a4Hz ?? 440,
      fifthType: options.fifthType ?? 'Pa',
      octaveOffset: options.octaveOffset ?? 0,
      timbre: options.timbre ?? 'classic',
      volume: options.volume ?? 0.55,
      cycleSpeed: options.cycleSpeed ?? 1.0,
    };

    this.droneGain = ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.001, ctx.currentTime);
    this.droneGain.gain.linearRampToValueAtTime(this.droneConfig.volume, ctx.currentTime + 0.3);
    if (this.compressor) {
      this.droneGain.connect(this.compressor);
    }

    this.droneActive = true;

    const baseSaMidi = 48 + this.droneConfig.tonicPitchClass + this.droneConfig.octaveOffset * 12;
    const fifthInterval = this.droneConfig.fifthType === 'Pa' ? 7 : this.droneConfig.fifthType === 'Ma' ? 5 : 11;
    const stringMidis = [
      baseSaMidi + fifthInterval, // String 1: Pa / Ma / Ni
      baseSaMidi + 12, // String 2: Upper Sa
      baseSaMidi + 12, // String 3: Upper Sa
      baseSaMidi, // String 4: Lower Sa (Kharaj)
    ];

    if (options.mode === 'tanpura') {
      let step = 0;
      const pluckNext = () => {
        if (!this.droneActive || !this.ctx || !this.droneGain) return;
        const stringIdx = step % 4;
        const midi = stringMidis[stringIdx];
        const freq = midiToFrequency(midi, this.droneConfig.a4Hz);
        this.triggerTanpuraPluck(freq, stringIdx);
        this.stringPluckListeners.forEach((cb) => cb(stringIdx));
        step += 1;

        const baseDelay = stringIdx === 3 ? 1150 : 760;
        const delayMs = baseDelay / Math.max(0.5, this.droneConfig.cycleSpeed);
        this.droneTimer = window.setTimeout(pluckNext, delayMs);
      };
      pluckNext();
    } else {
      // Continuous Shruti Box bellows drone
      const freqs = [
        midiToFrequency(baseSaMidi, this.droneConfig.a4Hz),
        midiToFrequency(baseSaMidi + fifthInterval, this.droneConfig.a4Hz),
        midiToFrequency(baseSaMidi + 12, this.droneConfig.a4Hz),
      ];
      freqs.forEach((freq, i) => {
        const node = this.createShrutiReed(freq, i === 1 ? 0.25 : 0.35);
        this.shrutiNodes.push(node);
      });
    }

    const noteLabel = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][options.tonicPitchClass];
    this.setTransport({
      source: options.mode,
      title: options.mode === 'tanpura' ? `Tanpura Drone • ${noteLabel} Sa` : `Shruti Box • ${noteLabel} Sa`,
      subtitle: `${this.droneConfig.fifthType} - Sa' - Sa' - Sa (${this.droneConfig.timbre})`,
      route: options.mode === 'tanpura' ? '/tools/tanpura' : '/tools/shruti-box',
      isPlaying: true,
    });
  }

  public updateDroneConfig(partial: Partial<typeof this.droneConfig>): void {
    const prevPitch = this.droneConfig.tonicPitchClass;
    const prevFifth = this.droneConfig.fifthType;
    const prevOct = this.droneConfig.octaveOffset;
    const prevTimbre = this.droneConfig.timbre;

    this.droneConfig = { ...this.droneConfig, ...partial };
    if (this.droneGain && this.ctx && partial.volume !== undefined) {
      this.droneGain.gain.setTargetAtTime(partial.volume, this.ctx.currentTime, 0.05);
    }

    if (
      this.droneActive &&
      (partial.tonicPitchClass !== prevPitch ||
        partial.fifthType !== prevFifth ||
        partial.octaveOffset !== prevOct ||
        partial.timbre !== prevTimbre)
    ) {
      void this.startDrone({
        mode: this.droneMode,
        ...this.droneConfig,
      });
    }
  }

  public stopDrone(silent = false): void {
    this.droneActive = false;
    if (this.droneTimer !== null) {
      window.clearTimeout(this.droneTimer);
      this.droneTimer = null;
    }
    this.shrutiNodes.forEach((n) => n.stop());
    this.shrutiNodes = [];
    if (this.droneGain && this.ctx) {
      const g = this.droneGain;
      try {
        g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      } catch {
        // noop
      }
      window.setTimeout(() => {
        try {
          g.disconnect();
        } catch {
          // noop
        }
      }, 250);
    }
    this.droneGain = null;

    if (!silent && (this.transport.source === 'tanpura' || this.transport.source === 'shruti')) {
      this.setTransport({
        source: 'none',
        title: 'Studio Ready',
        subtitle: 'Select an instrument, drone, or rhythm to begin',
        route: '/',
        isPlaying: false,
      });
    }
  }

  private triggerTanpuraPluck(freq: number, stringIdx: number): void {
    if (!this.ctx || !this.droneGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const brightness =
      this.droneConfig.timbre === 'concert-bass'
        ? 2.2
        : this.droneConfig.timbre === 'temple-reed'
          ? 3.8
          : 3.1;
    filter.frequency.setValueAtTime(this.clampFreq(ctx, freq * 1.4), now);
    filter.frequency.linearRampToValueAtTime(this.clampFreq(ctx, freq * brightness), now + 0.45);
    filter.frequency.exponentialRampToValueAtTime(this.clampFreq(ctx, freq * 1.5), now + 3.4);
    filter.Q.value = 1.6;

    const env = ctx.createGain();
    const amp = stringIdx === 3 ? 0.38 : 0.28;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(amp, now + 0.09);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 4.2);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(this.clampFreq(ctx, freq), now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(this.clampFreq(ctx, freq * 2), now);
    osc2.detune.value = stringIdx === 2 ? 3.5 : -2.5;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(env);
    env.connect(this.droneGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 4.3);
    osc2.stop(now + 4.3);
  }

  private createShrutiReed(freq: number, level: number): { stop: () => void } {
    if (!this.ctx || !this.droneGain) return { stop: () => {} };
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(
      this.clampFreq(ctx, this.droneConfig.timbre === 'warm-harmonium' ? freq * 4.5 : freq * 3.2),
      now,
    );
    filter.Q.value = 1.1;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.22;
    lfoGain.gain.value = freq * 0.4;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = this.clampFreq(ctx, freq);
    osc1.detune.value = -3;
    osc2.type = 'triangle';
    osc2.frequency.value = this.clampFreq(ctx, freq);
    osc2.detune.value = 3;

    const g = ctx.createGain();
    g.gain.value = level * 0.3;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(g);
    g.connect(this.droneGain);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);

    return {
      stop: () => {
        try {
          osc1.stop();
          osc2.stop();
          lfo.stop();
          osc1.disconnect();
          osc2.disconnect();
          lfo.disconnect();
          filter.disconnect();
          g.disconnect();
        } catch {
          // noop
        }
      },
    };
  }

  // ==================== METRONOME & JALRA SYNTHESIS ====================

  public scheduleMetronomeClick(
    sound: MetronomeSoundType,
    accent: 'accent' | 'normal' | 'sub',
    atTime?: number,
    volume = 0.8,
  ): void {
    const ctx = this.ensureContextSync();
    if (!this.compressor) return;
    const t = atTime ?? ctx.currentTime;

    const gain = ctx.createGain();
    const level =
      (accent === 'accent' ? 0.65 : accent === 'normal' ? 0.42 : 0.22) * Math.max(0, Math.min(1, volume));

    if (sound === 'woodblock') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const baseFreq = accent === 'accent' ? 1150 : accent === 'normal' ? 840 : 620;
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, t + 0.045);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(level, t + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);

      osc.connect(gain);
      gain.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.065);
    } else if (sound === 'bell') {
      [1, 2.756, 5.4].forEach((ratio, idx) => {
        const osc = ctx.createOscillator();
        const pGain = ctx.createGain();
        osc.type = 'sine';
        const f = accent === 'accent' ? 1320 : accent === 'normal' ? 990 : 740;
        osc.frequency.setValueAtTime(this.clampFreq(ctx, f * ratio), t);
        pGain.gain.setValueAtTime(level / (idx + 1.2), t);
        pGain.gain.exponentialRampToValueAtTime(0.0001, t + (accent === 'accent' ? 0.28 : 0.14));
        osc.connect(pGain);
        pGain.connect(this.compressor!);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    } else if (sound === 'rim') {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(accent === 'accent' ? 520 : 390, t);
      osc.frequency.exponentialRampToValueAtTime(160, t + 0.035);
      filter.type = 'highpass';
      filter.frequency.value = 300;
      gain.gain.setValueAtTime(level, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.045);
    } else {
      const osc = ctx.createOscillator();
      osc.type = accent === 'accent' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(accent === 'accent' ? 1600 : accent === 'normal' ? 1050 : 720, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(level, t + 0.001);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
      osc.connect(gain);
      gain.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.038);
    }
  }

  public async playJalraHit(
    sound: JalraSoundType,
    accent: 'sam' | 'strong' | 'medium' | 'weak' | 'khali',
    atTime?: number,
    volume = 0.8,
  ): Promise<void> {
    const ctx = this.ensureContextSync();
    if (!this.compressor) return;
    const t = atTime ?? ctx.currentTime;

    const ampBase =
      accent === 'sam'
        ? 0.55
        : accent === 'strong'
          ? 0.42
          : accent === 'medium'
            ? 0.3
            : accent === 'khali'
              ? 0.2
              : 0.24;
    const amp = ampBase * Math.max(0, Math.min(1, volume));

    if (sound === 'kartal') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(accent === 'sam' ? 1280 : 980, t);
      osc.frequency.exponentialRampToValueAtTime(340, t + 0.035);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400;
      bp.Q.value = 1.8;
      gain.gain.setValueAtTime(amp * 0.7, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      osc.connect(bp);
      bp.connect(gain);
      gain.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.065);
    }

    const basePitch =
      sound === 'manjira'
        ? 1480
        : sound === 'bell'
          ? 760
          : sound === 'kartal'
            ? 2100
            : 1080;

    const ratios = sound === 'bell' ? [1, 2.0, 2.98, 4.12] : [1, 1.54, 2.38, 3.16, 4.72];
    const decay =
      accent === 'sam'
        ? sound === 'bell'
          ? 0.72
          : 0.55
        : accent === 'khali'
          ? 0.14
          : sound === 'manjira'
            ? 0.36
            : 0.28;

    const masterHitGain = ctx.createGain();
    masterHitGain.gain.setValueAtTime(0.001, t);
    masterHitGain.gain.linearRampToValueAtTime(amp, t + 0.003);
    masterHitGain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    masterHitGain.connect(this.compressor);

    ratios.forEach((r, idx) => {
      const osc = ctx.createOscillator();
      const pGain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(this.clampFreq(ctx, basePitch * r * (accent === 'khali' ? 0.88 : 1)), t);
      pGain.gain.value = 1 / (idx + 1.15);
      osc.connect(pGain);
      pGain.connect(masterHitGain);
      osc.start(t);
      osc.stop(t + decay + 0.02);
    });

    const bufferSize = Math.floor(ctx.sampleRate * 0.035);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = sound === 'bell' ? 2400 : 3800;
    const nGain = ctx.createGain();
    nGain.gain.value = amp * 0.35;
    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(this.compressor);
    noise.start(t);
  }
}

export const audioEngine = new SurSthalaAudioEngine();
