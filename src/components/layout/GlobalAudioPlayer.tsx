import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, Radio, Square, Volume2, VolumeX } from 'lucide-react';
import { audioEngine, type ActiveTransportInfo } from '../../audio/audioEngine';

export const GlobalAudioPlayer: React.FC = () => {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [transport, setTransport] = useState<ActiveTransportInfo>({
    source: 'none',
    title: 'Studio Ready',
    subtitle: 'Select an instrument, drone, or rhythm to begin',
    route: '/',
    isPlaying: false,
  });
  const [volume, setVolume] = useState(audioEngine.getMasterVolume());
  const [muted, setMuted] = useState(false);
  const [audioState, setAudioState] = useState<'uninitialized' | AudioContextState>(audioEngine.getAudioState());

  useEffect(() => {
    const unsubT = audioEngine.subscribeTransport(setTransport);
    const unsubA = audioEngine.subscribeAudioState(setAudioState);
    return () => {
      unsubT();
      unsubA();
    };
  }, []);

  // Real-time master waveform strip
  useEffect(() => {
    let rafId = 0;
    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          const analyser = audioEngine.getAnalyser();
          if (analyser) {
            const data = new Uint8Array(analyser.frequencyBinCount);
            analyser.getByteTimeDomainData(data);

            const grad = ctx.createLinearGradient(0, 0, w, 0);
            grad.addColorStop(0, '#a855f7');
            grad.addColorStop(0.5, '#6366f1');
            grad.addColorStop(1, '#22d3ee');

            ctx.lineWidth = 2;
            ctx.strokeStyle = grad;
            ctx.beginPath();

            const step = Math.max(1, Math.floor(data.length / 120));
            for (let i = 0; i < data.length; i += step) {
              const x = (i / data.length) * w;
              const v = (data[i] - 128) / 128;
              const y = h / 2 + v * (h * 0.42);
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          } else {
            ctx.strokeStyle = 'rgba(139, 92, 246, 0.35)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, h / 2);
            ctx.lineTo(w, h / 2);
            ctx.stroke();
          }
        }
      }
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    setMuted(val === 0);
    audioEngine.setMasterVolume(val);
  };

  const toggleMute = () => {
    if (muted) {
      const restored = volume > 0 ? volume : 0.75;
      setMuted(false);
      setVolume(restored);
      audioEngine.setMasterVolume(restored);
    } else {
      setMuted(true);
      audioEngine.setMasterVolume(0);
    }
  };

  return (
    <div className="sticky bottom-0 z-30 h-16 px-4 sm:px-6 bg-white/85 dark:bg-[#090b13]/90 backdrop-blur-xl border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-4">
      {/* Left: Active Engine Info */}
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            transport.isPlaying
              ? 'bg-gradient-to-br from-violet-600 to-cyan-500 text-white shadow-lg shadow-violet-500/30'
              : 'bg-slate-200 dark:bg-white/10 text-slate-500 dark:text-slate-400'
          }`}
        >
          <Radio className={`w-4 h-4 ${transport.isPlaying ? 'animate-pulse' : ''}`} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm font-bold truncate">{transport.title}</span>
            {transport.isPlaying && (
              <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                Active
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{transport.subtitle}</div>
        </div>
      </div>

      {/* Center: Live Audio Waveform */}
      <div className="hidden md:flex items-center justify-center w-64 lg:w-80 h-10 rounded-xl bg-slate-100/80 dark:bg-black/35 border border-slate-200 dark:border-white/10 px-2">
        <canvas ref={canvasRef} width={300} height={34} className="w-full h-8" />
      </div>

      {/* Right: Transport & Master Volume */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => audioEngine.playTestTone()}
          title="Unlock audio & play test chord"
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-colors ${
            audioState === 'running'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
              : 'bg-amber-500/15 border-amber-400/40 text-amber-300 hover:bg-amber-500/25'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              audioState === 'running' ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
            }`}
          />
          <span>{audioState === 'running' ? 'Test Sound' : 'Enable Audio'}</span>
        </button>

        {transport.isPlaying && (
          <>
            <button
              type="button"
              onClick={() => navigate(transport.route)}
              title="Open active tool"
              className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
              <span>Open</span>
            </button>
            <button
              type="button"
              onClick={() => audioEngine.stopActiveTransport()}
              title="Stop active audio"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 border border-rose-500/30 text-xs font-semibold transition-colors"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Stop</span>
            </button>
          </>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute master audio' : 'Mute master audio'}
            className="text-slate-500 dark:text-slate-300 hover:text-violet-400"
          >
            {muted || volume === 0 ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            aria-label="Master Volume"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            className="studio-slider w-20 sm:w-24"
          />
        </div>
      </div>
    </div>
  );
};
