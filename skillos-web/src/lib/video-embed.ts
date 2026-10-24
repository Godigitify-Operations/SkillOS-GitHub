/** The 11-character id in a youtube.com/watch, youtu.be, /embed or /shorts URL, or null. */
export function youtubeId(url: string): string | null {
  const match = url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/);
  return match ? match[1] : null;
}

/** The numeric id in a vimeo.com/123456789 or player.vimeo.com/video/123456789 URL, or null. */
export function vimeoId(url: string): string | null {
  const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return match ? match[1] : null;
}

/**
 * A pasted YouTube or Vimeo link → the iframe URL to embed it with, or null for anything else. Only these two
 * hosts are ever embedded: the API's sanitizer allows exactly the URLs this returns and strips every other iframe.
 */
export function toEmbedUrl(url: string): string | null {
  const youtube = youtubeId(url);
  if (youtube) return `https://www.youtube.com/embed/${youtube}`;
  const vimeo = vimeoId(url);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo}`;
  return null;
}
