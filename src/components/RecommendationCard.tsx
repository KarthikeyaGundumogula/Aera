import React, { useState, useRef, useEffect, memo } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Zap,
  BookOpen,
  Bookmark,
  Info,
  ChevronDown,
  ChevronRight,
  Heart,
  ArrowUpRight,
} from "lucide-react";
import type { Recommendation } from "@/types/recommendations";
import { ArtistProfile } from "../features/shared/profile/ArtistProfile";
import { PosterImage } from "./PosterImage";
import { SaveAction } from "./actions/SaveAction";
import { QuoteModal } from "./QuoteModal";
import { FHLoader } from "./FHLoader";
import { BoostAction } from "./actions/BoostAction";
import { LedgerAction } from "./actions/LedgerAction";
import { FrameAction } from "./actions/FrameAction";
import { SurgeBars } from "./SurgeBars";
import { formatRelativeTime } from "@/utils/time";
import { useWorkNavigation } from "@/hooks/useWorkNavigation";
import type { TheatreItem } from "../types/theatre";
import { apiFetch } from "@/lib/api";
import { CinematicToast } from "../features/shared/modals/CinematicToast";

interface Props {
  rec: Recommendation;
  variant?: "default" | "modal" | "wall-embed";
  compact?: boolean;
  isSaved?: boolean;
  onToggleSave?: () => void;
  onNavigate?: () => void;
}

