import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ZoomIn, ZoomOut } from 'lucide-react';

interface WaveformCanvasProps {
  isLive?: boolean;
  liveChunk?: Float32Array | null;
  peaks?: number[];
  durationSeconds?: number;
  currentTime?: number;
  onSeek?: (seconds: number) => void;
  height?: number;
  filterLabel?: string;
  isClipping?: boolean;
}

export const WaveformCanvas: React.FC<WaveformCanvasProps> = ({
  isLive = false,
  liveChunk = null,
  peaks = [],
  durationSeconds = 15,
  currentTime = 0,
  onSeek,
  height = 140,
  filterLabel = 'BELL (20-200 Hz)',
  isClipping = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  // Live rolling buffer for oscilloscope mode (keeps last ~2 seconds of 8kHz audio = 16,000 samples)
  const rollingBufferRef = useRef<Float32Array>(new Float32Array(16000));
  const writeHeadRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);

  // Update rolling buffer whenever a live chunk arrives
  useEffect(() => {
    if (isLive && liveChunk && liveChunk.length > 0) {
      const buffer = rollingBufferRef.current;
      let writeHead = writeHeadRef.current;

      for (let i = 0; i < liveChunk.length; i++) {
        buffer[writeHead] = liveChunk[i];
        writeHead = (writeHead + 1) % buffer.length;
      }
      writeHeadRef.current = writeHead;
    }
  }, [isLive, liveChunk]);

  // Canvas drawing loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let active = true;

    const render = () => {
      if (!active) return;

      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const ch = height;

      if (canvas.width !== width * dpr || canvas.height !== ch * dpr) {
        canvas.width = width * dpr;
        canvas.height = ch * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Clean background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, ch);

      // Subtle clinical gridlines
      ctx.strokeStyle = '#EDF2F7';
      ctx.lineWidth = 1;
      const gridSpacingX = width / 12;
      for (let x = gridSpacingX; x < width; x += gridSpacingX) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, ch);
        ctx.stroke();
      }

      const midY = ch / 2;
      // Center zero-baseline
      ctx.strokeStyle = '#DDE6F0';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.stroke();
      ctx.setLineDash([]);

      if (isLive) {
        // LIVE OSCILLOSCOPE PCG RENDERING
        const buffer = rollingBufferRef.current;
        const total = buffer.length;
        const writeHead = writeHeadRef.current;

        ctx.beginPath();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = '#1565D8'; // Brand primary blue
        ctx.lineJoin = 'round';

        const step = total / width;
        for (let x = 0; x < width; x++) {
          const sampleIdx = (writeHead + Math.floor(x * step)) % total;
          const val = buffer[sampleIdx] || 0;
          // Scale to canvas amplitude
          const y = midY - val * (midY - 14);
          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();

        // Right scanning needle pulse
        ctx.fillStyle = isClipping ? '#F28C28' : '#16845B';
        ctx.beginPath();
        ctx.arc(width - 6, midY, 4, 0, Math.PI * 2);
        ctx.fill();

        animFrameRef.current = requestAnimationFrame(render);
      } else {
        // STATIC RECORDING PLAYBACK WITH ZOOM & SCRUB
        const data = peaks && peaks.length > 0 ? peaks : [];
        if (data.length > 0) {
          const effectiveWidth = width * zoomLevel;
          const step = effectiveWidth / (data.length - 1);

          // Calculate visible window based on current playback progress
          const progress = durationSeconds > 0 ? currentTime / durationSeconds : 0;
          let scrollOffset = 0;
          if (zoomLevel > 1) {
            const centerTarget = progress * effectiveWidth;
            scrollOffset = Math.max(0, Math.min(centerTarget - width / 2, effectiveWidth - width));
          }

          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, width, ch);
          ctx.clip();
          ctx.translate(-scrollOffset, 0);

          // Draw PCG symmetric envelope
          ctx.fillStyle = '#EAF3FF'; // Soft blue fill
          ctx.beginPath();
          ctx.moveTo(0, midY);
          for (let i = 0; i < data.length; i++) {
            const x = i * step;
            const amp = Math.min(1.0, data[i]);
            const y = midY - amp * (midY - 14);
            ctx.lineTo(x, y);
          }
          for (let i = data.length - 1; i >= 0; i--) {
            const x = i * step;
            const amp = Math.min(1.0, data[i]);
            const y = midY + amp * (midY - 14);
            ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.fill();

          // Draw PCG contour lines
          ctx.strokeStyle = '#1565D8';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let i = 0; i < data.length; i++) {
            const x = i * step;
            const amp = Math.min(1.0, data[i]);
            const y = midY - amp * (midY - 14);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          ctx.beginPath();
          for (let i = 0; i < data.length; i++) {
            const x = i * step;
            const amp = Math.min(1.0, data[i]);
            const y = midY + amp * (midY - 14);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          // Draw Current Playhead Cursor
          const playheadX = progress * effectiveWidth;
          ctx.strokeStyle = '#F28C28'; // Orange accent cursor
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(playheadX, 0);
          ctx.lineTo(playheadX, ch);
          ctx.stroke();

          // Playhead handle
          ctx.fillStyle = '#F28C28';
          ctx.beginPath();
          ctx.arc(playheadX, 8, 4.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }
      }

      ctx.restore();
    };

    render();

    return () => {
      active = false;
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [isLive, peaks, durationSeconds, currentTime, zoomLevel, height, isClipping]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isLive || !onSeek || !canvasRef.current || durationSeconds <= 0) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const fraction = Math.max(0, Math.min(1, clickX / rect.width));
    onSeek(fraction * durationSeconds);
  };

  return (
    <div className="relative w-full rounded-xl border border-border bg-surface shadow-subtle overflow-hidden">
      {/* Waveform Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-border/80 bg-surface/95 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-bold text-primary tracking-wide flex items-center gap-1.5 shrink-0">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" aria-hidden="true" />
            PCG
          </span>
          <span className="text-navy-secondary font-medium hidden sm:inline">Phonocardiogram</span>
          <span className="text-[11px] px-2 py-0.5 rounded-md bg-brand-100 text-brand-700 font-semibold uppercase truncate">
            {filterLabel}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 ml-auto">
          {isClipping && (
            <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-900 bg-accent-orange-soft border border-accent-orange/30 px-2 py-0.5 rounded-md">
              <AlertCircle className="w-3.5 h-3.5 text-accent-orange" />
              Clip
            </span>
          )}

          {!isLive && (
            <div className="flex items-center gap-1 text-navy-secondary">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(1, z - 1))}
                disabled={zoomLevel <= 1}
                className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-35 min-h-[36px] min-w-[36px] flex items-center justify-center transition-colors"
                title="Zoom Out Waveform"
                aria-label="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-mono font-semibold tabular-nums">{zoomLevel}x</span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(4, z + 1))}
                disabled={zoomLevel >= 4}
                className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-35 min-h-[36px] min-w-[36px] flex items-center justify-center transition-colors"
                title="Zoom In Waveform"
                aria-label="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="font-mono text-xs font-semibold text-navy-primary tabular-nums">
            {isLive ? (
              <span className="text-accent-green flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-accent-green animate-ping" aria-hidden="true" />
                STREAMING
              </span>
            ) : (
              <span>
                {currentTime.toFixed(1)}s / {durationSeconds.toFixed(1)}s
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Canvas Element */}
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        style={{ height: `${height}px` }}
        className={`w-full block ${!isLive ? 'cursor-pointer' : ''}`}
        aria-label="Phonocardiogram acoustic waveform display"
      />
    </div>
  );
};
