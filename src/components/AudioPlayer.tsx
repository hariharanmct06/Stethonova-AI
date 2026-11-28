import React, { useEffect, useRef, useState } from 'react';
import { ListeningFilter } from '../types/stethonova';
import { LISTENING_FILTERS } from '../constants/auscultation';
import { StethoscopeAudioPlayer } from '../services/audioEngine';
import { Play, Pause, RotateCcw, Volume2, VolumeX, SlidersHorizontal, Info } from 'lucide-react';

interface AudioPlayerProps {
  audioBlob?: Blob;
  audioUrl?: string;
  initialFilter?: ListeningFilter;
  onFilterChange?: (filter: ListeningFilter) => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  seekTime?: number;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({
  audioBlob,
  audioUrl,
  initialFilter = 'bell',
  onFilterChange,
  onTimeUpdate,
  seekTime,
}) => {
  const playerRef = useRef<StethoscopeAudioPlayer | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(15);
  const [activeFilter, setActiveFilter] = useState<ListeningFilter>(initialFilter);
  const [volume, setVolume] = useState<number>(1.0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showFilterInfo, setShowFilterInfo] = useState<boolean>(false);

  useEffect(() => {
    const player = new StethoscopeAudioPlayer();
    playerRef.current = player;

    player.onTimeUpdate = (cur, dur) => {
      setCurrentTime(cur);
      setDuration(dur);
      if (onTimeUpdate) onTimeUpdate(cur, dur);
    };

    player.onEnded = () => {
      setIsPlaying(false);
    };

    player.setFilter(activeFilter);

    if (audioBlob) {
      player.loadAudio(audioBlob).then((buf) => {
        setDuration(buf.duration);
      });
    } else if (audioUrl) {
      player.loadAudio(audioUrl).then((buf) => {
        setDuration(buf.duration);
      });
    }

    return () => {
      player.destroy();
      playerRef.current = null;
    };
  }, [audioBlob, audioUrl]);

  // Handle external seek request
  useEffect(() => {
    if (seekTime !== undefined && playerRef.current) {
      playerRef.current.seek(seekTime);
    }
  }, [seekTime]);

  const togglePlay = () => {
    if (!playerRef.current) return;
    if (isPlaying) {
      playerRef.current.pause();
      setIsPlaying(false);
    } else {
      playerRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleRestart = () => {
    if (!playerRef.current) return;
    playerRef.current.seek(0);
    if (!isPlaying) {
      playerRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const target = parseFloat(e.target.value);
    setCurrentTime(target);
    if (playerRef.current) {
      playerRef.current.seek(target);
    }
  };

  const handleFilterSelect = (filterId: ListeningFilter) => {
    setActiveFilter(filterId);
    if (playerRef.current) {
      playerRef.current.setFilter(filterId);
    }
    if (onFilterChange) onFilterChange(filterId);
  };

  const toggleMute = () => {
    if (!playerRef.current) return;
    if (isMuted) {
      playerRef.current.setVolume(volume);
      setIsMuted(false);
    } else {
      playerRef.current.setVolume(0);
      setIsMuted(true);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    setVolume(vol);
    setIsMuted(vol === 0);
    if (playerRef.current) {
      playerRef.current.setVolume(vol);
    }
  };

  const activeFilterInfo = LISTENING_FILTERS[activeFilter];

  return (
    <div className="bg-surface rounded-2xl border border-border p-4 sm:p-5 shadow-card">
      {/* Player Top Controls */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Play / Pause / Restart + Time */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="w-12 h-12 rounded-full bg-primary hover:bg-primary-hover text-white flex items-center justify-center shadow-md active:scale-95 transition-all touch-target shrink-0"
              title={isPlaying ? 'Pause auscultation' : 'Play auscultation'}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="rounded-xl hover:bg-slate-100 text-navy-secondary hover:text-navy-primary active:scale-95 transition-all touch-target flex items-center justify-center shrink-0"
              title="Restart auscultation from beginning"
              aria-label="Restart"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <div className="font-mono text-xs font-semibold text-navy-primary ml-1 tabular-nums">
              <span>{currentTime.toFixed(1)}s</span>
              <span className="text-navy-secondary font-normal mx-1">/</span>
              <span className="text-navy-secondary">{duration.toFixed(1)}s</span>
            </div>
          </div>

          {/* Desktop inline scrubber */}
          <div className="hidden sm:flex flex-1 mx-2 items-center">
            <input
              type="range"
              min="0"
              max={duration || 15}
              step="0.05"
              value={currentTime}
              onChange={handleScrub}
              className="w-full accent-primary h-2 bg-slate-200 rounded-lg cursor-pointer"
              aria-label="Auscultation playback position"
            />
          </div>

          {/* Volume Slider */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleMute}
              className="rounded-xl hover:bg-slate-100 text-navy-secondary hover:text-navy-primary touch-target flex items-center justify-center"
              title={isMuted ? 'Unmute' : 'Mute'}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            >
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min="0"
              max="1.5"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="w-20 accent-primary h-2 bg-slate-200 rounded-lg cursor-pointer"
              aria-label="Volume level"
            />
          </div>
        </div>

        {/* Mobile full-width scrubber */}
        <div className="sm:hidden w-full">
          <input
            type="range"
            min="0"
            max={duration || 15}
            step="0.05"
            value={currentTime}
            onChange={handleScrub}
            className="w-full accent-primary h-2 bg-slate-200 rounded-lg cursor-pointer"
            aria-label="Auscultation playback position"
          />
        </div>
      </div>

      {/* Listening Filter Selection Tabs */}
      <div className="mt-4 pt-4 border-t border-border/80">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-navy-primary">
            <SlidersHorizontal className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>Acoustic Listening Filters</span>
          </div>
          <button
            type="button"
            onClick={() => setShowFilterInfo(!showFilterInfo)}
            aria-expanded={showFilterInfo}
            className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 min-h-[36px] px-2 rounded-lg"
          >
            <Info className="w-3.5 h-3.5" />
            <span>{showFilterInfo ? 'Hide guidance' : 'Filter guide'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {Object.values(LISTENING_FILTERS).map((f) => {
            const isSelected = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => handleFilterSelect(f.id)}
                aria-pressed={isSelected}
                className={`min-h-[48px] py-2 px-3 rounded-xl text-left border transition-all ${
                  isSelected
                    ? 'border-primary bg-primary-soft/70 shadow-subtle text-primary font-bold'
                    : 'border-border bg-surface hover:bg-slate-50 text-navy-secondary'
                }`}
              >
                <div className="text-xs truncate">{f.name.split(' (')[0]}</div>
                <div className="text-[11px] text-navy-muted mt-0.5 font-mono">{f.band}</div>
              </button>
            );
          })}
        </div>

        {/* Selected Filter Explanation Card */}
        {showFilterInfo && (
          <div className="mt-3 bg-background border border-border rounded-xl p-3.5 text-xs text-navy-secondary animate-in">
            <p className="font-bold text-navy-primary">{activeFilterInfo.name} ({activeFilterInfo.band})</p>
            <p className="mt-1 leading-relaxed">{activeFilterInfo.description}</p>
            <p className="mt-1.5 text-primary font-semibold">Recommended for: {activeFilterInfo.recommendedFor}</p>
          </div>
        )}
      </div>
    </div>
  );
};