export const RecommendationCard = memo(function RecommendationCard({
  rec,
  variant = "default",
  compact = false,
  isSaved: propIsSaved,
  onToggleSave,
  onNavigate,
}: Props) {
  const navigate = useNavigate();
  const handleNavigate = (path: string) => {
    if (onNavigate) {
      onNavigate();
    }
    navigate(path);
  };
  const ledgerEntryId = rec.ledgerEntryId;

  const isArtistFavorited = Boolean(
    rec.artist?.isFavorited ??
    (rec.artist as any)?.is_favorited ??
    rec.artistLiked ??
    (rec as any).artist_liked ??
    false
  );

  const hasBreakdown = React.useMemo(() => {
    return Boolean(ledgerEntryId);
  }, [ledgerEntryId]);

  const [notesExpanded, setNotesExpanded] = useState(false);
  const [boosted, setBoosted] = useState(Boolean(rec.isBoosted));
  const [inLedger, setInLedger] = useState(Boolean(rec.inLedger));
  const [internalSaved, setInternalSaved] = useState(Boolean(propIsSaved ?? rec.isSaved));
  const saved = propIsSaved !== undefined ? propIsSaved : internalSaved;
  const [pinned, setPinned] = useState(Boolean(rec.isFramed));
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  useEffect(() => {
    setBoosted(Boolean(rec.isBoosted));
    setInLedger(Boolean(rec.inLedger));
    setPinned(Boolean(rec.isFramed));
    if (propIsSaved === undefined) {
      setInternalSaved(Boolean(rec.isSaved));
    }
  }, [rec.id, rec.isBoosted, rec.inLedger, rec.isFramed, rec.isSaved, propIsSaved]);

  const handleToggleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleSave) {
      onToggleSave();
      return;
    }
    const nextSaved = !saved;
    setInternalSaved(nextSaved);
    try {
      const endpoint = nextSaved ? "/artists/save_recommendation" : "/artists/unsave_recommendation";
      const method = nextSaved ? "POST" : "DELETE";
      const res = await apiFetch(endpoint, {
        method,
        body: JSON.stringify(rec.id),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        setInternalSaved(!nextSaved);
        showToast(
          errJson?.message ||
            (res.status === 401
              ? "Sign in required to save recommendations"
              : "Failed to update saved state")
        );
      }
    } catch (err) {
      console.warn("[RecommendationCard] Failed to toggle save recommendation:", err);
      setInternalSaved(!nextSaved);
      showToast("Network error while saving recommendation");
    }
  };

  const handleToggleBoost = async () => {
    const nextBoosted = !boosted;
    setBoosted(nextBoosted);
    try {
      const endpoint = nextBoosted
        ? "/artists/boost_recommendation"
        : "/artists/remove_recommendation_boost";
      const method = nextBoosted ? "POST" : "DELETE";
      const res = await apiFetch(endpoint, {
        method,
        body: JSON.stringify(rec.id),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        setBoosted(!nextBoosted);
        showToast(
          errJson?.message ||
            (res.status === 401
              ? "Sign in required to boost recommendations"
              : "Failed to update boost")
        );
      }
    } catch (err) {
      console.warn("[RecommendationCard] Failed to toggle boost recommendation:", err);
      setBoosted(!nextBoosted);
      showToast("Network error while boosting recommendation");
    }
  };

  const [isArtistModalOpen, setIsArtistModalOpen] = useState(false);
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [isScrolledToBottom, setIsScrolledToBottom] = useState(false);

  const textRef = useRef<HTMLParagraphElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canExpand, setCanExpand] = useState(false);
  const [extraSpaceNeeded, setExtraSpaceNeeded] = useState(0);

  useEffect(() => {
    const checkOverflow = () => {
      if (textRef.current && !notesExpanded) {
        const scrollHeight = textRef.current.scrollHeight;
        const clientHeight = textRef.current.clientHeight;
        setCanExpand(scrollHeight > clientHeight);
        setExtraSpaceNeeded(scrollHeight - clientHeight);
      }
    };
    checkOverflow();
    window.addEventListener("resize", checkOverflow);
    return () => window.removeEventListener("resize", checkOverflow);
  }, [rec.notes, notesExpanded]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const checkScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      // If content is fully visible (no scroll needed) OR scrolled to bottom
      setIsScrolledToBottom(scrollHeight - scrollTop <= clientHeight + 5);
    };

    // Check immediately
    checkScroll();

    // Check during and after layout animations
    const observer = new ResizeObserver(checkScroll);
    observer.observe(container);

    return () => observer.disconnect();
  }, [notesExpanded]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    setIsScrolledToBottom(scrollHeight - scrollTop <= clientHeight + 5);
  };

  const { openWork } = useWorkNavigation();

  const original = rec.original || {
    id: (rec as any).originalId || "",
    title: (rec as any).title || (rec as any).originalTitle || "",
    coverImage: (rec as any).coverImage || "",
    director: (rec as any).director,
    stars: (rec as any).cast || (rec as any).stars,
    dop: (rec as any).dop,
  };

  const artist = {
    id: rec.artist?.id || (rec as any).author?.id || (rec as any).artistId || "",
    name: rec.artist?.name || rec.artist?.stageName || (rec as any).author?.name || (rec as any).artistName || "Artist",
    stageName: rec.artist?.stageName || rec.artist?.name || (rec as any).author?.name || (rec as any).artistName || "",
    handle: rec.artist?.handle || (rec as any).author?.handle || "",
    profilePicture: rec.artist?.profilePicture || (rec as any).author?.avatar || (rec as any).artistImage || "",
    spirit: rec.artist?.spirit ?? (rec as any).author?.spirit ?? 0,
    works: rec.artist?.works ?? (rec as any).author?.worksCount ?? 0,
    highestScore: rec.artist?.highestScore || (rec as any).author?.highestScore,
  };

  const theatreItem: TheatreItem = {
    id: `rec-${rec.id}`,
    category: "Recommendation",
    recId: rec.id,
    image: original.coverImage,
    title: original.title,
    artist: artist.name || artist.stageName,
    artistId: artist.id,
    artistAvatar: artist.profilePicture,
    originalIds: [original.id],
  };

  const handleCardClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (variant === "modal") return;
    openWork(theatreItem);
  };

  const score = Number(rec.score || rec.surgeScore || 0);
  const peakSnapshot = Number((rec as any).peakSnapshot ?? (rec as any).peak_snapshot ?? 1000);
  const currentPeak = Number(artist.highestScore || rec.artist?.highestScore || (rec as any).author?.highestScore || 1000);
  const isHighestRated = rec.isPeakRecorded || (peakSnapshot > 0 && score >= peakSnapshot) || (currentPeak > 0 && score >= currentPeak);
  const pct = peakSnapshot > 0 ? Math.round((score / peakSnapshot) * 100) : 0;
  const ratio = peakSnapshot > 0 ? Math.min(score / peakSnapshot, 1) : 0;

  // Hiding the score row frees up ~43px of space (row height + gap + padding adjustments).
  // Hiding the artist row frees up an additional ~28px of space.
  const hideScoreRow = notesExpanded && extraSpaceNeeded > 5;
  const hideArtistRow = notesExpanded && extraSpaceNeeded > 43;

  return (
    <div
      className={`flex flex-col gap-1.5 shrink-0 ${variant === "modal" ? "w-full" : ""}`}
    >
      {/* ── Metadata Tags Row (Above Card) ── */}
      {variant === "default" && (
        <div className="flex items-center justify-between px-2">
          {/* Left: Format Tag */}
          <div className="flex items-center gap-2">
            <span className="text-[8px] font-black uppercase tracking-[0.2em] text-white/70 border border-white/30 px-3 py-1 rounded-xl bg-white/[0.03] backdrop-blur-md shadow-[0_0_15px_rgba(255,255,255,0.03)]">
              {rec.original.format === "FEATURE"
                ? "Feature Film"
                : rec.original.format}
            </span>
          </div>

          {/* Right: Genre Tags */}
          <div className="flex items-center gap-1.5">
            {rec.original.genres?.slice(0, 2).map((g) => (
              <span
                key={g}
                className="text-[8px] font-black uppercase tracking-[0.2em] text-white/60 border border-white/20 px-2.5 py-1 rounded-xl bg-black/10 backdrop-blur-md"
              >
                {g}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ── The Card ── */}
      <div
        className={
          variant === "default"
            ? "relative h-[285px] w-[360px] sm:w-[440px] rounded-2xl bg-[#080604] border border-white/15 overflow-hidden bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.04),transparent_70%)]"
            : "relative w-full overflow-hidden"
        }
        style={
          variant === "default"
            ? {
                boxShadow:
                  "0 12px 40px rgba(0,0,0,0.5), inset 0 0 0 1px rgba(255,255,255,0.06)",
              }
            : undefined
        }
      >
        {/* ── Horizontal Layout: Poster (Left) + Content (Right) ── */}
        <div className="flex h-full">
          {/* LEFT: Portrait Poster Column — presented as a cinematic standalone poster */}
          <div className="w-[130px] sm:w-[150px] shrink-0 flex flex-col bg-transparent relative z-10 h-full">
            {/* Poster — fixed height so tall images don't inflate card */}
            <div className="px-2.5 pt-2.5 pb-2 shrink-0">
              <div
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    handleNavigate(`/originals/${rec.original.id}`);
                  }
                }}
                className="relative w-full h-[170px] overflow-hidden rounded-none border-2 border-white/30 cursor-pointer group/poster shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNavigate(`/originals/${original.id}`);
                }}
              >
                <PosterImage
                  src={original.coverImage}
                  alt={original.title}
                  className="w-full h-full object-cover object-top transition-[transform,filter] duration-700 group-hover/poster:scale-105 group-hover/poster:brightness-[0.6]"
                />

                {isHighestRated && (
                  <div className="absolute top-2 left-2 z-20 -rotate-[8deg] pointer-events-none opacity-95 drop-shadow-[0_4px_4px_rgba(0,0,0,0.6)]">
                    <div className="inline-block text-[7px] font-mono font-black uppercase tracking-[0.2em] text-[#EF4444] bg-[#050302]/40 border-[1.5px] border-[#EF4444]/90 px-1.5 py-0.5 rounded-[2px] backdrop-blur-md whitespace-nowrap">
                      PEAK EXP.
                    </div>
                  </div>
                )}

                {/* Gradient blend toward right */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#050302]/50" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050302]/70 via-transparent to-transparent" />
              </div>
            </div>

            {/* Maker Credits + Stars */}
            <div className="px-2.5 pb-2.5 flex flex-col gap-1.5">
              {original.director && (
                <div
                  className="group/credit cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNavigate(`/profile/${original.director}`);
                  }}
                >
                  <p className="text-[6px] font-black uppercase tracking-[0.2em] text-white/25 mb-0.5">
                    Dir.
                  </p>
                  <div className="flex items-center gap-0.5">
                    <p className="text-[9px] font-black text-white/80 leading-tight truncate group-hover/credit:text-white transition-colors">
                      {original.director}
                    </p>
                    <ArrowUpRight className="w-2.5 h-2.5 text-white/20 group-hover/credit:text-white/60 transition-colors shrink-0" />
                  </div>
                </div>
              )}
              {original.dop && (
                <div
                  className="group/credit cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNavigate(`/profile/${original.dop}`);
                  }}
                >
                  <p className="text-[6px] font-black uppercase tracking-[0.2em] text-white/25 mb-0.5">
                    DOP
                  </p>
                  <div className="flex items-center gap-0.5">
                    <p className="text-[9px] font-black text-white/80 leading-tight truncate group-hover/credit:text-white transition-colors">
                      {original.dop}
                    </p>
                    <ArrowUpRight className="w-2.5 h-2.5 text-white/20 group-hover/credit:text-white/60 transition-colors shrink-0" />
                  </div>
                </div>
              )}
              {original.stars && original.stars.length > 0 && (
                <div>
                  <p className="text-[6px] font-black uppercase tracking-[0.2em] text-white/25 mb-1">
                    Stars
                  </p>
                  <div className="flex flex-col gap-1">
                    {original.stars.slice(0, 3).map((star) => (
                      <div
                        key={star}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            e.stopPropagation();
                            handleNavigate(`/profile/${star}`);
                          }
                        }}
                        className="group/star flex items-center gap-0.5 cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNavigate(`/profile/${star}`);
                        }}
                      >
                        <p className="text-[9px] font-black text-white/80 leading-tight truncate group-hover/star:text-white transition-colors">
                          {star}
                        </p>
                        <ArrowUpRight className="w-2.5 h-2.5 text-white/20 group-hover/star:text-white/60 transition-colors shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Vertical Separator */}
          <div className="w-[1px] bg-white/[0.05] shrink-0" />

          {/* RIGHT: Content Column */}
          <div 
            className={`flex-1 min-w-0 flex flex-col relative z-10 overflow-hidden ${variant !== "modal" ? "cursor-pointer" : ""}`}
            onClick={variant !== "modal" ? handleCardClick : undefined}
          >
            {/* TOP: Film Title */}
            <div className="px-3 pt-3 pb-2 border-b border-white/[0.04] flex items-start justify-between gap-2">
              <h3
                onClick={(e) => {
                  if (original.id) {
                    e.stopPropagation();
                    handleNavigate(`/originals/${original.id}`);
                  }
                }}
                className={`text-[17px] sm:text-[19px] font-black uppercase text-white tracking-tight leading-[1.05] line-clamp-2 ${original.id ? "hover:text-amber-400 transition-colors cursor-pointer" : ""}`}
                style={{ textShadow: "0 2px 20px rgba(0,0,0,0.8)" }}
              >
                {original.title}
              </h3>
              <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                {hasBreakdown && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (ledgerEntryId) {
                        handleNavigate(`/ledger/${ledgerEntryId}`);
                      }
                    }}
                    className="flex items-center gap-1 text-[8.5px] font-black uppercase tracking-wider text-white/40 hover:text-amber-400 hover:bg-white/[0.06] px-2 py-1 rounded border border-white/10 transition-colors cursor-pointer touch-target-44"
                    title="View Breakdown"
                  >
                    <BookOpen className="w-2.5 h-2.5 text-amber-500/70" />
                    <span>Breakdown</span>
                    <ChevronRight className="w-2.5 h-2.5 opacity-60" />
                  </button>
                )}
                {rec.postedAt && (
                  <span className="text-[9px] font-medium tracking-wide text-white/20">
                    {formatRelativeTime(rec.postedAt)}
                  </span>
                )}
              </div>
            </div>

            {/* NOTES */}
            <motion.div
              ref={scrollContainerRef}
              onScroll={handleScroll}
              layout
              className="flex-1 min-h-0 px-3 py-2 w-full relative z-20 overflow-y-auto no-scrollbar"
            >
              <motion.p
                ref={textRef}
                layout
                className={`leading-relaxed font-medium transition-colors duration-300 text-white/85 ${
                  notesExpanded
                    ? "text-[13px] sm:text-[14px]"
                    : "text-[12px] sm:text-[13px]"
                }`}
                style={{
                  display: "-webkit-box",
                  WebkitBoxOrient: "vertical",
                  WebkitLineClamp: notesExpanded ? "unset" : 5,
                  overflow: "hidden",
                }}
              >
                {rec.notes}
              </motion.p>
              {(canExpand || notesExpanded) && (
                <motion.div
                  layout
                  className="mt-2 text-[8px] font-black uppercase tracking-widest text-amber-500/80 hover:text-amber-500 transition-colors w-fit cursor-pointer flex items-center gap-0.5"
                  onClick={(e) => {
                    e.stopPropagation();
                    setNotesExpanded(!notesExpanded);
                  }}
                >
                  <motion.span
                    animate={{ rotate: notesExpanded ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <ChevronDown className="w-3 h-3" />
                  </motion.span>
                  {notesExpanded ? "LESS" : "MORE"}
                </motion.div>
              )}

              {/* Scroll down hint overlay */}
              {notesExpanded && !isScrolledToBottom && (
                <div className="sticky bottom-0 left-0 right-0 h-0 pointer-events-none z-10 overflow-visible">
                  <div className="absolute bottom-[-8px] -left-3 -right-3 h-10 bg-gradient-to-t from-[#080604] via-[#080604]/90 to-transparent flex items-end justify-center pb-1.5">
                    <ChevronDown className="w-3 h-3 text-amber-500/50 animate-bounce" />
                  </div>
                </div>
              )}
            </motion.div>

            {/* FOOTER: Artist + Separator + Score */}
            <div
              className={`px-3 flex flex-col shrink-0 border-t border-white/[0.04] w-full relative z-10 ${hideScoreRow ? "pt-2 pb-0.5 gap-0" : "py-2 gap-2"}`}
            >
              {/* Artist row */}
              <motion.div
                style={{ overflow: "hidden" }}
                animate={{
                  height: hideArtistRow ? 0 : "auto",
                  opacity: hideArtistRow ? 0 : 1,
                  filter: hideArtistRow ? "blur(4px)" : "blur(0px)",
                }}
                transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
                className="flex items-center gap-2.5"
              >
                {/* Artist Avatar */}
                <button
                  className="shrink-0 hover:opacity-80 transition-opacity focus:outline-none touch-target-44 p-1 -m-1 cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsArtistModalOpen(true);
                  }}
                  aria-label="View artist profile"
                >
                  <img
                    src={artist.profilePicture}
                    alt={artist.name || artist.stageName}
                    className="w-7 h-7 rounded-lg border border-white/[0.1] object-cover object-top"
                  />
                </button>

                {/* Name + Stage Name + Stats */}
                <div 
                  className="flex-1 min-w-0 cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsArtistModalOpen(true);
                  }}
                >
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-black uppercase tracking-widest text-white/85 leading-none truncate">
                      {artist.name || artist.stageName}
                    </span>
                    {/* Artist favorite status indicator */}
                    <Heart
                      className="w-2.5 h-2.5 shrink-0"
                      style={{
                        fill: isArtistFavorited ? "#ef4444" : "transparent",
                        color: isArtistFavorited ? "#ef4444" : "rgba(255,255,255,0.35)",
                        strokeWidth: isArtistFavorited ? 0 : 2,
                        filter: isArtistFavorited ? "drop-shadow(0 0 4px rgba(239,68,68,0.4))" : "none",
                      }}
                    />
                    {artist.handle ? (
                      <span className="text-[8px] font-mono text-white/30 leading-none truncate">
                        @{artist.handle.replace(/^@/, "")}
                      </span>
                    ) : artist.stageName && artist.stageName !== artist.name ? (
                      <span className="text-[8px] font-mono text-white/30 leading-none truncate">
                        {artist.stageName}
                      </span>
                    ) : null}
                  </div>
                  {/* Artist stats */}
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[7px] font-black text-white/25 uppercase tracking-[0.15em]">
                      {Number(artist.spirit || 0).toLocaleString()} spirit
                    </span>
                    {(artist.works != null || rec.artist?.works != null) && (
                      <>
                        <span className="text-[7px] text-white/15">·</span>
                        <span className="text-[7px] font-black text-white/25 uppercase tracking-[0.15em]">
                          {artist.works ?? rec.artist?.works} works
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Partition between artist info and score+user-favorite */}
              <motion.div
                style={{ overflow: "hidden" }}
                animate={{
                  height: hideScoreRow ? 0 : 1,
                  opacity: hideScoreRow ? 0 : 1,
                }}
                className="w-full bg-white/[0.05]"
              />

              {/* Score + Favorite Row — matched to 28px artist row height */}
              <motion.div
                style={{ overflow: "hidden" }}
                animate={{
                  height: hideScoreRow ? 0 : "auto",
                  opacity: hideScoreRow ? 0 : 1,
                  filter: hideScoreRow ? "blur(4px)" : "blur(0px)",
                }}
                transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
                className="flex items-center gap-2.5"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Bars block */}
                <div
                  className="relative flex items-center gap-2 flex-1 cursor-help min-w-0 h-full"
                  onMouseEnter={() => setShowTooltip(true)}
                  onMouseLeave={() => setShowTooltip(false)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowTooltip(!showTooltip);
                  }}
                >
                  {/* Bars */}
                  <SurgeBars
                    score={score}
                    highestScore={peakSnapshot}
                    size="md"
                    colorVariant="amber"
                  />

                  {/* Score numbers */}
                  <div className="flex items-baseline gap-0.5 whitespace-nowrap">
                    <span className="text-[14px] font-black text-white leading-none tracking-tighter">
                      {pct}%
                    </span>
                    <span className="text-[7px] font-black tracking-widest uppercase ml-1">
                      <span className="text-white/30">
                        {score.toLocaleString()} / {peakSnapshot.toLocaleString()}
                      </span>
                      {currentPeak ? (
                        <span className="text-amber-400/80 font-mono text-[7px] ml-1 lowercase">
                          [{currentPeak.toLocaleString()}]
                        </span>
                      ) : null}
                    </span>
                  </div>

                  {/* Info icon */}
                  <Info
                    className={`w-3 h-3 shrink-0 transition-colors ${showTooltip ? "text-amber-500" : "text-white/15"}`}
                  />

                  {/* Tooltip */}
                  <div
                    className={`absolute left-0 bottom-full mb-3 w-56 origin-bottom-left z-30 transition-all duration-150 ease-out pointer-events-none ${
                      showTooltip
                        ? "opacity-100 scale-100"
                        : "opacity-0 scale-[0.97]"
                    }`}
                  >
                    <div className="bg-[#0A0806]/95 backdrop-blur-xl border border-[#B45309]/30 rounded-xl p-3 shadow-[0_8px_32px_rgba(180,83,9,0.2)]">
                      <span className="text-white/40 font-black uppercase tracking-widest text-[7px] block mb-1">
                        Personal Score
                      </span>
                      <p className="text-[10px] text-white/75 leading-relaxed font-medium">
                        How strongly {artist.name || artist.stageName} recommends this —
                        measured against their snapshot peak ({peakSnapshot.toLocaleString()})
                        {currentPeak && currentPeak !== peakSnapshot ? ` [Current living peak: ${currentPeak.toLocaleString()}]` : ""}.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Vertical divider */}
                <div className="w-px self-stretch bg-white/[0.07] shrink-0 mx-0.5" />

                {/* Save Action (Moved from bottom) */}
                <button
                  className="shrink-0 p-1 rounded-lg hover:bg-white/[0.04] min-w-[36px] min-h-[36px] sm:w-7 sm:h-7 mr-2 flex items-center justify-center transition-colors text-white/30 hover:text-white touch-target-44 cursor-pointer"
                  onClick={handleToggleSave}
                  aria-label={saved ? "Saved" : "Save"}
                >
                  <Bookmark
                    className="w-[18px] h-[18px] sm:w-5 sm:h-5"
                    fill={saved ? "currentColor" : "none"}
                  />
                </button>
              </motion.div>
            </div>

            {/* ACTION ROW (At the very bottom, fixed in flow) */}
            <div className="shrink-0 px-3 pb-2 bg-transparent relative z-20">
              <div
                className={`flex items-center justify-between gap-2 sm:gap-3 pt-1 border-t transition-colors duration-300 ${!notesExpanded ? "border-white/[0.04]" : "border-transparent"}`}
                onPointerDown={(e) => e.stopPropagation()}
              >
                {/* Primary Actions */}
                <div className="flex items-center gap-2 sm:gap-3 flex-1">
                  <BoostAction isActive={boosted} onClick={handleToggleBoost} variant="viewer" className="!h-8 sm:!h-[30px] flex-1 justify-center rounded-lg touch-target-44" />
                  <LedgerAction isActive={inLedger} onClick={() => setInLedger(!inLedger)} variant="viewer" className="!h-8 sm:!h-[30px] flex-1 justify-center rounded-lg touch-target-44" />
                </div>

                {/* Secondary Action */}
                <div className="mr-1 translate-y-[1px] shrink-0">
                  <FrameAction 
                    isActive={pinned} 
                    isFramed={pinned}
                    onFrame={async () => {
                      const next = !pinned;
                      setPinned(next);
                      if (next) {
                        try {
                          const res = await apiFetch("/artists/new/wall_post", {
                            method: "POST",
                            body: JSON.stringify({ recommendation_id: rec.id }),
                          });
                          if (!res.ok) {
                            const errJson = await res.json().catch(() => null);
                            setPinned(false);
                            showToast(
                              errJson?.message ||
                                (res.status === 401
                                  ? "Sign in required to frame recommendations"
                                  : "Failed to frame recommendation")
                            );
                          }
                        } catch (e) {
                          console.warn("[RecommendationCard] frame wall_post error:", e);
                          setPinned(false);
                          showToast("Network error while framing recommendation");
                        }
                      }
                    }} 
                    onQuote={() => setIsQuoteModalOpen(true)}
                    variant="viewer" 
                    iconOnly
                    className="!w-8 !h-8 sm:!w-[30px] sm:!h-[30px] flex items-center justify-center !px-0 rounded-lg touch-target-44" 
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Artist Profile Modal */}
      {isArtistModalOpen && (
        <ArtistProfile
          artist={{
            id: rec.artist.id,
            name: rec.artist.name || rec.artist.stageName,
            image: rec.artist.profilePicture,
            spirit: Number(rec.artist.spirit) || 0,
            works: rec.artist.works ?? 0,
            socials: {
              instagram: "artist_ig",
              twitter: "artist_x",
              youtube: "artist_yt",
            },
          }}
          onClose={() => setIsArtistModalOpen(false)}
          zIndex="z-[250]"
        />
      )}

      <AnimatePresence>
        {isQuoteModalOpen && (
          <QuoteModal
            isOpen={isQuoteModalOpen}
            onClose={() => setIsQuoteModalOpen(false)}
            item={{ ...theatreItem, category: "RECOMMENDATION", recommendationId: rec.id } as any}
            renderTop={
              <div className="p-4 sm:p-5 pointer-events-none bg-[#111111]/40 overflow-hidden relative">
                <div className="absolute inset-0 bg-gradient-to-b from-black/0 via-black/40 to-[#0a0a0a] pointer-events-none z-10" />
                <RecommendationCard rec={rec} variant="modal" />
              </div>
            }
          />
        )}
      </AnimatePresence>

      {toastMsg && <CinematicToast message={toastMsg} />}
    </div>
  );
});
