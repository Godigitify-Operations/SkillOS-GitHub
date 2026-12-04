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
