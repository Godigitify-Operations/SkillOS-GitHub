"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type RefObject,
} from "react";
import {
  Loader2,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/utils";

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, "0");
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${ss}`;
  return `${m}:${ss}`;
}

export interface CustomVideoPlayerProps {
  src: string;
  title?: string;
  poster?: string;
  initialPosition?: number;
  videoRef?: RefObject<HTMLVideoElement | null>;
  onTimeUpdate?: (currentTime: number) => void;
  onPause?: (currentTime: number) => void;
  onEnded?: (currentTime: number) => void;
  onError?: () => void;
  className?: string;
}

export function CustomVideoPlayer(props: CustomVideoPlayerProps) {
  return <CustomVideoPlayerInner key={props.src} {...props} />;
}

function CustomVideoPlayerInner({
  src,
  title,
  poster,
  initialPosition = 0,
  videoRef: externalRef,
  onTimeUpdate,
  onPause,
  onEnded,
  onError,
  className,
}: CustomVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const internalRef = useRef<HTMLVideoElement>(null);
  const videoRef = externalRef ?? internalRef;
  const hideTimerRef = useRef<number | null>(null);
  const appliedInitialSeek = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [speedOpen, setSpeedOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPct, setHoverPct] = useState(0);

  const clearHideTimer = () => {
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  const revealControls = () => {
    setShowControls(true);
    clearHideTimer();
    if (videoRef.current && !videoRef.current.paused) {
      hideTimerRef.current = window.setTimeout(() => {
        setShowControls(false);
        setSpeedOpen(false);
      }, 2600);
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      clearHideTimer();
    };
  }, []);

  const updateBuffered = () => {
    const el = videoRef.current;
    if (!el || el.buffered.length === 0) return;
    const t = el.currentTime;
    let end = el.buffered.end(el.buffered.length - 1);
    for (let i = 0; i < el.buffered.length; i++) {
      if (el.buffered.start(i) <= t && el.buffered.end(i) >= t) {
        end = el.buffered.end(i);
        break;
      }
    }
    setBufferedEnd(end);
  };

  const togglePlay = async () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused || el.ended) {
      try {
        await el.play();
      } catch {
        // Autoplay or transient abort
      }
    } else {
      el.pause();
    }
    revealControls();
  };

  const seekBy = (deltaSeconds: number) => {
    const el = videoRef.current;
    if (!el || !Number.isFinite(el.duration)) return;
    const next = Math.max(0, Math.min(el.duration, el.currentTime + deltaSeconds));
    el.currentTime = next;
    setCurrentTime(next);
    revealControls();
  };

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.muted || el.volume === 0) {
      el.muted = false;
      if (el.volume === 0) {
        el.volume = 0.8;
        setVolume(0.8);
      }
      setIsMuted(false);
    } else {
      el.muted = true;
      setIsMuted(true);
    }
    revealControls();
  };

  const handleVolumeChange = (nextVal: number) => {
    const el = videoRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(1, nextVal));
    el.volume = clamped;
    el.muted = clamped === 0;
    setVolume(clamped);
    setIsMuted(clamped === 0);
  };

  const handleSpeedChange = (rate: number) => {
    const el = videoRef.current;
    if (el) el.playbackRate = rate;
    setPlaybackRate(rate);
    setSpeedOpen(false);
  };

  const seekTo = (nextTime: number) => {
    const el = videoRef.current;
    if (!el || !Number.isFinite(el.duration)) return;
    const clamped = Math.max(0, Math.min(el.duration, nextTime));
    el.currentTime = clamped;
    setCurrentTime(clamped);
    revealControls();
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    const videoEl = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else if (typeof el.requestFullscreen === "function") {
        await el.requestFullscreen();
      } else if (videoEl && typeof videoEl.webkitEnterFullscreen === "function") {
        videoEl.webkitEnterFullscreen();
      }
    } catch {
      // Ignore fullscreen rejections or unsupported environments
    }
    revealControls();
  };

  const togglePiP = async () => {
    const el = videoRef.current;
    if (!el || !("pictureInPictureEnabled" in document)) return;
    try {
      if (document.pictureInPictureElement === el) {
        await document.exitPictureInPicture();
      } else {
        await el.requestPictureInPicture();
      }
    } catch {
      // Ignore unsupported PiP errors
    }
  };

  const handleScrub = (e: MouseEvent<HTMLDivElement>) => {
    const el = videoRef.current;
    if (!el || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const next = ratio * duration;
    el.currentTime = next;
    setCurrentTime(next);
    revealControls();
  };

  const handleScrubHover = (e: MouseEvent<HTMLDivElement>) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverPct(ratio * 100);
    setHoverTime(ratio * duration);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const isInput =
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      e.target instanceof HTMLSelectElement;
    if (isInput) return;
    if (e.target instanceof HTMLButtonElement && (e.key === " " || e.key === "Enter")) {
      return;
    }
    switch (e.key.toLowerCase()) {
      case " ":
      case "k":
        e.preventDefault();
        void togglePlay();
        break;
      case "arrowleft":
      case "j":
        e.preventDefault();
        seekBy(-10);
        break;
      case "arrowright":
      case "l":
        e.preventDefault();
        seekBy(10);
        break;
      case "m":
        e.preventDefault();
        toggleMute();
        break;
      case "f":
        e.preventDefault();
        void toggleFullscreen();
        break;
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;
  const controlsVisible = showControls || !isPlaying || speedOpen;
  const pipSupported = typeof document !== "undefined" && Boolean(document.pictureInPictureEnabled);
  const fullscreenSupported =
    typeof document !== "undefined" &&
    (Boolean(document.fullscreenEnabled) ||
      (typeof HTMLVideoElement !== "undefined" &&
        "webkitEnterFullscreen" in HTMLVideoElement.prototype));

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label={title ? `Video player: ${title}` : "Video player"}
      onMouseMove={revealControls}
      onMouseLeave={() => {
        if (isPlaying && !speedOpen) setShowControls(false);
      }}
      onKeyDown={handleKeyDown}
      className={cn(
        "group relative aspect-video w-full overflow-hidden rounded-xl bg-[#070B1E] select-none outline-none focus-visible:ring-2 focus-visible:ring-[#3445CA]",
        className,
      )}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        preload="auto"
        playsInline
        className="h-full w-full cursor-pointer object-contain"
        onClick={() => void togglePlay()}
        onDoubleClick={() => void toggleFullscreen()}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          setDuration(Number.isFinite(el.duration) ? el.duration : 0);
          // Skip redundant initial seek when starting near 0s to avoid extra range requests
          if (!appliedInitialSeek.current && initialPosition > 2) {
            appliedInitialSeek.current = true;
            el.currentTime = Math.min(initialPosition, el.duration || initialPosition);
            setCurrentTime(el.currentTime);
          } else {
            appliedInitialSeek.current = true;
          }
          updateBuffered();
        }}
        onProgress={updateBuffered}
        onLoadStart={() => setIsBuffering(true)}
        onWaiting={() => setIsBuffering(true)}
        onSeeking={() => setIsBuffering(true)}
        onSeeked={() => setIsBuffering(false)}
        onCanPlay={() => setIsBuffering(false)}
        onPlaying={() => {
          setIsBuffering(false);
          setIsPlaying(true);
          revealControls();
        }}
        onPause={(e) => {
          setIsPlaying(false);
          setShowControls(true);
          clearHideTimer();
          onPause?.(e.currentTarget.currentTime);
        }}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime);
          updateBuffered();
          onTimeUpdate?.(e.currentTarget.currentTime);
        }}
        onEnded={(e) => {
          setIsPlaying(false);
          setShowControls(true);
          clearHideTimer();
          onEnded?.(e.currentTarget.currentTime);
        }}
        onError={() => {
          setIsBuffering(false);
          setHasError(true);
          onError?.();
        }}
      />

      {/* Buffering Spinner */}
      {isBuffering && !hasError && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
          <div className="flex items-center gap-2.5 rounded-full bg-black/60 px-4 py-2 text-xs font-medium text-white backdrop-blur-sm">
            <Loader2 className="size-4 animate-spin text-[#F5C451]" />
            <span>Buffering…</span>
          </div>
        </div>
      )}

      {/* Center Play Overlay (when paused & ready) */}
      {!isPlaying && !isBuffering && !hasError && (
        <button
          type="button"
          onClick={() => void togglePlay()}
          aria-label="Play video"
          className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/20 transition-colors hover:bg-black/30"
        >
          <span className="flex size-16 items-center justify-center rounded-full bg-[#3445CA] text-white shadow-[0_12px_32px_rgba(52,69,202,0.55)] transition-transform duration-150 hover:scale-105">
            <Play className="ml-1 size-7 fill-current" />
          </span>
        </button>
      )}

      {/* Controls Chrome */}
      <div
        className={cn(
          "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pt-10 pb-3 transition-opacity duration-200",
          controlsVisible ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        {/* Scrub / Buffered Bar */}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Seek video"
          aria-valuemin={0}
          aria-valuemax={Math.floor(duration)}
          aria-valuenow={Math.floor(currentTime)}
          aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
          onClick={handleScrub}
          onMouseMove={handleScrubHover}
          onMouseLeave={() => setHoverTime(null)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
              e.preventDefault();
              e.stopPropagation();
              seekBy(-5);
            } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
              e.preventDefault();
              e.stopPropagation();
              seekBy(5);
            } else if (e.key === "Home") {
              e.preventDefault();
              e.stopPropagation();
              seekTo(0);
            } else if (e.key === "End") {
              e.preventDefault();
              e.stopPropagation();
              seekTo(duration);
            }
          }}
          className="group/bar relative mb-3 flex h-4 cursor-pointer items-center outline-none focus-visible:ring-2 focus-visible:ring-[#F5C451] rounded"
        >
          {hoverTime !== null && (
            <div
              className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded bg-black/85 px-1.5 py-0.5 text-[11px] font-medium text-white tabular-nums"
              style={{ left: `${hoverPct}%` }}
            >
              {formatTime(hoverTime)}
            </div>
          )}
          <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/25 transition-all group-hover/bar:h-1.5">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-white/40 transition-all duration-150"
              style={{ width: `${bufferedPct}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-[#F5C451]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div
            className="pointer-events-none absolute size-3 -translate-x-1/2 rounded-full bg-[#F5C451] opacity-0 shadow transition-opacity group-hover/bar:opacity-100"
            style={{ left: `${progressPct}%` }}
          />
        </div>

        {/* Bottom Controls Row */}
        <div className="flex items-center justify-between gap-3 text-white">
          {/* Left: Play, Skip, Volume, Time */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => void togglePlay()}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-white/15"
            >
              {isPlaying ? <Pause className="size-4 fill-current" /> : <Play className="ml-0.5 size-4 fill-current" />}
            </button>

            <button
              type="button"
              onClick={() => seekBy(-10)}
              aria-label="Rewind 10 seconds"
              className="hidden size-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-white/15 sm:flex"
            >
              <RotateCcw className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => seekBy(10)}
              aria-label="Forward 10 seconds"
              className="hidden size-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-white/15 sm:flex"
            >
              <RotateCw className="size-4" />
            </button>

            <div className="group/vol flex items-center gap-1">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted || volume === 0 ? "Unmute" : "Mute"}
                className="flex size-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-white/15"
              >
                {isMuted || volume === 0 ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                aria-label="Volume"
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="hidden h-1 w-16 cursor-pointer appearance-none rounded-full bg-white/30 accent-[#F5C451] sm:block"
              />
            </div>

            <span className="ml-1 text-xs font-medium text-white/90 tabular-nums">
              {formatTime(currentTime)} <span className="text-white/50">/ {formatTime(duration)}</span>
            </span>
          </div>

          {/* Right: Speed, PiP, Fullscreen */}
          <div className="relative flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSpeedOpen((prev) => !prev)}
              aria-label="Playback speed"
              className="h-8 min-w-[44px] cursor-pointer rounded-lg px-2 text-xs font-semibold text-white/90 tabular-nums transition-colors hover:bg-white/15"
            >
              {playbackRate}×
            </button>

            {speedOpen && (
              <div
                role="menu"
                aria-label="Select playback speed"
                className="absolute right-10 bottom-10 z-20 flex flex-col overflow-hidden rounded-lg border border-white/15 bg-[#0D1538]/95 py-1 shadow-xl backdrop-blur-md"
              >
                {PLAYBACK_RATES.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    role="menuitem"
                    onClick={() => handleSpeedChange(rate)}
                    className={cn(
                      "cursor-pointer px-4 py-1.5 text-left text-xs font-medium tabular-nums transition-colors",
                      rate === playbackRate
                        ? "bg-[#3445CA] text-white"
                        : "text-white/85 hover:bg-white/10",
                    )}
                  >
                    {rate}×
                  </button>
                ))}
              </div>
            )}

            {pipSupported && (
              <button
                type="button"
                onClick={() => void togglePiP()}
                aria-label="Picture in picture"
                className="hidden size-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-white/15 sm:flex"
              >
                <PictureInPicture2 className="size-4" />
              </button>
            )}

            {fullscreenSupported && (
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                className="flex size-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-white/15"
              >
                {isFullscreen ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
