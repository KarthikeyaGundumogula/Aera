import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { X, ChevronLeft, ChevronRight, BookOpen, ArrowUpRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ModalWrapper } from "../../shared/modals/ModalWrapper";
import { PosterImage } from "../../../components/PosterImage";
import { formatRelativeTime } from "@/utils/time";

export interface FoyerSwiperEntry {
  id: string;
  originalId: string;
  originalTitle: string;
  originalPoster?: string;
  postImpression: string;
  surgeScore: number;
  artistId: string;
  artistName: string;
  artistImage?: string;
  postedAt: string;
}

export interface FoyerArtistGroup {
  artistId: string;
  artistName: string;
  artistImage?: string;
  entries: FoyerSwiperEntry[];
}

interface FoyerSwiperProps {
  groups: FoyerArtistGroup[];
  initialGroupIndex: number;
  onClose: () => void;
}

function ArtistAvatar({
  src,
  alt,
  className,
}: {
  src?: string;
  alt: string;
  className: string;
}) {
  const [error, setError] = useState(!src);

  useEffect(() => {
    setError(!src);
  }, [src]);

  if (error) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-white/10 border border-white/15 ${className}`}
      >
        <span className="text-[10px] font-black uppercase tracking-tight text-white/80">
          {alt.slice(0, 2) || "FH"}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      draggable={false}
      onError={() => setError(true)}
    />
  );
}

/**
 * FoyerSwiper — Originals-only Breakdown showcase for a favorite profile.
 * Replaces the legacy story-style wall post swiper.
 */
export function FoyerSwiper({
  groups,
  initialGroupIndex,
  onClose,
}: FoyerSwiperProps) {
  const navigate = useNavigate();
  const [groupIndex, setGroupIndex] = useState(() =>
    Math.max(0, Math.min(initialGroupIndex, groups.length - 1)),
  );

  const activeGroup = groups[groupIndex] ?? groups[0];
  const entries = activeGroup?.entries ?? [];

  const hasPrevArtist = groupIndex > 0;
  const hasNextArtist = groupIndex < groups.length - 1;

  const goPrevArtist = useCallback(() => {
    setGroupIndex((idx) => Math.max(0, idx - 1));
  }, []);

  const goNextArtist = useCallback(() => {
    setGroupIndex((idx) => Math.min(groups.length - 1, idx + 1));
  }, [groups.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft" && hasPrevArtist) {
        goPrevArtist();
      } else if (e.key === "ArrowRight" && hasNextArtist) {
        goNextArtist();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, hasPrevArtist, hasNextArtist, goPrevArtist, goNextArtist]);

  if (!activeGroup || typeof document === "undefined") return null;

  return createPortal(
    <ModalWrapper
      isOpen={true}
      onClose={onClose}
      zIndex="z-[250]"
      className="fixed inset-0 z-[250] flex items-center justify-center p-3 sm:p-6 overflow-hidden bg-black/85 backdrop-blur-md"
    >
      <motion.div
        key={activeGroup.artistId}
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-[#0e0e11]/95 border border-white/10 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.08] bg-white/[0.02] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <ArtistAvatar
              src={activeGroup.artistImage}
              alt={activeGroup.artistName}
              className="w-10 h-10 rounded-xl object-cover object-top border border-white/15 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-sm font-black uppercase tracking-wider text-white truncate">
                {activeGroup.artistName}
              </h2>
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-400/90 mt-0.5">
                <BookOpen size={10} />
                <span>
                  {entries.length === 1
                    ? "1 Original Breakdown"
                    : `${entries.length} Original Breakdowns`}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {groups.length > 1 && (
              <div className="flex items-center gap-1 mr-1">
                <button
                  type="button"
                  onClick={goPrevArtist}
                  disabled={!hasPrevArtist}
                  aria-label="Previous favorite profile"
                  className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none border border-white/10 flex items-center justify-center text-white/80 transition-colors cursor-pointer"
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  onClick={goNextArtist}
                  disabled={!hasNextArtist}
                  aria-label="Next favorite profile"
                  className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none border border-white/10 flex items-center justify-center text-white/80 transition-colors cursor-pointer"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-white/75 hover:text-white transition-colors cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Originals Breakdowns List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {entries.map((entry) => (
            <article
              key={entry.id}
              className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 sm:p-5 space-y-4 hover:border-white/20 transition-colors"
            >
              <div className="flex gap-4 items-start">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(`/originals/${entry.originalId}`);
                  }}
                  className="shrink-0 group cursor-pointer focus:outline-none"
                >
                  <PosterImage
                    src={entry.originalPoster}
                    alt={entry.originalTitle}
                    className="w-20 sm:w-24 aspect-[2/3] object-cover object-top rounded-xl border border-white/10 shadow-lg group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </button>

                <div className="flex-1 min-w-0 space-y-2 pt-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-[9px] font-black uppercase tracking-widest text-amber-300">
                      Surge {entry.surgeScore}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-white/35">
                      {formatRelativeTime(entry.postedAt, true)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(`/originals/${entry.originalId}`);
                    }}
                    className="text-left group cursor-pointer focus:outline-none block w-full"
                  >
                    <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-white group-hover:text-amber-300 transition-colors leading-snug line-clamp-2">
                      {entry.originalTitle}
                    </h3>
                  </button>

                  <p className="font-serif italic text-sm sm:text-[15px] text-white/85 leading-relaxed pl-3 border-l-2 border-amber-500/60">
                    "{entry.postImpression}"
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(`/ledger/${entry.id}`);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>Read Breakdown</span>
                  <ArrowUpRight size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(`/originals/${entry.originalId}`);
                  }}
                  className="py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer"
                >
                  Original
                </button>
              </div>
            </article>
          ))}
        </div>
      </motion.div>
    </ModalWrapper>,
    document.body,
  );
}
