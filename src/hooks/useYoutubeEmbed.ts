/**
 * @fileoverview useYoutubeEmbed — A high-performance loader detection hook for YouTube iframes.
 *              It ensures that the loading overlay is dismissed the moment the video
 *              thumbnail and player UI are painted, regardless of when the browser's
 *              native `onload` event fires.
 *
 * @module hooks/useYoutubeEmbed
 *
 * @why Native `iframe.onload` events can be delayed by seconds due to YouTube's
 *      background network requests (analytics, ad-engine). This hook provides
 *      a faster, more responsive UX by combining multiple signals to detect
 *      visual readiness.
 *
 * @how It uses a three-pronged detection strategy:
 *      1. Native `iframe.onload` event.
 *      2. Window `message` events from `youtube.com` (via `enablejsapi=1`).
 *      3. A 450ms safety timeout, as YouTube typically paints the initial UI
 *         within this window regardless of network completion.
 *
 * @connections Used by any component rendering a YouTube iframe (e.g. WorkPreview,
 *      EditViewer) to control the visibility of a loading overlay (FHLoader).
 */
import { useState, useEffect, useCallback } from "react";

/**
 * useYoutubeEmbed
 *
 * Fast, responsive loader detection for YouTube iframes.
 *
 * YouTube iframes paint the video thumbnail and player UI within 150–300ms,
 * but browser native `iframe.onload` can be stalled for seconds by YouTube's
 * background analytics, ad-engine, and telemetry network requests.
 *
 * This hook listens to:
 * 1. Native `iframe.onload` (if it fires early)
 * 2. Window `message` events from `youtube.com` (sent via `enablejsapi=1` on initialization)
 * 3. A 400ms safety timeout (by which YouTube has already painted the thumbnail and player)
 *
 * This guarantees the FHLoader overlay dismisses the instant the player/thumbnail
 * appears, without lingering over the rendered video.
 */
export function useYoutubeEmbed(srcId: string | undefined, isEnabled = true) {
  /**
   * Checks if the YouTube embed player has finished loading its visible content.
   *
   * @param srcId - The 11-character YouTube video ID.
   * @param isEnabled - Boolean flag to conditionally enable/disable tracking.
   * @returns An object containing `isYoutubeLoaded` (boolean) and `handleIframeLoad` (function)
   *          to be passed to the iframe element's `onLoad` event.
   *
   * @why Provides a synchronous indicator of visual readiness for UI control.
   *
   * @how Sets up event listeners for `window.message` (checking origin) and a 450ms
   *      timeout. `handleIframeLoad` is a callback to be used in the iframe's native `onload`.
   */
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (!isEnabled || !srcId) {
      setIsLoaded(true);
      return;
    }

    setIsLoaded(false);
    let isCancelled = false;

    const onMessage = (event: MessageEvent) => {
      if (
        typeof event.origin === "string" &&
        (event.origin.includes("youtube.com") || event.origin.includes("youtube-nocookie.com"))
      ) {
        if (!isCancelled) {
          setIsLoaded(true);
        }
      }
    };

    window.addEventListener("message", onMessage);

    // Fallback: YouTube paints thumbnail & initial UI within ~400ms
    const timer = setTimeout(() => {
      if (!isCancelled) {
        setIsLoaded(true);
      }
    }, 450);

    return () => {
      isCancelled = true;
      window.removeEventListener("message", onMessage);
      clearTimeout(timer);
    };
  }, [srcId, isEnabled]);

  const handleIframeLoad = useCallback(() => {
    setIsLoaded(true);
  }, []);

  return { isYoutubeLoaded: isLoaded, handleIframeLoad };
}
