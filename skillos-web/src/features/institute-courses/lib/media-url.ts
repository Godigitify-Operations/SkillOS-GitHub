import { publicEnv } from "@/env.public";

/**
 * Validates and resolves a resource URL for links and downloads.
 * Allows root-relative paths (resolved against the API base URL) and http(s) URLs;
 * rejects unsafe schemes such as `javascript:` or `data:`.
 */
export function toSafeResourceUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    if (trimmed.startsWith("/")) {
      return `${publicEnv.apiBaseUrl}${trimmed}`;
    }
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? trimmed : null;
  } catch {
    return null;
  }
}

/**
 * Resolves a media or attachment URL for playback/preview/download,
 * preserving http(s), blob, and data URLs and prefixing relative API paths.
 */
export function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("blob:") ||
    url.startsWith("data:")
  ) {
    return url;
  }
  const base = publicEnv.apiBaseUrl;
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}

const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogg|ogv|m3u8|mkv|avi)$/i;

/**
 * Validates that a lecture video source is either a well-formed http(s) URL
 * (with a valid host) or an internal uploaded blob path (e.g. `courses/.../file.mp4`).
 */
export function isValidVideoSource(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
      const host = parsed.hostname;
      return Boolean(host && (host.includes(".") || host === "localhost"));
    } catch {
      return false;
    }
  }

  if (trimmed.includes("/") && !/\s/.test(trimmed)) {
    const pathOnly = trimmed.split(/[?#]/)[0] ?? "";
    return (
      VIDEO_EXT_RE.test(pathOnly) ||
      trimmed.startsWith("courses/") ||
      trimmed.startsWith("media/")
    );
  }

  return false;
}
