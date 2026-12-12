import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import {
  X,
  Heart,
  Sparkles,
  BookOpen,
  Film,
  ArrowRight,
  Clock,
  Loader2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Original } from "@/types/originals";
import { OriginalPosterLink } from "../../../components/OriginalPosterLink";
import { FavoriteButton } from "../../../components/FavoriteButton";
import { CreateRecommendationModal } from "../../../components/CreateRecommendationModal";
import { formatReleaseDate } from "@/utils/time";
import { apiFetch, getSafeApiErrorMessage, isAuthGuardBlocked, showToast } from "@/lib/api";
import { findExistingLedgerEntry, recordLedgerEntry } from "@/lib/ledgerGuard";
import { useAuth } from "@/context/AuthContext";

interface OriginalActionDockProps {
  original: Original;
  onClose: () => void;
}

/**
 * OriginalActionDock — Bottom-sheet / centered dock opened from OriginalsListPage
 * to surface user-centric interactions (Favorite, Add Thoughts / Watchlist,
 * Recommend, Create Work, Check Collection, and View Original).
 */
export function OriginalActionDock({ original, onClose }: OriginalActionDockProps) {
  const navigate = useNavigate();
  const { currentArtist } = useAuth();

  const [detail, setDetail] = useState<Original>(original);
  const [isFavorited, setIsFavorited] = useState(Boolean(original.isFavorited));
  const [favoritesCount, setFavoritesCount] = useState<number>(
    original.stats?.favorites ?? 0,
  );
  const [isLedgerBusy, setIsLedgerBusy] = useState(false);
  const [isRecModalOpen, setIsRecModalOpen] = useState(false);

  useEffect(() => {
    setDetail(original);
    setIsFavorited(Boolean(original.isFavorited));
    setFavoritesCount(original.stats?.favorites ?? 0);

    if (!original.id || !/^[0-9a-fA-F-]{36}$/.test(original.id)) return;
    let isMounted = true;

    apiFetch(`/originals/${original.id}`)
      .then(async (res) => {
        if (!res.ok || !isMounted) return;
        const json = await res.json().catch(() => ({}));
        const remote = json.data;
        if (!remote || !isMounted) return;
        setDetail((prev) => ({
          ...prev,
          title: remote.title || prev.title,
          description: remote.description ?? prev.description,
          coverImage: remote.coverImage || prev.coverImage,
          releaseDate: remote.releaseDate ?? prev.releaseDate,
          genre: remote.genre ?? prev.genre,
        }));
        if (typeof remote.isFavorited === "boolean") {
          setIsFavorited(remote.isFavorited);
        }
        if (typeof remote.stats?.favorites === "number") {
          setFavoritesCount(remote.stats.favorites);
        }
      })
      .catch(() => {
        // Keep initial card metadata silently on background detail refresh failure
      });

    return () => {
      isMounted = false;
    };
  }, [original]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isRecModalOpen) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, isRecModalOpen]);

  const handleFavoriteToggle = useCallback(async () => {
    if (!currentArtist) {
      showToast("Sign in to favorite Originals", "error");
      return;
    }
    const nextState = !isFavorited;
    const prevCount = favoritesCount;
    setIsFavorited(nextState);
    setFavoritesCount(Math.max(0, nextState ? prevCount + 1 : prevCount - 1));

    try {
      const endpoint = nextState ? "/originals/favorite" : "/originals/unfavorite";
      const res = await apiFetch(endpoint, {
        method: "POST",
        body: JSON.stringify(detail.id),
      });
      if (!res.ok) {
        setIsFavorited(!nextState);
        setFavoritesCount(prevCount);
        if (!isAuthGuardBlocked(res)) {
          showToast(getSafeApiErrorMessage(res, "Failed to update favorite status"), "error");
        }
      } else {
        showToast(nextState ? "Added to favorites" : "Removed from favorites", "success");
      }
    } catch {
      setIsFavorited(!nextState);
      setFavoritesCount(prevCount);
      showToast("Unable to update favorite status", "error");
    }
  }, [currentArtist, isFavorited, favoritesCount, detail.id]);

  const handleOpenThoughtsEditor = useCallback(async () => {
    if (!currentArtist) {
      showToast("Sign in to log thoughts", "error");
      return;
    }
    if (isLedgerBusy) return;
    setIsLedgerBusy(true);

    try {
      const existing = await findExistingLedgerEntry(detail.id);
      if (existing) {
        if (existing.status === "watched") {
          showToast("Already in the Ledger", "error");
          return;
        }
        onClose();
        navigate(`/ledger/${existing.entryId}?edit=true&status=watched`);
        return;
      }

      const res = await apiFetch("/library/new", {
        method: "POST",
        body: JSON.stringify({
          original_id: detail.id,
          status: "WANT_TO_WATCH",
          visibility: true,
          entry_type: "MOVIE",
          surge_score: null,
        }),
      });

      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        const entryId = json?.data?.id;
        if (entryId) {
          recordLedgerEntry(detail.id, entryId, "want_to_watch");
          onClose();
          navigate(`/ledger/${entryId}?edit=true&status=watched`);
          return;
        }
      }

      // Already in Ledger — find existing entry and open its Thoughts editor
      const listRes = await apiFetch("/library").catch(() => null);
      if (listRes?.ok) {
        const listJson = await listRes.json().catch(() => ({}));
        const items: any[] = Array.isArray(listJson?.data) ? listJson.data : [];
        const existing = items.find(
          (it) => String(it.id || it.originalId || it.original_id) === String(detail.id),
        );
        const existingEntryId = existing?.libraryEntryId || existing?.library_entry_id;
        if (existingEntryId) {
          onClose();
          navigate(`/ledger/${existingEntryId}?edit=true&status=watched`);
          return;
        }
      }

      if (!isAuthGuardBlocked(res)) {
        showToast(getSafeApiErrorMessage(res, "Unable to open Ledger thoughts"), "error");
      }
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setIsLedgerBusy(false);
    }
  }, [currentArtist, isLedgerBusy, detail.id, onClose, navigate]);

  const handleAddToWatchlist = useCallback(async () => {
    if (!currentArtist) {
      showToast("Sign in to add to watchlist", "error");
      return;
    }
    if (isLedgerBusy) return;
    setIsLedgerBusy(true);

    try {
      const existing = await findExistingLedgerEntry(detail.id);
      if (existing) {
        showToast("Already in the Ledger", "error");
        return;
      }

      const res = await apiFetch("/library/new", {
        method: "POST",
        body: JSON.stringify({
          original_id: detail.id,
          status: "WANT_TO_WATCH",
          visibility: true,
          entry_type: "MOVIE",
          surge_score: null,
        }),
      });

      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        const entryId = json?.data?.id;
        if (entryId) {
          recordLedgerEntry(detail.id, entryId, "want_to_watch");
        }
        window.dispatchEvent(new CustomEvent("ledgerUpdated"));
        window.dispatchEvent(new CustomEvent("libraryUpdated"));
        showToast("Added to Watchlist", "success");
      } else {
        const errJson = await res.json().catch(() => ({}));
        const raw = (errJson?.error || errJson?.message || "").toLowerCase();
        if (res.status === 409 || raw.includes("already") || raw.includes("exist") || raw.includes("unique")) {
          showToast("Already in the Ledger", "error");
        } else if (!isAuthGuardBlocked(res)) {
          showToast(getSafeApiErrorMessage(res, "Unable to add to Watchlist"), "error");
        }
      }
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setIsLedgerBusy(false);
    }
  }, [currentArtist, isLedgerBusy, detail.id]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      >
        <motion.div
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg bg-[#0a0a0c] border-t sm:border border-white/10 sm:rounded-3xl p-6 space-y-5 max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between">
            {isFavorited ? (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono tracking-widest text-[#D97706] uppercase">
                <Heart className="w-3 h-3 fill-[#D97706] text-[#D97706]" />
                Favorited
              </span>
            ) : (
              <div />
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dock"
              className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Poster + Meta + Favorite */}
          <div className="flex gap-4 items-start">
            <OriginalPosterLink
              originalId={detail.id}
              src={detail.coverImage}
              alt={detail.title}
              info={detail.genre?.slice?.(0, 2)?.join?.(" • ")}
              onBeforeNavigate={onClose}
              wrapperClassName="shrink-0"
              className="w-20 sm:w-24 aspect-[2/3] object-cover rounded-xl border border-white/10 group-hover:border-white/30 shadow-lg transition-all duration-300 group-hover:scale-[1.03]"
            />
            <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-white line-clamp-2">
                    {detail.title}
                  </h2>
                  <p className="text-[10px] font-mono text-white/40 mt-1">
                    {formatReleaseDate(detail.releaseDate) || "Original"}
                    {Array.isArray(detail.genre) && detail.genre.length > 0
                      ? ` • ${detail.genre.slice(0, 2).join(", ")}`
                      : ""}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <FavoriteButton
                    isFavorited={isFavorited}
                    onFavorite={handleFavoriteToggle}
                    activeColor="#D97706"
                    iconSize={18}
                    className="p-2 rounded-xl border bg-white/[0.04] hover:bg-white/[0.08] border-white/10"
                  >
                    {favoritesCount > 0 && (
                      <span className="font-mono text-[10px] font-bold text-white/80">
                        {favoritesCount}
                      </span>
                    )}
                  </FavoriteButton>
                </div>
              </div>

              {detail.description && (
                <p className="text-xs text-white/60 leading-relaxed line-clamp-2">
                  {detail.description}
                </p>
              )}
            </div>
          </div>

          {/* Primary Interaction Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleOpenThoughtsEditor}
              disabled={isLedgerBusy}
              className="py-3 px-4 rounded-xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] hover:border-[#D97706]/40 transition-all text-left flex items-center justify-between gap-2 group cursor-pointer disabled:opacity-50"
            >
              <span className="flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-white/90 group-hover:text-amber-300 transition-colors">
                {isLedgerBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D97706]" />
                ) : (
                  <BookOpen className="w-3.5 h-3.5 text-[#D97706]" />
                )}
                Add Thoughts
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-white/30 group-hover:text-white/70 transition-colors shrink-0" />
            </button>

            <button
              type="button"
              onClick={handleAddToWatchlist}
              disabled={isLedgerBusy}
              className="py-3 px-4 rounded-xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] hover:border-white/25 transition-all text-left flex items-center justify-between gap-2 group cursor-pointer disabled:opacity-50"
            >
              <span className="flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-white/80 group-hover:text-white transition-colors">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                Watchlist
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-white/30 group-hover:text-white/70 transition-colors shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (!currentArtist) {
                  showToast("Sign in to create a recommendation", "error");
                  return;
                }
                setIsRecModalOpen(true);
              }}
              className="py-3 px-4 rounded-xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] hover:border-[#D97706]/40 transition-all text-left flex items-center justify-between gap-2 group cursor-pointer"
            >
              <span className="flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-[#D97706] group-hover:text-amber-400 transition-colors">
                <Sparkles className="w-3.5 h-3.5" />
                Recommend
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-white/30 group-hover:text-white/70 transition-colors shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(`/works/new?originalId=${detail.id}`);
              }}
              className="py-3 px-4 rounded-xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] hover:border-white/25 transition-all text-left flex items-center justify-between gap-2 group cursor-pointer"
            >
              <span className="flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-white/80 group-hover:text-white transition-colors">
                <Film className="w-3.5 h-3.5 text-white/70" />
                Create Work
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-white/30 group-hover:text-white/70 transition-colors shrink-0" />
            </button>
          </div>

          {/* Check Collection */}
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate(`/saved-works/${detail.id}?mode=collection`);
            }}
            className="w-full py-3 px-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20 text-[10px] font-black uppercase tracking-wider flex items-center justify-between cursor-pointer transition-all"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Check Collection
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {/* Primary CTA: View Original */}
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate(`/originals/${detail.id}`);
            }}
            className="w-full py-3.5 px-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-black uppercase tracking-widest text-xs transition-all flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(245,158,11,0.25)] hover:shadow-[0_0_32px_rgba(245,158,11,0.4)] cursor-pointer"
          >
            <span>View Original</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      </motion.div>

      <CreateRecommendationModal
        isOpen={isRecModalOpen}
        onClose={() => setIsRecModalOpen(false)}
        initialOriginal={detail}
      />
    </>,
    document.body,
  );
}
