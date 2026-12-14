import React, { useEffect, useRef, useState } from "react";
import { Film } from "lucide-react";

interface GifMediaLoopProps {
  mp4Url: string | null;
  previewUrl: string | null;
  gifUrl: string | null;
  alt: string;
  width?: number | null;
  height?: number | null;
  className?: string;
  forceSquare?: boolean;
  objectFit?: "cover" | "contain";
}

/**
 * Lazy-loaded MP4/WebP cinema GIF loop renderer.
 * Uses IntersectionObserver to defer mounting/playing `<video>` until near the
 * viewport and falls back to `<img>` (`previewUrl || gifUrl`) when `mp4Url` is
 * unavailable or fails to decode.
 */
export const GifMediaLoop: React.FC<GifMediaLoopProps> = ({
  mp4Url,
  previewUrl,
  gifUrl,
  alt,
  width,
  height,
  className = "",
  forceSquare = false,
  objectFit = "cover",
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [hasEntered, setHasEntered] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setVideoFailed(false);
    setImgFailed(false);
  }, [mp4Url, previewUrl, gifUrl]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      setHasEntered(true);
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setHasEntered(true);
            setIsInView(true);
          } else {
            setIsInView(false);
          }
        }
      },
      { rootMargin: "150px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isInView) {
      video.play().catch(() => {
        // Autoplay may be blocked in restricted contexts; muted+playsInline handles most browsers
      });
    } else {
      video.pause();
    }
  }, [isInView]);

  const fallbackImgSrc = previewUrl || gifUrl || "";
  const canUseVideo = Boolean(mp4Url) && !videoFailed;
  const canUseImg = !canUseVideo && Boolean(fallbackImgSrc) && !imgFailed;

  const aspectRatioStyle =
    !forceSquare && width && height && width > 0 && height > 0
      ? { aspectRatio: `${width} / ${height}` }
      : undefined;

  const fitClass = objectFit === "contain" ? "object-contain" : "object-cover";

  return (
    <div
      ref={containerRef}
      style={aspectRatioStyle}
      className={`relative overflow-hidden bg-[#111110] ${
        forceSquare ? "aspect-square" : aspectRatioStyle ? "" : "aspect-[16/10]"
      } ${className}`}
    >
      {hasEntered && canUseVideo && mp4Url ? (
        <video
          ref={videoRef}
          src={mp4Url}
          poster={previewUrl ?? undefined}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          aria-label={alt}
          onError={() => setVideoFailed(true)}
          className={`w-full h-full ${fitClass} block`}
        />
      ) : hasEntered && canUseImg ? (
        <img
          src={fallbackImgSrc}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className={`w-full h-full ${fitClass} block`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-white/25 bg-white/[0.02] p-3 text-center">
          <Film className="w-5 h-5 text-amber-500/45" />
          <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/35 truncate max-w-full">
            {hasEntered ? alt || "GIF unavailable" : "Loading GIF"}
          </span>
        </div>
      )}
    </div>
  );
};
