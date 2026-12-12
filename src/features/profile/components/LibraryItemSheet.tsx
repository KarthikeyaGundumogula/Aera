import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { X, Eye, Clock, ArrowRight, Sparkles, Heart } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import { SurgeScoreDisplay } from "../../../components/surge/SurgeScoreDisplay";
import { OriginalPosterLink } from "../../../components/OriginalPosterLink";
import { formatReleaseDate } from "@/utils/time";
import { apiFetch, getSafeApiErrorMessage, isAuthGuardBlocked, showToast } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

interface LibraryItemSheetProps {
  originalId: string;
  profileId: string;
  libraryEntryId?: string;
  originalData?: any;
  onClose: () => void;
}

export function LibraryItemSheet({ originalId, profileId, libraryEntryId, originalData, onClose }: LibraryItemSheetProps) {
  const navigate = useNavigate();
  const { currentArtist } = useAuth();
  const isOwnProfile = Boolean(currentArtist && String(currentArtist.id) === String(profileId));
  const hasLedgerEntry = Boolean(libraryEntryId);

  const [original, setOriginal] = useState<any>(originalData || null);
  const [originalLoadError, setOriginalLoadError] = useState<string | null>(null);
  const [sheetDetail, setSheetDetail] = useState<any>(null);

  const [entryStatus, setEntryStatus] = useState<"watched" | "want_to_watch">("want_to_watch");
  const [surgeScore, setSurgeScore] = useState<number>(0);
  const [peakMagnitude, setPeakMagnitude] = useState<number>(1000);
  const [currentPeakScore, setCurrentPeakScore] = useState<number>(1000);
  const [preThoughts, setPreThoughts] = useState<string>("");
  const [afterThoughts, setAfterThoughts] = useState<string>("");
  const [creditedWorksCount, setCreditedWorksCount] = useState<number>(
    typeof originalData?.creditedWorksCount === "number" ? originalData.creditedWorksCount : 0,
  );

  useEffect(() => {
    setOriginalLoadError(null);
    if (originalData) {
      setOriginal(originalData);
    } else if (originalId) {
      apiFetch(`/originals/${originalId}`)
        .then(async (res) => {
          if (res.ok) {
            const json = await res.json();
            setOriginal(json.data);
          } else {
            setOriginalLoadError(getSafeApiErrorMessage(res, "Unable to load item details."));
          }
        })
        .catch(() => {
          setOriginalLoadError("Unable to reach server.");
        });
    }
  }, [originalId, originalData]);

  useEffect(() => {
    if (!libraryEntryId) return;
    apiFetch(`/library/entry/${libraryEntryId}`)
      .then(async (res) => {
        if (!res.ok) {
          const sheetRes = await apiFetch(`/library/sheet/${libraryEntryId}`);
          if (!sheetRes.ok) {
            showToast(getSafeApiErrorMessage(sheetRes, "Failed to load ledger entry"), "error");
            return null;
          }
          const sheetJson = await sheetRes.json().catch(() => ({}));
          return sheetJson.data;
        }
        const json = await res.json().catch(() => ({}));
        return json.data;
      })
      .then((data) => {
        if (!data) return;
        setSheetDetail(data);
        if (data.status) {
          const st = String(data.status).toLowerCase();
          setEntryStatus(st.includes("want") || st.includes("plan") ? "want_to_watch" : "watched");
        }
        if (typeof data.surgeScore === "number") setSurgeScore(data.surgeScore);
        if (typeof data.peakSnapshot === "number") setPeakMagnitude(data.peakSnapshot);
        if (typeof data.currentPeakScore === "number") setCurrentPeakScore(data.currentPeakScore);

        if (data.userHypeThought || data.preThought) {
          setPreThoughts(data.userHypeThought || data.preThought);
        }
        if (data.userAfterThought || data.postImpression) {
          setAfterThoughts(data.userAfterThought || data.postImpression);
        }
        if (typeof data.creditedWorksCount === "number") {
          setCreditedWorksCount(data.creditedWorksCount);
        }
      })
      .catch(() => {
        showToast("Network error while loading ledger details", "error");
      });
  }, [libraryEntryId, originalId]);

  const hasBreakdown = Boolean(
    (afterThoughts && afterThoughts.trim().length > 0) ||
    (sheetDetail?.userAfterThought && sheetDetail.userAfterThought.trim().length > 0) ||
    (sheetDetail?.postImpression && sheetDetail.postImpression.trim().length > 0)
  );

  const handleStatusChange = async (newStatus: "watched" | "want_to_watch") => {
    if (entryStatus === "watched" && newStatus === "want_to_watch") {
      // One-way transition only: watched items cannot be reverted to watchlist
      showToast("Already in the Ledger", "error");
      return;
    }

    const prevStatus = entryStatus;
    setEntryStatus(newStatus);
    const targetId = sheetDetail?.id || libraryEntryId || originalId;
    if (!targetId) return;

    if (newStatus === "watched") {
      // Marking as watched from watchlist navigates directly to the breakdown editor
      onClose();
      navigate(`/ledger/${targetId}?edit=true&status=watched`);
      return;
    }

    const apiStatus = "WANT_TO_WATCH";

    try {
      const res = await apiFetch(`/library/${targetId}/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: apiStatus }),
      });
      if (res.ok) {
        showToast("Status updated", "success");
      } else {
        setEntryStatus(prevStatus);
        if (!isAuthGuardBlocked(res)) {
          showToast(getSafeApiErrorMessage(res, "Failed to update status"), "error");
        }
      }
    } catch {
      setEntryStatus(prevStatus);
      showToast("Network error while updating status", "error");
    }
  };

  const handleOpenFullViewer = (editMode: boolean = false) => {
    onClose();
    const entryIdToNavigate = sheetDetail?.id || libraryEntryId || originalId;
    if (entryIdToNavigate) {
      navigate(editMode ? `/ledger/${entryIdToNavigate}?edit=true` : `/ledger/${entryIdToNavigate}`);
    }
  };

  return createPortal(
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
        className="w-full max-w-lg bg-[#0a0a0c] border-t sm:border border-white/10 sm:rounded-3xl p-6 space-y-6 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          {original?.isFavoritedByProfile || originalData?.isFavoritedByProfile || sheetDetail?.isFavorited ? (
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono tracking-widest text-amber-400 uppercase">
              <Heart className="w-3 h-3 fill-amber-400 text-amber-400" />
              Favorited
            </span>
          ) : (
            <div />
          )}
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {original ? (
          <>
            {/* Poster + Meta Row */}
            <div className="flex gap-4">
              <OriginalPosterLink
                originalId={original.id || originalId}
                src={original.coverImage || original.cover_image || original.cover_img}
                alt={original.title}
                info={original.genre?.slice?.(0, 2)?.join?.(" • ")}
                onBeforeNavigate={onClose}
                wrapperClassName="shrink-0"
                className="w-20 sm:w-24 aspect-[2/3] object-cover rounded-xl border border-white/10 group-hover:border-white/30 shadow-lg transition-all duration-300 group-hover:scale-[1.03]"
              />
              <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                <div>
                  <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-white line-clamp-2">
                    {original.title}
                  </h2>
                  <p className="text-[10px] font-mono text-white/40 mt-1">
                    {formatReleaseDate(original?.releaseDate || original?.release_date) || "2026"} • {Array.isArray(original.genre) ? original.genre.join(", ") : original.genre || "Drama"}
                  </p>
                </div>
              </div>
            </div>

            {/* Status Switcher Bar (only when a Ledger entry exists) */}
            {hasLedgerEntry && (
              <div className="flex items-center justify-between gap-3 p-1.5 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                <div className="flex items-center gap-1 flex-1">
                  <button
                    onClick={() => isOwnProfile && handleStatusChange("watched")}
                    disabled={!isOwnProfile}
                    className={`flex-1 py-2 px-3 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                      entryStatus === "watched"
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm"
                        : isOwnProfile
                        ? "text-white/40 hover:text-white/70 cursor-pointer"
                        : "text-white/30 cursor-default"
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    Watched
                  </button>
                  <button
                    onClick={() => isOwnProfile && handleStatusChange("want_to_watch")}
                    disabled={!isOwnProfile || entryStatus === "watched"}
                    className={`flex-1 py-2 px-3 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                      entryStatus === "want_to_watch"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm"
                        : !isOwnProfile || entryStatus === "watched"
                        ? "text-white/20 opacity-40 cursor-not-allowed"
                        : "text-white/40 hover:text-white/70 cursor-pointer"
                    }`}
                    title={
                      isOwnProfile && entryStatus === "watched"
                        ? "Watched entries cannot be reverted to watchlist"
                        : undefined
                    }
                  >
                    <Clock className="w-3 h-3" />
                    Plan to Watch
                  </button>
                </div>
              </div>
            )}

            {/* Display Area */}
            {hasLedgerEntry ? (
              <div className="space-y-5">
                {entryStatus === "watched" ? (
                  /* WATCHED DISPLAY */
                  <div className="space-y-5">
                    <div className="pt-1">
                      <SurgeScoreDisplay
                        surgeScore={surgeScore}
                        peakSnapshot={peakMagnitude}
                        currentPeakScore={currentPeakScore}
                        size="sm"
                      />
                    </div>

                    {/* Editorial Quote Block */}
                    {hasBreakdown || isOwnProfile ? (
                      <button
                        onClick={() => handleOpenFullViewer(!hasBreakdown)}
                        className="text-left w-full group cursor-pointer space-y-2 pt-1"
                      >
                        <p className="font-serif italic text-sm md:text-base text-white/85 leading-relaxed pl-3.5 border-l-2 border-[#D97706]/60 line-clamp-3 group-hover:text-white transition-colors">
                          "{afterThoughts || preThoughts || original?.description || "No thought notes recorded yet for this entry."}"
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-[#D97706] group-hover:text-amber-400 pl-3.5 transition-colors flex items-center gap-1">
                          {hasBreakdown ? (
                            <>
                              Read Full Thoughts <ArrowRight className="w-3 h-3" />
                            </>
                          ) : (
                            <>
                              Add Thoughts <ArrowRight className="w-3 h-3" />
                            </>
                          )}
                        </p>
                      </button>
                    ) : (
                      <p className="font-serif italic text-sm md:text-base text-white/75 leading-relaxed pl-3.5 border-l-2 border-[#D97706]/40 line-clamp-3">
                        "{preThoughts || original?.description || "No thoughts recorded yet."}"
                      </p>
                    )}
                  </div>
                ) : (
                  /* PLAN TO WATCH DISPLAY */
                  <div className="p-4 rounded-2xl bg-amber-500/[0.04] border border-amber-500/20 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-400" />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">
                          In Watchlist (Plan to Watch)
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-white/70 italic leading-relaxed pl-3 border-l-2 border-amber-500/40">
                      "{preThoughts || original?.description || "Added to watchlist."}"
                    </p>
                  </div>
                )}
              </div>
            ) : (
              /* NO LEDGER ENTRY (Favorited / Works-only interaction) */
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {(original?.isFavoritedByProfile || originalData?.isFavoritedByProfile) && (
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-[#D97706]">
                      <Heart className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
                      Favorited
                    </span>
                  )}
                  {(creditedWorksCount > 0 || original?.hasWorkByProfile || originalData?.hasWorkByProfile) && (
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-white/70">
                      <Sparkles className="w-3.5 h-3.5 text-white/60" />
                      {creditedWorksCount} {creditedWorksCount === 1 ? "Work" : "Works"} Created
                    </span>
                  )}
                </div>
                {original?.description && (
                  <p className="text-xs text-white/65 leading-relaxed line-clamp-3">
                    {original.description}
                  </p>
                )}
              </div>
            )}

            {/* Collection Button */}
            <div className="pt-2">
              <button
                onClick={() => {
                  onClose();
                  const targetOgId = originalId || sheetDetail?.originalId;
                  navigate(`/saved-works/${targetOgId}?mode=collection`);
                }}
                className="w-full py-3 px-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20 text-[10px] font-black uppercase tracking-wider flex items-center justify-between cursor-pointer transition-all"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  Check Collection
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Compact Side-by-Side Action Pills */}
            <div className="pt-2 space-y-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onClose();
                    navigate(`/profile/${profileId}/recommendations/${originalId}`);
                  }}
                  className="flex-1 py-3 px-4 rounded-xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] hover:border-white/20 transition-all text-left flex justify-between items-center group cursor-pointer"
                >
                  <span className="text-[9px] font-black uppercase tracking-wider text-[#D97706] group-hover:text-amber-400 transition-colors">
                    Recommendations
                  </span>
                  <span className="text-white/40 text-xs font-bold group-hover:translate-x-0.5 transition-transform">→</span>
                </button>

                {(creditedWorksCount > 0 || original?.hasWorkByProfile || originalData?.hasWorkByProfile) && (
                  <button
                    onClick={() => {
                      onClose();
                      navigate(`/saved-works/${originalId}?artistId=${profileId}&mode=created`);
                    }}
                    className="flex-1 py-3 px-4 rounded-xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] hover:border-white/20 transition-all text-left flex justify-between items-center group cursor-pointer"
                  >
                    <span className="text-[9px] font-black uppercase tracking-wider text-white/80 group-hover:text-white transition-colors truncate">
                      Works ({creditedWorksCount})
                    </span>
                    <span className="text-white/40 text-xs font-bold group-hover:translate-x-0.5 transition-transform">→</span>
                  </button>
                )}
              </div>

              {/* Primary Hero Action Button */}
              {hasLedgerEntry && isOwnProfile && !hasBreakdown ? (
                <button
                  onClick={() => handleOpenFullViewer(true)}
                  className="w-full py-3.5 px-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-black uppercase tracking-widest text-xs transition-all flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(245,158,11,0.25)] hover:shadow-[0_0_32px_rgba(245,158,11,0.4)] cursor-pointer font-extrabold"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Add Thoughts</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={() => {
                    onClose();
                    navigate(`/originals/${originalId}`);
                  }}
                  className="w-full py-3.5 px-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-black uppercase tracking-widest text-xs transition-all flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(245,158,11,0.25)] hover:shadow-[0_0_32px_rgba(245,158,11,0.4)] cursor-pointer font-extrabold"
                >
                  <span>View Original</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="py-12 text-center text-white/40 text-sm">
            {originalLoadError ? (
              <span className="text-red-400">{originalLoadError}</span>
            ) : (
              "Item details loading..."
            )}
          </div>
        )}
      </motion.div>
    </motion.div>,
    document.body
  );
}

// Export alias for backward compatibility
export const MiniDossierSheet = LibraryItemSheet;
