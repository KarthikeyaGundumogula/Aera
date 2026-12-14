export type TmdbImageSize = "w185" | "w342" | "w500" | "w780" | "original";

const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

/**
 * Resolves stored media keys into browser-ready image URLs.
 * Supports:
 *   - `tmdb:/path.jpg` (or `tmdb:path.jpg`) -> `https://image.tmdb.org/t/p/{size}/path.jpg`
 *   - Full `http(s)://...`, local `/assets/...`, `data:...`, or `boring-avatar:...` passed through unchanged.
 */
export function resolveMediaUrl(
  src?: string | null,
  size: TmdbImageSize = "w500"
): string {
  if (!src || typeof src !== "string") return "";
  const trimmed = src.trim();
  if (!trimmed) return "";

  if (trimmed.toLowerCase().startsWith("tmdb:")) {
    const rawPath = trimmed.slice(5).trim();
    if (!rawPath) return "";
    const normalizedPath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
    return `${TMDB_IMAGE_BASE}/${size}${normalizedPath}`;
  }

  return trimmed;
}
