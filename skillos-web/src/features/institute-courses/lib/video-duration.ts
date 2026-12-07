import { youtubeId } from "@/lib/video-embed";

interface YTPlayer {
  getDuration: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      events?: {
        onReady?: (event: { target: YTPlayer }) => void;
        onError?: () => void;
      };
    },
  ) => YTPlayer;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace | null> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const timeout = window.setTimeout(() => resolve(null), 6000);

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      prevCallback?.();
      resolve(window.YT ?? null);
    };

    const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existingScript) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeout);
        resolve(null);
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

function getYouTubeDurationSeconds(videoId: string): Promise<number | null> {
  return loadYouTubeIframeApi().then((YT) => {
    if (!YT?.Player || typeof document === "undefined") return null;

    return new Promise((resolve) => {
      const container = document.createElement("div");
      container.style.position = "fixed";
      container.style.left = "-9999px";
      container.style.top = "-9999px";
      container.style.width = "1px";
      container.style.height = "1px";
      container.style.opacity = "0";
      container.style.pointerEvents = "none";

      const target = document.createElement("div");
      container.appendChild(target);
      document.body.appendChild(container);

      let player: YTPlayer | null = null;
      let settled = false;

      const finish = (seconds: number | null) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        try {
          player?.destroy();
        } catch {
          // ignore cleanup errors
        }
        container.remove();
        resolve(seconds);
      };

      const timer = window.setTimeout(() => finish(null), 6000);

      try {
        player = new YT.Player(target, {
          videoId,
          events: {
            onReady: (event) => {
              const duration = event.target.getDuration();
              finish(Number.isFinite(duration) && duration > 0 ? duration : null);
            },
            onError: () => finish(null),
          },
        });
      } catch {
        finish(null);
      }
    });
  });
}

function readHtmlVideoDuration(src: string, revokeAfter = false): Promise<number | null> {
  return new Promise((resolve) => {
    if (typeof document === "undefined") {
      if (revokeAfter) URL.revokeObjectURL(src);
      resolve(null);
      return;
    }

    const video = document.createElement("video");
    video.preload = "metadata";

    const cleanup = () => {
      if (revokeAfter) URL.revokeObjectURL(src);
      video.removeAttribute("src");
      video.load();
    };

    const timer = window.setTimeout(() => {
      cleanup();
      resolve(null);
    }, 5000);

    video.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const seconds = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : null;
      cleanup();
      resolve(seconds);
    };

    video.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(null);
    };

    video.src = src;
  });
}

/**
 * Reads a local video File's duration in seconds using an in-memory HTMLVideoElement.
 * Returns null if the browser cannot decode metadata for the file.
 */
export function getVideoDurationSeconds(file: File): Promise<number | null> {
  const url = URL.createObjectURL(file);
  return readHtmlVideoDuration(url, true);
}

/**
 * Reads a video URL's duration in seconds (supports YouTube links via IFrame API
 * and direct video links via HTMLVideoElement).
 */
export async function getVideoUrlDurationSeconds(url: string): Promise<number | null> {
  const trimmed = url.trim();
  if (!trimmed) return null;

  const ytId = youtubeId(trimmed);
  if (ytId) {
    return getYouTubeDurationSeconds(ytId);
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return readHtmlVideoDuration(trimmed, false);
  }

  return null;
}

export function formatVideoDurationLabel(seconds: number): string {
  const totalSeconds = Math.max(1, Math.round(seconds));
  if (totalSeconds < 60) {
    return `${totalSeconds} sec`;
  }
  const totalMinutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  if (totalMinutes < 60) {
    return remainingSeconds > 0
      ? `${totalMinutes} min ${remainingSeconds} sec`
      : `${totalMinutes} min`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}
