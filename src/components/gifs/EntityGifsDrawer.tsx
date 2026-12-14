import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  Clapperboard,
  X,
  Plus,
  ArrowLeft,
  Trash2,
  Loader2,
  AlertCircle,
  Film,
} from "lucide-react";
import { Link } from "react-router-dom";
import { apiFetch, getSafeApiErrorMessage, isAuthGuardBlocked, showToast } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { ArtistAvatar } from "@/components/ArtistAvatar";
import { resolveMediaUrl } from "@/utils/media";
import { formatRelativeTime } from "@/utils/time";
import type {
  EntityGifDto,
  WorkGifsMeta,
  GifCandidateDto,
  DeleteEntityGifResult,
} from "@/types";
import { GifMediaLoop } from "./GifMediaLoop";
import { MovieGifPicker } from "./MovieGifPicker";

const MAX_GIFS_PER_USER_PER_ENTITY = 3;
const GIFS_PAGE_SIZE = 20;

export type GifEntityType = "work" | "wall_post";

interface EntityGifsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: GifEntityType;
  entityId: string;
  entityTitle: string;
  ownerProfileId?: string;
  totalGifs: number;
  onTotalGifsDelta: (delta: number) => void;
  onTotalGifsSync?: (count: number) => void;
}

export const EntityGifsDrawer: React.FC<EntityGifsDrawerProps> = ({
  isOpen,
  onClose,
  entityType,
  entityId,
  entityTitle,
  ownerProfileId,
  totalGifs,
  onTotalGifsDelta,
  onTotalGifsSync,
}) => {
  const { currentArtist } = useAuth();
  const [gifs, setGifs] = useState<EntityGifDto[]>([]);
  const [meta, setMeta] = useState<WorkGifsMeta>({ nextCursor: null, hasMore: false });
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [postingMediaId, setPostingMediaId] = useState<string | null>(null);
  const [optimisticIds, setOptimisticIds] = useState<Set<string>>(() => new Set());

  const fetchSeqRef = useRef(0);
  const optimisticIdsRef = useRef<Set<string>>(new Set());

  const entityLabel = entityType === "work" ? "work" : "wall post";
  const basePath =
    entityType === "work"
      ? `/works/${entityId}/gifs`
      : `/artists/wall_post/${entityId}/gifs`;

  const isInvalidEntityId =
    !entityId ||
    entityId.startsWith("rec-") ||
    entityId.startsWith("saved-work-") ||
    entityId.startsWith("post-work-");

  const isAdminSession =
    currentArtist?.role?.toLowerCase() === "admin" ||
    (typeof sessionStorage !== "undefined" && Boolean(sessionStorage.getItem("tars_admin_session")));

  // Body scroll lock + Escape key handling when drawer is open
  useEffect(() => {
    if (!isOpen) return;

    const savedScrollY = window.scrollY;
    document.body.style.position = "fixed";
    document.body.style.top = `-${savedScrollY}px`;
    document.body.style.width = "100%";
    document.body.style.overflowY = "scroll";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.width = "";
      document.body.style.overflowY = "";
      window.scrollTo(0, savedScrollY);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Reset local state when switching target entity
  useEffect(() => {
    setGifs([]);
    setMeta({ nextCursor: null, hasMore: false });
    setLoadError(null);
    setShowPicker(false);
    setPostingMediaId(null);
    optimisticIdsRef.current.clear();
    setOptimisticIds(new Set());
  }, [entityType, entityId]);

  const fetchEntityGifs = useCallback(
    async (cursor: string | null, append: boolean) => {
      if (isInvalidEntityId) return;

      const reqSeq = ++fetchSeqRef.current;
      if (append) setIsLoadingMore(true);
      else {
        setIsLoading(true);
        setLoadError(null);
      }

      try {
        const params = new URLSearchParams({ limit: String(GIFS_PAGE_SIZE) });
        if (cursor) params.set("cursor", cursor);

        const res = await apiFetch(`${basePath}?${params.toString()}`);
        if (reqSeq !== fetchSeqRef.current) return;

        if (!res.ok) {
          const msg = getSafeApiErrorMessage(res, "Failed to load GIFs.");
          setLoadError(msg);
          showToast(msg, "error");
          return;
        }

        const json = await res.json();
        if (json?.success !== true || !Array.isArray(json.data) || !json.meta) {
          const msg = "Unexpected response from server while loading GIFs.";
          setLoadError(msg);
          showToast(msg, "error");
          return;
        }

        const incoming = json.data as EntityGifDto[];
        const nextMeta = json.meta as WorkGifsMeta;

        setGifs((prev) => {
          if (!append) {
            const activeOptimistic = prev.filter((item) => optimisticIdsRef.current.has(item.id));
            return activeOptimistic.length > 0 ? [...activeOptimistic, ...incoming] : incoming;
          }
          const existingIds = new Set(prev.map((item) => item.id));
          return [...prev, ...incoming.filter((item) => !existingIds.has(item.id))];
        });
        setMeta({
          nextCursor: nextMeta.nextCursor,
          hasMore: Boolean(nextMeta.hasMore),
        });
        setLoadError(null);

        if (!append && !nextMeta.hasMore && optimisticIdsRef.current.size === 0 && onTotalGifsSync) {
          onTotalGifsSync(incoming.length);
        }
      } catch {
        if (reqSeq !== fetchSeqRef.current) return;
        const msg = "Network error while loading GIFs.";
        setLoadError(msg);
        showToast(msg, "error");
      } finally {
        if (reqSeq === fetchSeqRef.current) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [basePath, isInvalidEntityId, onTotalGifsSync]
  );

  useEffect(() => {
    if (!isOpen) return;
    void fetchEntityGifs(null, false);
  }, [isOpen, fetchEntityGifs]);

  const userGifCount = currentArtist
    ? gifs.filter((g) => String(g.profileId) === String(currentArtist.id)).length
    : 0;

  const canDeleteGif = (gif: EntityGifDto): boolean => {
    if (optimisticIds.has(gif.id)) return false;
    if (isAdminSession) return true;
    if (!currentArtist) return false;
    if (String(currentArtist.id) === String(gif.profileId)) return true;
    if (ownerProfileId && String(currentArtist.id) === String(ownerProfileId)) return true;
    return false;
  };

  const handleOpenPicker = () => {
    if (!currentArtist) {
      showToast("Sign in required to post GIFs", "info");
    }
    setShowPicker(true);
  };

  const handleSelectGif = async (candidate: GifCandidateDto) => {
    if (!currentArtist) {
      showToast("Sign in required to post GIFs", "info");
      return;
    }

    if (userGifCount >= MAX_GIFS_PER_USER_PER_ENTITY) {
      showToast(`Maximum ${MAX_GIFS_PER_USER_PER_ENTITY} GIFs per user on a ${entityLabel}.`, "error");
      return;
    }

    const tempId = `optimistic-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const optimisticGif: EntityGifDto = {
      id: tempId,
      workId: entityType === "work" ? entityId : undefined,
      wallPostId: entityType === "wall_post" ? entityId : undefined,
      profileId: currentArtist.id,
      authorStageName: currentArtist.name || "Artist",
      authorAvatar: currentArtist.image || null,
      provider: candidate.provider,
      mediaId: candidate.mediaId,
      previewUrl: candidate.previewUrl,
      mp4Url: candidate.mp4Url,
      gifUrl: candidate.gifUrl,
      width: candidate.width,
      height: candidate.height,
      createdAt: new Date().toISOString(),
    };

    setPostingMediaId(candidate.mediaId);
    optimisticIdsRef.current.add(tempId);
    setOptimisticIds((prev) => new Set(prev).add(tempId));
    setGifs((prev) => [optimisticGif, ...prev]);
    onTotalGifsDelta(1);
    setShowPicker(false);

    try {
      const res = await apiFetch(basePath, {
        method: "POST",
        body: JSON.stringify({
          provider: candidate.provider,
          mediaId: candidate.mediaId,
        }),
      });

      if (!res.ok) {
        setGifs((prev) => prev.filter((item) => item.id !== tempId));
        onTotalGifsDelta(-1);
        if (!isAuthGuardBlocked(res)) {
          const fallback =
            res.status === 409
              ? `Maximum ${MAX_GIFS_PER_USER_PER_ENTITY} GIFs per user on a ${entityLabel}.`
              : "Failed to post GIF.";
          showToast(getSafeApiErrorMessage(res, fallback), "error");
        }
        return;
      }

      const json = await res.json();
      const created = json?.success === true ? (json.data as EntityGifDto | undefined) : undefined;
      if (!created) {
        setGifs((prev) => prev.filter((item) => item.id !== tempId));
        onTotalGifsDelta(-1);
        showToast("Unexpected response after posting GIF.", "error");
        return;
      }

      setGifs((prev) => prev.map((item) => (item.id === tempId ? created : item)));
      showToast("GIF posted", "success");
    } catch {
      setGifs((prev) => prev.filter((item) => item.id !== tempId));
      onTotalGifsDelta(-1);
      showToast("Network error while posting GIF.", "error");
    } finally {
      setPostingMediaId(null);
      optimisticIdsRef.current.delete(tempId);
      setOptimisticIds((prev) => {
        const next = new Set(prev);
        next.delete(tempId);
        return next;
      });
    }
  };

  const handleDeleteGif = async (gif: EntityGifDto) => {
    const originalIndex = gifs.findIndex((item) => item.id === gif.id);
    if (originalIndex === -1) return;

    setGifs((prev) => prev.filter((item) => item.id !== gif.id));
    onTotalGifsDelta(-1);

    try {
      const res = await apiFetch(`${basePath}/${gif.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        setGifs((prev) => {
          if (prev.some((item) => item.id === gif.id)) return prev;
          const restored = [...prev];
          restored.splice(Math.min(originalIndex, restored.length), 0, gif);
          return restored;
        });
        onTotalGifsDelta(1);
        if (!isAuthGuardBlocked(res)) {
          showToast(getSafeApiErrorMessage(res, "Failed to delete GIF."), "error");
        }
        return;
      }

      const json = await res.json();
      const deleted =
        json?.success === true ? (json.data as DeleteEntityGifResult | undefined) : undefined;
      if (!deleted?.deletedId) {
        showToast("Unexpected response while removing GIF.", "error");
        return;
      }
      showToast("GIF removed", "success");
    } catch {
      setGifs((prev) => {
        if (prev.some((item) => item.id === gif.id)) return prev;
        const restored = [...prev];
        restored.splice(Math.min(originalIndex, restored.length), 0, gif);
        return restored;
      });
      onTotalGifsDelta(1);
      showToast("Network error while deleting GIF.", "error");
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[400] flex justify-end items-end lg:items-stretch"
          role="dialog"
          aria-modal="true"
          aria-label={entityType === "work" ? "Work GIFs" : "Wall Post GIFs"}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Panel / Bottom Sheet */}
          <motion.aside
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 28 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full lg:w-[440px] h-[86vh] lg:h-full bg-[#090908] border-t lg:border-t-0 lg:border-l border-white/10 rounded-t-3xl lg:rounded-none shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Mobile drag bar */}
            <div className="lg:hidden flex justify-center pt-2.5 pb-1 shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/15" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-white/[0.07] shrink-0 bg-[#0b0b0a]">
              <div className="flex items-center gap-2.5 min-w-0">
                {showPicker ? (
                  <button
                    type="button"
                    onClick={() => setShowPicker(false)}
                    aria-label="Back to GIFs"
                    className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/10 text-white/70 hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center shrink-0">
                    <Clapperboard className="w-4 h-4 text-amber-400" />
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white">
                      {showPicker ? "Pick a GIF" : "GIFs"}
                    </h2>
                    {!showPicker && (
                      <span className="px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-[10px] font-bold tabular-nums text-amber-300">
                        {totalGifs}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-white/40 truncate max-w-[210px]">
                    {entityTitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!showPicker && (
                  <button
                    type="button"
                    onClick={handleOpenPicker}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-[10px] font-black uppercase tracking-[0.16em] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add GIF
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close GIFs panel"
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/10 text-white/50 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {showPicker ? (
                <MovieGifPicker
                  onSelectGif={handleSelectGif}
                  postingMediaId={postingMediaId}
                  userGifCount={userGifCount}
                  maxGifsPerUser={MAX_GIFS_PER_USER_PER_ENTITY}
                  entityLabel={entityLabel}
                  onNavigateAuth={onClose}
                />
              ) : isLoading ? (
                <div className="flex flex-col gap-3">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3 animate-pulse"
                    >
                      <div className="aspect-[16/10] rounded-xl bg-white/[0.05] mb-3" />
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-white/[0.06]" />
                        <div className="h-3 w-28 rounded bg-white/[0.06]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : loadError ? (
                <div className="flex flex-col items-center justify-center text-center py-14 px-4 rounded-2xl border border-red-500/20 bg-red-950/15">
                  <AlertCircle className="w-6 h-6 text-red-400 mb-2.5" />
                  <p className="text-xs text-red-200/90 max-w-xs">{loadError}</p>
                  <button
                    type="button"
                    onClick={() => fetchEntityGifs(null, false)}
                    className="mt-4 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-[10px] font-black uppercase tracking-[0.18em] text-white transition-colors cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              ) : gifs.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-14 px-5 rounded-2xl border border-white/8 bg-white/[0.02]">
                  <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-3.5">
                    <Film className="w-5 h-5 text-amber-400" />
                  </div>
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-white/80">
                    No GIFs Yet
                  </p>
                  <p className="mt-1.5 text-xs text-white/40 max-w-[240px] leading-relaxed">
                    React to this {entityLabel} with a cinema GIF.
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenPicker}
                    className="mt-5 flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-[10px] font-black uppercase tracking-[0.18em] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Drop First GIF
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3.5">
                  {gifs.map((gif) => {
                    const isOptimistic = optimisticIds.has(gif.id);
                    const avatarSrc = resolveMediaUrl(gif.authorAvatar, "w185");
                    const deletable = canDeleteGif(gif);

                    return (
                      <div
                        key={gif.id}
                        className={`rounded-2xl border border-white/[0.08] bg-[#111110] overflow-hidden transition-opacity ${
                          isOptimistic ? "opacity-75" : ""
                        }`}
                      >
                        <GifMediaLoop
                          mp4Url={gif.mp4Url}
                          previewUrl={gif.previewUrl}
                          gifUrl={gif.gifUrl}
                          alt={`GIF by ${gif.authorStageName}`}
                          width={gif.width}
                          height={gif.height}
                          objectFit="contain"
                          className="w-full max-h-[280px] bg-black/50"
                        />

                        <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-t border-white/[0.06]">
                          <Link
                            to={`/profile/${gif.profileId}`}
                            onClick={onClose}
                            className="flex items-center gap-2 min-w-0 group"
                          >
                            <ArtistAvatar
                              src={avatarSrc}
                              name={gif.authorStageName}
                              size={26}
                              className="rounded-lg border border-white/10 shrink-0"
                            />
                            <div className="min-w-0 flex items-center gap-1.5">
                              <span className="text-xs font-bold text-white/80 group-hover:text-white truncate transition-colors">
                                {gif.authorStageName}
                              </span>
                              <span className="text-[10px] text-white/35 shrink-0">
                                · {isOptimistic ? "Posting..." : formatRelativeTime(gif.createdAt)}
                              </span>
                            </div>
                          </Link>

                          {deletable && (
                            <button
                              type="button"
                              onClick={() => handleDeleteGif(gif)}
                              aria-label="Delete GIF"
                              className="p-1.5 rounded-lg text-white/35 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {meta.hasMore && meta.nextCursor && (
                    <button
                      type="button"
                      disabled={isLoadingMore}
                      onClick={() => fetchEntityGifs(meta.nextCursor, true)}
                      className="w-full py-2.5 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-[10px] font-black uppercase tracking-[0.2em] text-white/70 hover:text-white transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {isLoadingMore ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Loading More...
                        </>
                      ) : (
                        "Load More GIFs"
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
