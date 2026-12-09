import React from "react";
import { useNavigate } from "react-router-dom";
import { PosterImage } from "./PosterImage";

interface OriginalPosterLinkProps {
  originalId?: string;
  src?: string | null;
  alt: string;
  info?: string;
  className?: string;
  wrapperClassName?: string;
  loading?: "lazy" | "eager";
  decoding?: "async" | "auto" | "sync";
  draggable?: boolean;
  /** Optional custom click handler to override default navigation to /originals/:id */
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** Optional callback run right before navigating (e.g. closing a parent modal/sheet) */
  onBeforeNavigate?: () => void;
}

/**
 * Reusable Original poster component that navigates to `/originals/:id` by default,
 * while allowing callers to override `onClick` or hook `onBeforeNavigate`.
 */
export function OriginalPosterLink({
  originalId,
  src,
  alt,
  info,
  className = "",
  wrapperClassName = "",
  loading = "lazy",
  decoding = "async",
  draggable,
  onClick,
  onBeforeNavigate,
}: OriginalPosterLinkProps) {
  const navigate = useNavigate();

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (onClick) {
      onClick(e);
      return;
    }
    if (originalId) {
      onBeforeNavigate?.();
      navigate(`/originals/${originalId}`);
    }
  };

  if (!originalId && !onClick) {
    return (
      <PosterImage
        src={src}
        alt={alt}
        info={info}
        className={className}
        loading={loading}
        decoding={decoding}
        draggable={draggable}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`View ${alt || "Original"}`}
      className={`group cursor-pointer focus:outline-none text-left ${wrapperClassName}`}
    >
      <PosterImage
        src={src}
        alt={alt}
        info={info}
        className={className}
        loading={loading}
        decoding={decoding}
        draggable={draggable}
      />
    </button>
  );
}
