import React, { useRef, useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { StarAction } from "../../../components/actions/StarAction";
import { FrameAction } from "../../../components/actions/FrameAction";
import { SaveAction } from "../../../components/actions/SaveAction";
import { GifAction } from "../../../components/actions/GifAction";
import { QuoteModal } from "../../../components/QuoteModal";
import { WorkDetail, OriginalArtist, TheatreItem } from "../../../types";
import { ViewerNav } from "../components/ViewerNav";
import { ArtistProfile } from "../../shared/profile";
import { ArtistContextPanel } from "../components/ArtistContextPanel";
import { EntityGifsDrawer } from "../../../components/gifs/EntityGifsDrawer";
import { Heart, BookPlus } from "lucide-react";
import { SingleStar as Star } from "../../../components/icons/SingleStar";
import { SpiritIcon } from "../../../components/icons/AppIcons";
import { CinematicToast } from "../../shared/modals/CinematicToast";
import { apiFetch, getSafeApiErrorMessage, isAuthGuardBlocked } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "react-router-dom";

import { formatStat } from "@/utils/number";
import { resolveMediaUrl } from "@/utils/media";

interface ViewerFrameProps {
  work: WorkDetail;
  /**
   * The unique media content for this work type.
   * Receives `{ isStarred, staring, doubleTapFlash, onDoubleTap }` so media
   * can trigger the star flash on double-tap without managing it themselves.
   */
  mediaSlot: (ctx: MediaSlotContext) => React.ReactNode;
  /** Pass false for Recommendation which has its own identity block inside RecommendationCard */
  showIdentityBlock?: boolean;
  /** Max-width constraint for the media container. Defaults to min(900px, 100vw-2rem) */
  mediaMaxWidth?: string;
}

export interface MediaSlotContext {
  isStarred: boolean;
  staring: boolean;
  doubleTapFlash: boolean;
  /** Call this from your media to trigger a double-tap star flash */
  triggerDoubleTap: () => void;
}

const DOUBLE_TAP_MS = 400;
const DOUBLE_TAP_MIN_MS = 30;

export function ViewerFrame({
  work,
  mediaSlot,
  showIdentityBlock = true,
  mediaMaxWidth,
}: ViewerFrameProps) {
  const location = useLocation();
  const locationState = location.state as { item?: TheatreItem; feedItems?: TheatreItem[] } | null;
  const feedItemsFromState = locationState?.feedItems;
  const initialHasUpNext = feedItemsFromState 
    ? feedItemsFromState.some((w) => String(w.id) !== String(work.id))
    : true;
  const [hasUpNext, setHasUpNext] = useState(initialHasUpNext);

  const { currentArtist } = useAuth();
  const [selectedArtist, setSelectedArtist] = useState<OriginalArtist | null>(null);
  const [isStarred, setIsStarred] = useState(Boolean(work.isStarred));
  const [starsDelta, setStarsDelta] = useState(0);
  const [staring, setStaring] = useState(false);
  const [isFramed, setIsFramed] = useState(Boolean(work.isFramed));
  const [saved, setSaved] = useState(Boolean(work.isSaved));
  const [savesDelta, setSavesDelta] = useState(0);
  const [doubleTapFlash, setDoubleTapFlash] = useState(false);
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [isGifsDrawerOpen, setIsGifsDrawerOpen] = useState(false);
  const [gifsDelta, setGifsDelta] = useState(0);
  const [syncedGifsBase, setSyncedGifsBase] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const lastTapRef = useRef(0);
  const recordedViewWorkIdRef = useRef<string | null>(null);
  const isStarredRef = useRef(isStarred);
  const starTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const flashTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!currentArtist || !work.id || recordedViewWorkIdRef.current === String(work.id)) {
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const scheduleView = () => {
      if (document.visibilityState !== "visible" || timer) return;
      timer = setTimeout(() => {
        if (document.visibilityState !== "visible") return;
        recordedViewWorkIdRef.current = String(work.id);
        apiFetch(`/works/${work.id}/view`, { method: "POST" }).catch(() => {
          // Non-critical telemetry; ignore transient view-recording errors
        });
      }, 5000);
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        scheduleView();
      } else if (timer) {
        clearTimeout(timer);
        timer = undefined;
      }
    };

    scheduleView();
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [currentArtist, work.id]);

  useEffect(() => {
    isStarredRef.current = isStarred;
  }, [isStarred]);

  const artistId = work.artist?.id || "";
  const artistName = work.artist?.stageName || "Unknown Artist";
  const rawAvatar = resolveMediaUrl(
    work.artist?.profilePicture ||
      (work.artist as any)?.profile_picture ||
      (work.artist as any)?.artistAvatar ||
      "",
    "w185",
  );

  const isValidAvatar =
    typeof rawAvatar === "string" &&
    rawAvatar.trim() !== "" &&
    rawAvatar !== "undefined" &&
    rawAvatar !== "null" &&
    (rawAvatar.startsWith("http://") ||
      rawAvatar.startsWith("https://") ||
      rawAvatar.startsWith("/") ||
      rawAvatar.startsWith("data:"));

  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [rawAvatar]);

  useEffect(() => {
    if (typeof work.isStarred === "boolean") {
      setIsStarred(work.isStarred);
      setStarsDelta(0);
    }
    if (typeof work.isSaved === "boolean") {
      setSaved(work.isSaved);
      setSavesDelta(0);
    }
    if (typeof work.isFramed === "boolean") {
      setIsFramed(work.isFramed);
    }
  }, [work.isStarred, work.isSaved, work.isFramed]);

  useEffect(() => {
    setGifsDelta(0);
    setSyncedGifsBase(null);
  }, [work.id, work.totalGifs]);

  useEffect(() => {
    setIsGifsDrawerOpen(false);
  }, [work.id]);

  const favoritesCount = work.artist?.favoritesCount ?? 0;
  const spiritCount = work.artist?.spirit ?? 0;
  const totalStars = Math.max(0, (work.stars ?? 0) + starsDelta);
  const totalSaves = Math.max(0, (work.saves ?? 0) + savesDelta);
  const totalGifs = Math.max(0, (syncedGifsBase ?? work.totalGifs ?? 0) + gifsDelta);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleArtistClick = () => {
    setSelectedArtist({
      id: artistId,
      name: artistName,
      userName: work.artist?.userName || "",
      spirit: spiritCount,
      works: 0,
      image: isValidAvatar ? rawAvatar : "",
    });
  };

  const fireStar = async () => {
    // If the work is already starred, double-tapping must do nothing.
    // Works can only be unstarred by clicking the star button on the action row.
    if (isStarred || isStarredRef.current) {
      return;
    }

    if (!currentArtist) {
      setToastMsg("Sign in required to star works");
      setTimeout(() => setToastMsg(null), 3000);
      return;
    }

    if (starTimeout.current) clearTimeout(starTimeout.current);
    if (flashTimeout.current) clearTimeout(flashTimeout.current);
    const baseStarred = work.isStarred ?? false;
    isStarredRef.current = true;
    setIsStarred(true);
    setStarsDelta(baseStarred ? 0 : 1);
    setStaring(true);
    setDoubleTapFlash(true);
    starTimeout.current = setTimeout(() => setStaring(false), 420);
    flashTimeout.current = setTimeout(() => setDoubleTapFlash(false), 1000);

    try {
      const res = await apiFetch("/artists/star_work", {
        method: "POST",
        body: JSON.stringify(work.id),
      });
      if (!res.ok) {
        isStarredRef.current = false;
        setIsStarred(false);
        setStarsDelta(baseStarred ? -1 : 0);
        if (!isAuthGuardBlocked(res)) {
          setToastMsg(getSafeApiErrorMessage(res, "Failed to star work."));
          setTimeout(() => setToastMsg(null), 2500);
        }
      }
    } catch {
      isStarredRef.current = false;
      setIsStarred(false);
      setStarsDelta(baseStarred ? -1 : 0);
      setToastMsg("Network error. Please try again.");
      setTimeout(() => setToastMsg(null), 2500);
    }
  };

  const handleStarBtn = async () => {
    if (!currentArtist) {
      setToastMsg("Sign in required to star works");
      setTimeout(() => setToastMsg(null), 3000);
      return;
    }

    if (starTimeout.current) clearTimeout(starTimeout.current);
    if (flashTimeout.current) clearTimeout(flashTimeout.current);
    const next = !isStarred;
    const baseStarred = work.isStarred ?? false;
    isStarredRef.current = next;
    setIsStarred(next);
    setStarsDelta(next ? (baseStarred ? 0 : 1) : (baseStarred ? -1 : 0));
    setStaring(true);
    if (next) {
      setDoubleTapFlash(true);
      flashTimeout.current = setTimeout(() => setDoubleTapFlash(false), 1000);
    }
    starTimeout.current = setTimeout(() => setStaring(false), 420);

    try {
      const endpoint = next ? "/artists/star_work" : "/artists/unstar_work";
      const method = next ? "POST" : "DELETE";
      const res = await apiFetch(endpoint, {
        method,
        body: JSON.stringify(work.id),
      });
      if (!res.ok) {
        if (!isAuthGuardBlocked(res)) {
          setToastMsg(getSafeApiErrorMessage(res, "Action failed. Please try again."));
          setTimeout(() => setToastMsg(null), 2500);
        }
        isStarredRef.current = !next;
        setIsStarred(!next);
        setStarsDelta(!next ? (baseStarred ? 0 : 1) : (baseStarred ? -1 : 0));
      }
    } catch {
      setToastMsg("Network error. Please try again.");
      setTimeout(() => setToastMsg(null), 2500);
      isStarredRef.current = !next;
      setIsStarred(!next);
      setStarsDelta(!next ? (baseStarred ? 0 : 1) : (baseStarred ? -1 : 0));
    }
  };

  const triggerDoubleTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < DOUBLE_TAP_MS && now - lastTapRef.current > DOUBLE_TAP_MIN_MS) {
      lastTapRef.current = 0;

      // Always trigger the 5-star burst animation at the bottom for visual feedback
      if (flashTimeout.current) clearTimeout(flashTimeout.current);
      setDoubleTapFlash(true);
      flashTimeout.current = setTimeout(() => setDoubleTapFlash(false), 1000);

      // If already starred, show the star animation but don't do anything else
      if (isStarred || isStarredRef.current) {
        return;
      }

      if (!currentArtist) {
        setToastMsg("Sign in required to star works");
        setTimeout(() => setToastMsg(null), 3000);
        return;
      }

      fireStar();
      return;
    }
    lastTapRef.current = now;
  };

  const handleFrame = async () => {
    if (!currentArtist) {
      setToastMsg("Sign in required to frame works on your wall");
      setTimeout(() => setToastMsg(null), 3000);
      return;
    }

    const next = !isFramed;
    setIsFramed(next);

    try {
      const res = await apiFetch("/artists/new/wall_post", {
        method: "POST",
        body: JSON.stringify({ work_id: work.id }),
      });
      if (res.ok) {
        setToastMsg(next ? "Framed on Wall" : "Removed from Wall");
        setTimeout(() => setToastMsg(null), 3000);
      } else {
        if (!isAuthGuardBlocked(res)) {
          setToastMsg(getSafeApiErrorMessage(res, "Failed to frame to Wall."));
          setTimeout(() => setToastMsg(null), 3000);
        }
        setIsFramed(!next);
      }
    } catch {
      setToastMsg("Network error while framing to Wall.");
      setTimeout(() => setToastMsg(null), 3000);
      setIsFramed(!next);
    }
  };

  const handleSaveToggle = async () => {
    if (!currentArtist) {
      setToastMsg("Sign in required to save works to your library");
      setTimeout(() => setToastMsg(null), 3000);
      return;
    }

    const next = !saved;
    const baseSaved = work.isSaved ?? false;
    setSaved(next);
    setSavesDelta(next ? (baseSaved ? 0 : 1) : (baseSaved ? -1 : 0));

    try {
      const endpoint = next ? "/artists/save_work" : "/artists/unsave_work";
      const method = next ? "POST" : "DELETE";
      const res = await apiFetch(endpoint, {
        method,
        body: JSON.stringify(work.id),
      });
      if (res.ok) {
        setToastMsg(next ? "Saved to Library" : "Removed from Library");
        setTimeout(() => setToastMsg(null), 2500);
      } else {
        if (!isAuthGuardBlocked(res)) {
          setToastMsg(getSafeApiErrorMessage(res, "Failed to update Library save."));
          setTimeout(() => setToastMsg(null), 2500);
        }
        setSaved(!next);
        setSavesDelta(!next ? (baseSaved ? 0 : 1) : (baseSaved ? -1 : 0));
      }
    } catch {
      setToastMsg("Network error while updating save.");
      setTimeout(() => setToastMsg(null), 2500);
      setSaved(!next);
      setSavesDelta(!next ? (baseSaved ? 0 : 1) : (baseSaved ? -1 : 0));
    }
  };

  // ── Media slot context ─────────────────────────────────────────────────────
  const mediaCtx: MediaSlotContext = {
    isStarred,
    staring,
    doubleTapFlash,
    triggerDoubleTap,
  };

  const maxW = mediaMaxWidth ?? "min(900px,calc(100vw-2rem))";

  return (
    <div className="min-h-screen bg-[#070706] text-white overflow-x-hidden">
      {/* ── Two-column grid: media left, artist context right ─────────────── */}
      <main className="relative z-10 flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_380px] min-h-screen">

        {/* Left column ─────────────────────────────────────────────────────── */}
        <div className="flex flex-col relative">
          <ViewerNav work={work} />

          <div className={`flex-1 flex flex-col items-center px-4 sm:px-6 pt-1 sm:pt-2 ${
            hasUpNext 
              ? "pb-6 md:pb-8 lg:pb-12" 
              : "pb-[calc(7.5rem+env(safe-area-inset-bottom,0px))] sm:pb-32 lg:pb-12"
          }`}>

            {/* Media container — max-width controlled per type */}
            <div style={{ width: "100%", maxWidth: maxW }} className="relative">
              {mediaSlot(mediaCtx)}

              {/* Centralized Double-Tap Flash (5 Staggered Stars) */}
              <AnimatePresence>
                {doubleTapFlash && (
                  <div className="absolute inset-x-0 bottom-12 flex items-center justify-center gap-3 sm:gap-4 pointer-events-none z-50">
                    <svg width="0" height="0" className="absolute">
                      <defs>
                        <linearGradient id="gold-metal-flash" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#FFF7D6" />
                          <stop offset="25%" stopColor="#FDE047" />
                          <stop offset="50%" stopColor="#D97706" />
                          <stop offset="75%" stopColor="#FBBF24" />
                          <stop offset="100%" stopColor="#FFF7D6" />
                        </linearGradient>
                      </defs>
                    </svg>
                    {[0, 1, 2, 3, 4].map((i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, scale: 0.5, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.8, filter: "blur(4px)", y: -10 }}
                        transition={{ 
                          duration: 0.4, 
                          ease: [0.23, 1, 0.32, 1],
                          delay: i * 0.05 
                        }}
                      >
                        <Star 
                          size={32} 
                          strokeWidth={1.5} 
                          stroke="url(#gold-metal-flash)"
                          fill="url(#gold-metal-flash)"
                          className="drop-shadow-[0_0_24px_rgba(255,215,0,0.5)] opacity-95" 
                        />
                      </motion.div>
                    ))}
                  </div>
                )}
              </AnimatePresence>
            </div>

            {/* ── YouTube-style identity block ─────────────────────────────── */}
            {showIdentityBlock && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.18 }}
                style={{ width: "100%", maxWidth: maxW }}
                className="mt-5 flex flex-col gap-4"
              >
                {/* Title */}
                <h1
                  className="text-xl sm:text-2xl font-bold leading-snug tracking-tight text-white/90"
                  onPointerDown={triggerDoubleTap}
                  style={{ touchAction: "manipulation", userSelect: "none" }}
                >
                  {work.title || "Untitled"}
                </h1>

                {/* Artist row + actions row */}
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4 mt-2">

                  {/* Left: Avatar + Name + Favourite */}
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={handleArtistClick}
                      className="shrink-0 active:scale-95 transition-transform"
                      aria-label={`View ${artistName} profile`}
                      style={{ touchAction: "manipulation" }}
                    >
                      {isValidAvatar && !avatarError ? (
                        <img
                          src={rawAvatar}
                          alt={artistName}
                          onError={() => setAvatarError(true)}
                          className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl object-cover opacity-80 hover:opacity-100 transition-opacity border border-white/10"
                          loading="eager"
                          decoding="async"
                        />
                      ) : (
                        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-white/6 border border-white/8 flex items-center justify-center">
                          <span className="text-sm font-black text-white/35">
                            {(artistName || "?").charAt(0).toUpperCase()}
                          </span>
                        </div>
                      )}
                    </button>

                    <div className="flex flex-col items-start justify-center gap-1">
                      <button
                        onClick={handleArtistClick}
                        className="text-[14px] sm:text-[15px] font-bold text-white/80 hover:text-white transition-colors truncate max-w-[140px] sm:max-w-[200px]"
                      >
                        {artistName}
                      </button>

                      <div className="flex items-center gap-2 text-[10px] font-bold text-white/50">
                        <span className="flex items-center gap-1">
                          <Heart className="w-3 h-3" />
                          {formatStat(favoritesCount)}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <SpiritIcon className="w-3 h-3 text-white/80" />
                          {spiritCount}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: actions */}
                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <StarAction
                      isActive={isStarred}
                      onClick={handleStarBtn}
                      count={formatStat(totalStars)}
                      variant="viewer"
                      isStaring={staring}
                    />
                    
                    <FrameAction
                      isActive={isFramed}
                      isFramed={isFramed}
                      onFrame={handleFrame}
                      onQuote={() => {
                        if (!currentArtist) {
                          setToastMsg("Sign in required to quote and discuss works");
                          setTimeout(() => setToastMsg(null), 3000);
                          return;
                        }
                        setIsQuoteModalOpen(true);
                      }}
                      variant="viewer"
                    />
                    
                    <SaveAction
                      isActive={saved}
                      onClick={handleSaveToggle}
                      count={formatStat(totalSaves)}
                      variant="viewer"
                    />

                    <GifAction
                      isActive={isGifsDrawerOpen}
                      onClick={() => setIsGifsDrawerOpen((prev) => !prev)}
                      count={formatStat(totalGifs)}
                      variant="viewer"
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Right column — Artist context ────────────────────────────────── */}
        <ArtistContextPanel 
          artistId={artistId} 
          currentWorkId={work.id} 
          onHasWorksChange={setHasUpNext}
        />
      </main>

      {selectedArtist && (
        <ArtistProfile artist={selectedArtist} onClose={() => setSelectedArtist(null)} />
      )}

      <QuoteModal 
        isOpen={isQuoteModalOpen} 
        onClose={() => setIsQuoteModalOpen(false)} 
        item={{
          id: work.id,
          title: work.title,
          category: work.category,
          artist: artistName,
          artistAvatar: isValidAvatar ? rawAvatar : undefined,
        }} 
      />

      {showIdentityBlock && !String(work.id).startsWith("rec-") && (
        <EntityGifsDrawer
          isOpen={isGifsDrawerOpen}
          onClose={() => setIsGifsDrawerOpen(false)}
          entityType="work"
          entityId={String(work.id)}
          entityTitle={work.title || "Untitled Work"}
          ownerProfileId={work.artist?.id}
          totalGifs={totalGifs}
          onTotalGifsDelta={(delta) => setGifsDelta((prev) => prev + delta)}
          onTotalGifsSync={(count) => {
            setSyncedGifsBase(count);
            setGifsDelta(0);
          }}
        />
      )}

      <AnimatePresence>
        {toastMsg && <CinematicToast message={toastMsg} />}
      </AnimatePresence>
    </div>
  );
}
