/**
 * Embed Utilities — Single source of truth for constructing embed URLs
 * and thumbnails from a platform + srcId pair.
 *
 * The backend sends only { platform, srcId }. All URL construction happens
 * here so no full URLs are stored in mock data or API responses.
 */

export type EmbedPlatform = "youtube" | "twitter";

// ─── URL Builders ────────────────────────────────────────────────────────────

/**
 * Build the embeddable iframe src for a given platform and srcId.
 * - YouTube: https://www.youtube.com/embed/{id}?enablejsapi=1
 * - Twitter: https://twitter.com/i/web/status/{id}  (canonical tweet URL for blockquote)
 */
export function buildEmbedUrl(platform: EmbedPlatform, srcId: string): string {
  /**
   * Build the embeddable iframe src for a given platform and srcId.
   *
   * @param platform - The media platform ("youtube" | "twitter").
   * @param srcId - The source ID (YouTube video ID or Twitter status ID).
   * @returns The embeddable iframe URL (e.g., `https://www.youtube.com/embed/VIDEO_ID?enablejsapi=1`).
   *
   * @why Centralizes URL construction so no full URLs are stored in mock data or API responses.
   *      The backend sends only { platform, srcId } and this function generates the correct
   *      iframe URL for each platform.
   *
   * @how Constructs platform-specific URLs: YouTube → `youtube.com/embed/{id}?enablejsapi=1`,
   *      Twitter → `twitter.com/i/web/status/{id}/video/1`.
   *
   * @connections Used by WorkPreview, EditWork, PosterWork, FeedRecommendationCard,
   *      and any component needing a normalized embed URL.
   */
  if (!srcId) return "";
  const cleanId = extractSrcId(platform, srcId) || srcId.trim();
  switch (platform) {
    case "youtube": {
      const params = new URLSearchParams({
        enablejsapi: "1",
        playsinline: "1",
      });
      if (typeof window !== "undefined" && window.location?.origin) {
        params.set("origin", window.location.origin);
      }
      return `https://www.youtube.com/embed/${cleanId}?${params.toString()}`;
    }
    case "twitter":
      return `https://twitter.com/x/status/${cleanId}/video/1`;
    default:
      return "";
  }
}

/**
 * Build the preview thumbnail URL for a given platform and srcId.
 * Note: YouTube maxresdefault.jpg depends on the upload quality; 
 * use getYoutubeFallbackThumbnail() if the primary URL 404s.
 */
export function buildThumbnail(platform: EmbedPlatform, srcId: string): string {
  /**
   * Build the preview thumbnail URL for a given platform and srcId.
   *
   * @param platform - The media platform ("youtube" | "twitter").
   * @param srcId - The source ID (YouTube video ID or Twitter status ID).
   * @returns YouTube maxresdefault.jpg URL, or empty string for Twitter (which has no
   *      reliable public thumbnail — callers should use getYoutubeFallbackThumbnail()).
   *
   * @why Provides a deterministic thumbnail for YouTube embeds so the UI can render
   *      a preview image before the video plays. Twitter lacks a stable public thumbnail,
   *      so callers should fall back to getYoutubeFallbackThumbnail().
   *
   * @how For YouTube, returns `img.youtube.com/vi/{srcId}/maxresdefault.jpg`.
   *      Twitter returns empty string.
   *
   * @connections Used by WorkPreview and presentation components that render a
   *      poster/thumbnail before playback.
   */
  switch (platform) {
    case "youtube":
      return `https://img.youtube.com/vi/${srcId}/maxresdefault.jpg`;
    case "twitter":
      // Twitter has no reliable public thumbnail — callers should use a fallback
      return "";
    default:
      return "";
  }
}

/**
 * Returns a high-quality fallback (640x480) for YouTube videos that
 * do not have a max-resolution thumbnail.
 */
export function getYoutubeFallbackThumbnail(srcId: string): string {
  /**
   * Returns a high-quality fallback (640x480) for YouTube videos that
   * do not have a max-resolution thumbnail.
   *
   * @param srcId - The YouTube video ID.
   * @returns A high-quality default thumbnail URL from YouTube's image host.
   *
   * @why Ensures a preview image is always available in the UI if the primary
   *      `maxresdefault.jpg` is not available (e.g., restricted videos).
   *
   * @how Returns `img.youtube.com/vi/{srcId}/hqdefault.jpg`.
   *
   * @connections Used by WorkPreview and related components when primary thumbnail fails.
   */
  return `https://img.youtube.com/vi/${srcId}/hqdefault.jpg`;
}

// ─── Extraction (Upload flow only — extracts srcId from a pasted URL) ────────

/**
 * Extract the srcId from a full URL pasted by the user during the upload flow.
 * Returns null if the URL does not match the expected pattern.
 *
 * YouTube patterns supported:
 *   https://www.youtube.com/watch?v=VIDEO_ID
 *   https://youtu.be/VIDEO_ID
 *   https://www.youtube.com/embed/VIDEO_ID
 *   https://www.youtube.com/shorts/VIDEO_ID
 *
 * Twitter patterns supported:
 *   https://twitter.com/[user]/status/TWEET_ID
 *   https://x.com/[user]/status/TWEET_ID
 */
export function extractSrcId(
  platform: EmbedPlatform | string,
  url: string
): string {
  /**
   * Extract the srcId from a full URL pasted by the user during the upload flow.
   *
   * @param platform - The media platform (defaults to "youtube" if unspecified).
   * @param url - The full URL pasted by the user (e.g., YouTube watch URL or Twitter status URL).
   * @returns The normalized 11-character YouTube ID or the Tweet Status ID, or empty string if invalid.
   *
   * @why This utility normalizes various URL formats (e.g., shortlinks, embed paths,
   *      query parameters) into a single, consistent ID format required by the backend.
   *
   * @how It uses regex to match standard YouTube and Twitter URL patterns.
   *
   * @connections Used by UploadStudioFlow (SourceStep) to pre-validate and extract the ID.
   */
  if (!url) return "";
  const trimmed = url.trim();
  const plat = (platform || "youtube").toString().toLowerCase();

  if (plat === "youtube" || plat === "edit") {
    const match = trimmed.match(
      /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:v\/|e\/|embed\/|watch\?v=|shorts\/|live\/|.*[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    );
    if (match?.[1]) return match[1];

    const matchV = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
    if (matchV?.[1]) return matchV[1];

    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

    const last = (trimmed.split("/").pop() || "").split("?")[0];
    if (last.length === 11) return last;
    return trimmed;
  }

  if (plat === "twitter") {
    const match = trimmed.match(/(?:twitter\.com|x\.com)\/(?:[^/]+\/status|i\/web\/status|i\/status)\/(\d+)/i);
    if (match?.[1]) return match[1];
    const generalStatusMatch = trimmed.match(/status(?:es)?\/(\d+)/i);
    if (generalStatusMatch?.[1]) return generalStatusMatch[1];
    if (/^\d+$/.test(trimmed)) return trimmed;
    const digitsMatch = trimmed.match(/\b(\d{10,25})\b/);
    if (digitsMatch?.[1]) return digitsMatch[1];
    const last = (trimmed.split("/").pop() || "").split("?")[0];
    return last || trimmed;
  }

  return trimmed;
}
