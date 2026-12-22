import React, { useEffect, useRef, useState } from 'react';
import { Film, Image as ImageIcon, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { formatDuration, MediaItem } from '../types';

interface MediaRendererProps {
  item: MediaItem;
  className?: string;
  interactiveVideo?: boolean;
  autoPlay?: boolean;
  playToggleSignal?: number;
  thumbnail?: boolean;
  /** Adapts directly to the image's natural aspect ratio with no blurred sidebars */
  adaptive?: boolean;
  /** Optional custom max height class for adaptive mode (e.g. max-h-[38dvh]) */
  maxHeightClass?: string;
}

export const MediaRenderer: React.FC<MediaRendererProps> = ({
  item,
  className = '',
  interactiveVideo = false,
  autoPlay = false,
  playToggleSignal = 0,
  thumbnail = false,
  adaptive = false,
  maxHeightClass = 'max-h-[54dvh]',
}) => {
  const [imgError, setImgError] = useState(false);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isMuted, setIsMuted] = useState(true);
  const [simElapsed, setSimElapsed] = useState(0);
  const [realElapsed, setRealElapsed] = useState(0);
  const [realDuration, setRealDuration] = useState(item.durationSec ?? 0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setImgError(false);
    setSimElapsed(0);
    setRealElapsed(0);
    setRealDuration(item.durationSec ?? 0);
    setIsPlaying(autoPlay);
  }, [item.id, autoPlay, item.durationSec]);

  useEffect(() => {
    if (!interactiveVideo || item.type !== 'video' || playToggleSignal === 0) return;
    setIsPlaying((prev) => !prev);
  }, [playToggleSignal, interactiveVideo, item.type]);

  useEffect(() => {
    if (item.type !== 'video' || item.isSimulatedVideo || !videoRef.current) return;
    if (isPlaying) {
      videoRef.current.play().catch(() => setIsPlaying(false));
    } else {
      videoRef.current.pause();
    }
  }, [isPlaying, item.type, item.isSimulatedVideo]);

  useEffect(() => {
    if (!item.isSimulatedVideo || !isPlaying || !interactiveVideo) return;
    const total = item.durationSec ?? 15;
    const id = window.setInterval(() => {
      setSimElapsed((prev) => {
        const next = prev + 0.1;
        return next >= total ? 0 : next;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [item.isSimulatedVideo, item.durationSec, isPlaying, interactiveVideo]);

  const handleTogglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsPlaying((prev) => !prev);
  };

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMuted((prev) => {
      const next = !prev;
      if (videoRef.current) videoRef.current.muted = next;
      return next;
    });
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>, total: number, isReal: boolean) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const targetTime = ratio * total;
    if (isReal && videoRef.current) {
      videoRef.current.currentTime = targetTime;
      setRealElapsed(targetTime);
    } else {
      setSimElapsed(targetTime);
    }
  };

  const styleObj: React.CSSProperties = {
    transform: item.visualStyle?.transform,
    filter: item.visualStyle?.filter,
  };

  if (imgError) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-[#E5E5EA] text-[#8E8E93] ${className}`}
      >
        {item.type === 'video' ? (
          <Film className="h-8 w-8 mb-2 opacity-70" strokeWidth={1.6} />
        ) : (
          <ImageIcon className="h-8 w-8 mb-2 opacity-70" strokeWidth={1.6} />
        )}
        <span className="text-xs font-medium px-3 text-center truncate max-w-full">
          {item.filename}
        </span>
      </div>
    );
  }

  // Real Video File
  if (item.type === 'video' && !item.isSimulatedVideo) {
    const duration = realDuration || item.durationSec || 1;
    const progressPct = Math.min(100, (realElapsed / duration) * 100);
    return (
      <div
        className={`relative overflow-hidden bg-black ${
          adaptive ? 'inline-block max-w-full leading-none' : ''
        } ${className}`}
      >
        <video
          ref={videoRef}
          src={item.src}
          preload="metadata"
          className={
            adaptive
              ? `block w-auto h-auto max-w-full ${maxHeightClass}`
              : 'h-full w-full object-cover'
          }
          playsInline
          loop
          muted={isMuted}
          onLoadedMetadata={(e) => {
            if (Number.isFinite(e.currentTarget.duration)) {
              setRealDuration(e.currentTarget.duration);
            }
          }}
          onTimeUpdate={(e) => setRealElapsed(e.currentTarget.currentTime)}
          onError={() => setImgError(true)}
        />

        {thumbnail && (
          <div className="pointer-events-none absolute top-2.5 right-2.5 flex items-center gap-1 rounded-full ios-glass-dark px-2 py-0.5 text-[11px] font-medium text-white tabular-nums">
            <Play className="h-2.5 w-2.5 fill-white" />
            <span>{formatDuration(item.durationSec)}</span>
          </div>
        )}

        {interactiveVideo && (
          <>
            {!isPlaying && (
              <button
                type="button"
                onClick={handleTogglePlay}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label="Lire la vidéo"
                className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full ios-glass-dark text-white transition-transform duration-150 hover:scale-105 active:scale-95"
              >
                <Play className="h-7 w-7 fill-white ml-0.5" />
              </button>
            )}

            <div className="absolute inset-x-0 top-0 p-3 flex items-center justify-between gap-2 bg-gradient-to-b from-black/50 to-transparent">
              <span className="inline-flex items-center gap-1.5 rounded-full ios-glass-dark px-2.5 py-1 text-[11px] font-medium text-white tabular-nums">
                <Film className="h-3 w-3" />
                {formatDuration(realElapsed)} / {formatDuration(duration)}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  onPointerDown={(e) => e.stopPropagation()}
                  aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
                  className="flex h-9 w-9 items-center justify-center rounded-full ios-glass-dark text-white active:scale-95"
                >
                  {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  onPointerDown={(e) => e.stopPropagation()}
                  aria-label={isPlaying ? 'Mettre en pause' : 'Lire la vidéo'}
                  className="flex h-9 w-9 items-center justify-center rounded-full ios-glass-dark text-white active:scale-95"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4 fill-white" />
                  ) : (
                    <Play className="h-4 w-4 fill-white ml-0.5" />
                  )}
                </button>
              </div>
            </div>

            <div
              onClick={(e) => handleSeek(e, duration, true)}
              onPointerDown={(e) => e.stopPropagation()}
              role="slider"
              aria-label="Position de la vidéo"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(realElapsed)}
              className="absolute inset-x-4 top-[54px] h-5 flex items-center cursor-pointer"
            >
              <div className="h-1 w-full rounded-full bg-white/30 overflow-hidden backdrop-blur-sm">
                <div
                  className="h-full rounded-full bg-white transition-[width] duration-100"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // Sample Playable Video Clip
  if (item.type === 'video' && item.isSimulatedVideo) {
    const duration = item.durationSec ?? 15;
    const progressPct = Math.min(100, (simElapsed / duration) * 100);
    return (
      <div
        className={`relative overflow-hidden ${
          adaptive ? 'inline-block max-w-full leading-none' : ''
        } ${className}`}
      >
        <img
          src={item.src}
          alt={item.location ? `Vidéo — ${item.location}` : item.filename}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setImgError(true)}
          className={`relative select-none ${
            adaptive
              ? `block w-auto h-auto max-w-full ${maxHeightClass}`
              : 'h-full w-full object-cover'
          } ${
            interactiveVideo
              ? `animate-kenburns ${isPlaying ? '' : 'animate-kenburns-paused'}`
              : ''
          }`}
          style={interactiveVideo ? undefined : styleObj}
        />

        {thumbnail && (
          <div className="pointer-events-none absolute top-2.5 right-2.5 flex items-center gap-1 rounded-full ios-glass-dark px-2 py-0.5 text-[11px] font-medium text-white tabular-nums">
            <Play className="h-2.5 w-2.5 fill-white" />
            <span>{formatDuration(duration)}</span>
          </div>
        )}

        {interactiveVideo && (
          <>
            {!isPlaying && (
              <button
                type="button"
                onClick={handleTogglePlay}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label="Lire la vidéo"
                className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full ios-glass-dark text-white transition-transform duration-150 hover:scale-105 active:scale-95"
              >
                <Play className="h-7 w-7 fill-white ml-0.5" />
              </button>
            )}

            <div className="absolute inset-x-0 top-0 p-3 flex items-center justify-between gap-2 bg-gradient-to-b from-black/45 to-transparent">
              <span className="inline-flex items-center gap-1.5 rounded-full ios-glass-dark px-2.5 py-1 text-[11px] font-medium text-white tabular-nums">
                <Film className="h-3 w-3" />
                {formatDuration(simElapsed)} / {formatDuration(duration)}
              </span>

              <button
                type="button"
                onClick={handleTogglePlay}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label={isPlaying ? 'Mettre en pause' : 'Lire la vidéo'}
                className="flex h-9 w-9 items-center justify-center rounded-full ios-glass-dark text-white active:scale-95"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-white" />
                ) : (
                  <Play className="h-4 w-4 fill-white ml-0.5" />
                )}
              </button>
            </div>

            <div
              onClick={(e) => handleSeek(e, duration, false)}
              onPointerDown={(e) => e.stopPropagation()}
              role="slider"
              aria-label="Position de la vidéo"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(simElapsed)}
              className="absolute inset-x-4 top-[54px] h-5 flex items-center cursor-pointer"
            >
              <div className="h-1 w-full rounded-full bg-white/30 overflow-hidden backdrop-blur-sm">
                <div
                  className="h-full rounded-full bg-white transition-[width] duration-100"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // Standard Photo — natural aspect ratio, zero blurred sides
  return (
    <div
      className={`relative overflow-hidden ${
        adaptive ? 'inline-block max-w-full leading-none' : ''
      } ${className}`}
    >
      <img
        src={item.src}
        alt={item.location ? `Photo — ${item.location}` : item.filename}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setImgError(true)}
        className={`relative select-none ${
          adaptive
            ? `block w-auto h-auto max-w-full ${maxHeightClass}`
            : 'h-full w-full object-cover'
        }`}
        style={styleObj}
      />
    </div>
  );
};
