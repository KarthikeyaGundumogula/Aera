import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, ArrowLeft, BookPlus, Settings, Plus, Loader2, Heart, Film, Layers } from "lucide-react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useDeferredValue,
} from "react";
import { PersonProfile, MakerProfile } from "../shared/profile";
import { SectionHeader } from "../../components/SectionHeader";
import { CinematicPageHeader } from "../../components/CinematicPageHeader";
import { FavoriteButton } from "../../components/FavoriteButton";
import { apiFetch, getSafeApiErrorMessage, showToast } from "@/lib/api";
import { findExistingLedgerEntry, recordLedgerEntry } from "@/lib/ledgerGuard";

import { useAuth } from "../../context/AuthContext";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { TheatrePreviewSection } from "../theatre/components/TheatrePreviewSection";
import { ArtistSpotlightGrid } from "../../components/ArtistSpotlightGrid";
import { OriginalStats } from "./components/OriginalStats";
import { HeroResonanceSignature } from "./components/HeroResonanceSignature";
import { CommandCenter, CommandItem } from "../../components/CommandCenter";
import { OriginalManagementModal } from "./components/OriginalManagementModal";
import { LedgerStatusModal } from "./components/LedgerStatusModal";
import { RecentReleasesSection } from "../shared/components/RecentReleasesSection";
import { PosterImage } from "../../components/PosterImage";
import { formatReleaseDate, formatReleaseYear } from "@/utils/time";
import { Original, OriginalEpisodeItem } from "../../types/originals";
import { TheatreItem } from "../../types";

interface OriginalClaims {
  canUpdateMeta: boolean;
  canCreateRelease: boolean;
}

export function OriginalPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { currentArtist } = useAuth();

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };
  const [showManagement, setShowManagement] = useState(false);
  const [showLedgerModal, setShowLedgerModal] = useState(false);
  const [ledgerBusy, setLedgerBusy] = useState(false);
  const [ledgerBusyChoice, setLedgerBusyChoice] = useState<"WANT_TO_WATCH" | "WATCHED" | null>(null);
  const isMobile = useMediaQuery();
  const [localOriginal, setLocalOriginal] = useState<Original | null>(null);
  const [isFavorited, setIsFavorited] = useState(false);
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [officialReleases, setOfficialReleases] = useState<any[]>([]);
  const [theatreWorks, setTheatreWorks] = useState<TheatreItem[]>([]);
  const [episodes, setEpisodes] = useState<OriginalEpisodeItem[]>([]);
  const [episodesPage, setEpisodesPage] = useState(1);
  const [episodesTotal, setEpisodesTotal] = useState(0);
  const [episodesHasMore, setEpisodesHasMore] = useState(false);
  const [episodesLoading, setEpisodesLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  const original = localOriginal;
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let isMounted = true;
    setLoading(true);
    setLoadError(null);

    apiFetch(`/originals/${id}`)
      .then(async (res) => {
        if (!isMounted) return;
        if (res.ok) {
          const json = await res.json();
          const remote = json.data;
          if (remote) {
            const remoteFav = !!remote.isFavorited;
            const remoteFavCount = remote.stats?.favorites ?? 0;
            setIsFavorited(remoteFav);
            setFavoritesCount(remoteFavCount);

            const mappedOriginal = {
              id: remote.id,
              title: remote.title,
              description: remote.description || "",
              coverImage:
                remote.coverImage ||
                "https://images.unsplash.com/photo-1536440136628-849c177e76a1",
              releaseDate: remote.releaseDate || undefined,
              genre: remote.genre || [],
              category: remote.category || "MOVIE",
              isSequel: Boolean(remote.isSequel),
              franchise: Array.isArray(remote.franchise) ? remote.franchise : [],
              stats: {
                presence: remote.stats?.presence || 0,
                members: remote.stats?.members || 0,
                releases: remote.stats?.releases || 0,
                favorites: remoteFavCount,
              },
              isFavorited: remoteFav,
              resonanceSignature: remote.resonanceSignature || undefined,
              stars: (remote.stars || []).map((s: any) => ({
                id: s.id,
                userName: s.userName,
                actorName: s.actorName || "Cast Member",
                characterName: s.characterName || "Star",
                imageUrl:
                  s.imageUrl ||
                  "https://images.unsplash.com/photo-1534528741775-53994a69daeb",
                originalId: remote.id,
              })),
              makers: (remote.makers || []).map((m: any) => ({
                id: m.id,
                userName: m.userName,
                actorName: m.actorName || "Filmmaker",
                characterName: m.characterName || "Maker",
                imageUrl:
                  m.imageUrl ||
                  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d",
                originalId: remote.id,
              })),
              topArtists: (remote.topArtists || []).map((a: any) => ({
                id: a.id,
                name: a.name || "Artist",
                image:
                  a.image ||
                  "https://images.unsplash.com/photo-1534528741775-53994a69daeb",
                spirit: a.spirit || 0,
                works: a.works || 0,
              })),
              works: [],
            };
            setLocalOriginal(mappedOriginal);
          } else {
            setLoadError("Original not found");
          }
        } else {
          setLoadError(
            res.status === 404
              ? "Original not found"
              : getSafeApiErrorMessage(res, "Failed to load original details.")
          );
        }
      })
      .catch(() => {
        if (isMounted) {
          setLoadError("Unable to reach server. Please try again.");
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    // Separately fetch lightweight theatre cards (GET /originals/{id}/theatre)
    apiFetch(`/originals/${id}/theatre?limit=20`)
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          const theatreCards = json.data ?? [];
          if (
            Array.isArray(theatreCards) &&
            isMounted &&
            theatreCards.length > 0
          ) {
            const mappedWorks: TheatreItem[] = theatreCards.map((w: any) => ({
              id: w.id,
              title: w.title || "Untitled Work",
              category: w.workType || "Edit",
              image:
                w.thumbnail ||
                "https://images.unsplash.com/photo-1536440136628-849c177e76a1",
              platform: "youtube" as const,
              srcId: w.id,
            }));
            setTheatreWorks(mappedWorks);
          }
        } else if (isMounted) {
          triggerToast(getSafeApiErrorMessage(res, "Failed to load works"));
        }
      })
      .catch(() => {
        if (isMounted) triggerToast("Network error loading works");
      });

    // Separately fetch official releases (GET /originals/{id}/releases)
    apiFetch(`/originals/${id}/releases`)
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          const rels = json.data ?? [];
          if (Array.isArray(rels) && isMounted) {
            setOfficialReleases(rels);
          }
        } else if (isMounted) {
          triggerToast(getSafeApiErrorMessage(res, "Failed to load releases"));
        }
      })
      .catch(() => {
        if (isMounted) triggerToast("Network error loading releases");
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  // Reset episodes pagination when original changes
  useEffect(() => {
    setEpisodes([]);
    setEpisodesPage(1);
    setEpisodesTotal(0);
    setEpisodesHasMore(false);
  }, [id]);

  // Fetch paginated episodes ONLY when Original category is SERIES
  useEffect(() => {
    if (!id || !localOriginal || localOriginal.id !== id || localOriginal.category !== "SERIES") {
      return;
    }
    let isMounted = true;
    setEpisodesLoading(true);

    apiFetch(`/originals/${id}/episodes?page=${episodesPage}&limit=10`)
      .then(async (res) => {
        if (!isMounted) return;
        if (res.ok) {
          const json = await res.json();
          setEpisodes(Array.isArray(json.data) ? json.data : []);
          setEpisodesTotal(typeof json.total === "number" ? json.total : 0);
          setEpisodesHasMore(Boolean(json.hasMore));
        } else {
          triggerToast(getSafeApiErrorMessage(res, "Failed to load episodes"));
        }
      })
      .catch(() => {
        if (isMounted) triggerToast("Network error loading episodes");
      })
      .finally(() => {
        if (isMounted) setEpisodesLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id, localOriginal?.id, localOriginal?.category, episodesPage]);

  const isAssociatedOwner = Boolean(
    currentArtist &&
    (currentArtist.role?.toLowerCase() === "associated_owner" ||
      currentArtist.role?.toLowerCase() === "admin"),
  );

  const userClaims: OriginalClaims = {
    canUpdateMeta: isAssociatedOwner,
    canCreateRelease: isAssociatedOwner,
  };

  const handleSaveToLedger = useCallback(() => {
    if (!original?.id) return;
    if (!currentArtist) {
      triggerToast("Sign in required to save to Ledger");
      navigate("/profile/login");
      return;
    }
    setShowLedgerModal(true);
  }, [original?.id, currentArtist, navigate]);

  const handleLedgerStatusSelect = useCallback(
    async (chosenStatus: "WANT_TO_WATCH" | "WATCHED") => {
      if (!original?.id || ledgerBusy) return;
      if (!currentArtist) {
        triggerToast("Sign in required to save to Ledger");
        navigate("/profile/login");
        return;
      }

      setLedgerBusy(true);
      setLedgerBusyChoice(chosenStatus);
      const entryType = original.category === "SERIES" ? "SERIES" : "MOVIE";

      try {
        // Block duplicate / already-in-ledger requests on the frontend without hitting POST /library/new
        const existing = await findExistingLedgerEntry(original.id);
        if (existing) {
          setShowLedgerModal(false);
          if (chosenStatus === "WANT_TO_WATCH" || existing.status === "watched") {
            showToast("Already in the Ledger", "error");
            return;
          }
          navigate(`/ledger/${existing.entryId}?edit=true&status=watched`);
          return;
        }

        const res = await apiFetch("/library/new", {
          method: "POST",
          body: JSON.stringify({
            original_id: original.id,
            visibility: true,
            status: "WANT_TO_WATCH",
            entry_type: entryType,
            surge_score: null,
          }),
        });

        if (chosenStatus === "WANT_TO_WATCH") {
          if (res.ok) {
            const json = await res.json().catch(() => ({}));
            const entryId = json?.data?.id;
            if (entryId) {
              recordLedgerEntry(original.id, entryId, "want_to_watch");
            }
            window.dispatchEvent(new CustomEvent("ledgerUpdated"));
            window.dispatchEvent(new CustomEvent("libraryUpdated"));
            setShowLedgerModal(false);
            triggerToast("Added to Plan to Watch");
          } else {
            const json = await res.json().catch(() => null);
            const raw = (json?.message || json?.error || "").toLowerCase();
            if (
              res.status === 409 ||
              res.status === 400 ||
              raw.includes("already") ||
              raw.includes("exist") ||
              raw.includes("identifier") ||
              raw.includes("duplicate") ||
              raw.includes("unique")
            ) {
              setShowLedgerModal(false);
              showToast("Already in the Ledger", "error");
            } else {
              triggerToast(getSafeApiErrorMessage(res, "Unable to save to Ledger"));
            }
          }
          return;
        }

        // chosenStatus === "WATCHED": create if not exists, then open LedgerViewer in update mode
        if (res.ok) {
          const json = await res.json().catch(() => ({}));
          const entryId = json?.data?.id;
          if (entryId) {
            recordLedgerEntry(original.id, entryId, "want_to_watch");
            window.dispatchEvent(new CustomEvent("ledgerUpdated"));
            window.dispatchEvent(new CustomEvent("libraryUpdated"));
            setShowLedgerModal(false);
            navigate(`/ledger/${entryId}?edit=true&status=watched`);
            return;
          }
        }

        // Entry already exists -> resolve existing libraryEntryId
        const listRes = await apiFetch("/library").catch(() => null);
        if (listRes?.ok) {
          const listJson = await listRes.json().catch(() => ({}));
          const items: any[] = Array.isArray(listJson?.data) ? listJson.data : [];
          const existing = items.find(
            (it) => String(it.id || it.originalId || it.original_id) === String(original.id),
          );
          const existingEntryId = existing?.libraryEntryId || existing?.library_entry_id;
          if (existingEntryId) {
            setShowLedgerModal(false);
            navigate(`/ledger/${existingEntryId}?edit=true&status=watched`);
            return;
          }
        }

        triggerToast(getSafeApiErrorMessage(res, "Unable to open Ledger editor"));
      } catch {
        triggerToast("Network error. Please try again.");
      } finally {
        setLedgerBusy(false);
        setLedgerBusyChoice(null);
      }
    },
    [original?.id, original?.category, ledgerBusy, currentArtist, navigate],
  );

  const handleFavoriteToggle = useCallback(async () => {
    if (!original?.id) return;
    if (!currentArtist) {
      triggerToast("Sign in required to favorite Originals");
      navigate("/profile/login");
      return;
    }

    const nextState = !isFavorited;
    const prevFavorited = isFavorited;
    const prevCount = favoritesCount;
    const nextCount = Math.max(0, nextState ? prevCount + 1 : prevCount - 1);

    // Optimistic UI update
    setIsFavorited(nextState);
    setFavoritesCount(nextCount);
    setLocalOriginal((prev) =>
      prev
        ? {
            ...prev,
            isFavorited: nextState,
            stats: {
              ...prev.stats,
              favorites: nextCount,
            },
          }
        : prev
    );

    try {
      const endpoint = nextState ? "/originals/favorite" : "/originals/unfavorite";
      const res = await apiFetch(endpoint, {
        method: "POST",
        body: JSON.stringify(original.id),
      });

      if (!res.ok) {
        console.warn(`[OriginalPage] Favorite request failed with status ${res.status}`);
        setIsFavorited(prevFavorited);
        setFavoritesCount(prevCount);
        setLocalOriginal((prev) =>
          prev
            ? {
                ...prev,
                isFavorited: prevFavorited,
                stats: {
                  ...prev.stats,
                  favorites: prevCount,
                },
              }
            : prev
        );
        triggerToast("Failed to update favorite status");
      } else {
        triggerToast(nextState ? "Added to favorites" : "Removed from favorites");
      }
    } catch (err) {
      console.warn("[OriginalPage] Favorite request error:", err);
      setIsFavorited(prevFavorited);
      setFavoritesCount(prevCount);
      setLocalOriginal((prev) =>
        prev
          ? {
              ...prev,
              isFavorited: prevFavorited,
              stats: {
                ...prev.stats,
                favorites: prevCount,
              },
            }
          : prev
      );
      triggerToast("Network error");
    }
  }, [original?.id, currentArtist, isFavorited, favoritesCount, navigate]);

  const commandItems: CommandItem[] = useMemo(
    () => [
      {
        label: isFavorited ? "Favorited" : "Favorite Original",
        icon: (
          <Heart
            className={`w-4 h-4 ${
              isFavorited ? "text-amber-400 fill-amber-400" : ""
            }`}
          />
        ),
        action: handleFavoriteToggle,
        description: isFavorited ? "Remove from Favorites" : "Add to Favorites",
        visible: isAssociatedOwner,
      },
      {
        label: "Add to Ledger",
        icon: <BookPlus className="w-4 h-4" />,
        action: handleSaveToLedger,
        description: "Add to Ledger",
        visible: isAssociatedOwner,
      },
      {
        label: "Update Original",
        icon: <Settings className="w-4 h-4" />,
        action: () => setShowManagement(true),
        description: "Curation & Metadata",
        visible: userClaims.canUpdateMeta,
      },
      {
        label: "New Release",
        icon: <Plus className="w-4 h-4" />,
        action: () => navigate(`/originals/${original?.id}/releases/new`),
        description: "Drop an Update",
        visible: userClaims.canCreateRelease,
      },
    ],
    [
      navigate,
      original?.id,
      handleFavoriteToggle,
      isFavorited,
      handleSaveToLedger,
      isAssociatedOwner,
      userClaims.canCreateRelease,
      userClaims.canUpdateMeta,
    ],
  );

  // Defer expensive secondary data so the page paints immediately on navigation
  const deferredOriginal = useDeferredValue(original);

  const artistStripItems = useMemo(() => {
    if (!deferredOriginal || !deferredOriginal.topArtists?.length) return [];
    return deferredOriginal.topArtists;
  }, [deferredOriginal]);

  useEffect(() => {
    if (!original || location.hash !== "#releases") return;
    document.getElementById("releases")?.scrollIntoView({ behavior: "smooth" });
  }, [original, location.hash]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
        <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-white/30">
          Loading Original Details…
        </span>
      </div>
    );
  }

  if (!original) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center px-6">
        <div className="text-center">
          <h1 className={`text-2xl font-bold mb-4 ${loadError && loadError !== "Original not found" ? "text-red-400" : "text-white"}`}>
            {loadError || "Original not found"}
          </h1>
          <button
            onClick={() => navigate("/")}
            className="px-6 py-2 bg-white text-black rounded-xl font-bold"
          >
            Hall
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-deep overflow-y-auto no-scrollbar transition-all duration-300 pt-[68px] md:pt-[72px]">
      {/* Hero Header Transformation */}
      <motion.div
        animate={{
          height: isMobile ? "65vh" : "75vh",
        }}
        transition={{ type: "spring", stiffness: 100, damping: 20 }}
        className="relative w-full overflow-hidden"
      >
        <div className="absolute inset-0">
          <PosterImage
            loading="lazy"
            src={original.coverImage}
            alt={original.title}
            info={original.genre?.slice(0, 2).join(" • ")}
            className="w-full h-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent pointer-events-none" />

          {/* Initial Info Overlay */}
          <div className="absolute bottom-20 md:bottom-24 left-0 px-4 sm:px-6 py-6 w-full max-w-[95vw]">
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
            >
              {(original.isSequel || original.category === "SERIES") && (
                <div className="flex items-center gap-2 mb-2.5">
                  {original.isSequel && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-amber-500/35 bg-amber-500/15 backdrop-blur-md text-[9px] font-black uppercase tracking-[0.25em] text-amber-300">
                      Sequel
                    </span>
                  )}
                  {original.category === "SERIES" && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-white/20 bg-black/50 backdrop-blur-md text-[9px] font-black uppercase tracking-[0.25em] text-white/80">
                      Series
                    </span>
                  )}
                </div>
              )}
              <h1
                className="font-black tracking-tighter mb-2 uppercase leading-[0.82] whitespace-pre-wrap drop-shadow-2xl"
                style={{
                  fontSize: !original.title.includes(" ")
                    ? `clamp(2.5rem, ${Math.min(14, 90 / (original.title.length * 0.8))}vw, 7rem)`
                    : `clamp(2.5rem, ${Math.max(5, 15 - original.title.length * 0.3)}vw, 7rem)`,
                  wordBreak: "normal",
                  overflowWrap: "normal",
                }}
              >
                {original.title}
              </h1>
              <HeroResonanceSignature signature={original.resonanceSignature} />
            </motion.div>
          </div>
        </div>

        {/* Sticky Header */}
        <CinematicPageHeader
          title={
            isMobile && original.title.length > 6
              ? `${original.title.substring(0, 6)}..`
              : original.title
          }
          onBack={() => navigate("/")}
          onTitleClick={() => {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          rightActions={
            <>
              {/* Favorite Action Button */}
              <FavoriteButton
                isFavorited={isFavorited}
                onFavorite={handleFavoriteToggle}
                iconSize={18}
                className="p-2 rounded-xl border transition-all duration-300 bg-white/[0.04] hover:bg-white/[0.08] active:bg-white/[0.06] active:scale-95 border-white/[0.08] hover:border-white/[0.15] shadow-[0_4px_20px_rgba(0,0,0,0.5)] backdrop-blur-md cursor-pointer"
                activeColor="#F59E0B"
              >
                {favoritesCount > 0 && (
                  <span className="font-mono text-[10px] font-bold text-white/80 hidden sm:inline-block">
                    {favoritesCount}
                  </span>
                )}
              </FavoriteButton>
              <div className="hidden sm:block h-4 w-px bg-white/10" />

              {isAssociatedOwner ? (
                <>
                  <CommandCenter
                    contextTitle="Original Studio"
                    items={commandItems}
                  />
                  <div className="hidden sm:block h-4 w-px bg-white/10" />
                </>
              ) : (
                <>
                  <button
                    onClick={handleSaveToLedger}
                    className="relative group flex items-center gap-2 p-2 rounded-xl border transition-all duration-300 bg-white/[0.04] hover:bg-white/[0.08] active:bg-white/[0.06] active:scale-95 border-white/[0.08] hover:border-white/[0.15] shadow-[0_4px_20px_rgba(0,0,0,0.5)] backdrop-blur-md text-white"
                    aria-label="Save to Ledger"
                  >
                    <BookPlus className="w-4 h-4 text-amber-400 group-hover:text-amber-300 transition-colors" />
                    <span className="text-[10px] font-mono tracking-widest uppercase text-white/70 group-hover:text-white font-bold hidden sm:inline-block">
                      Add to Ledger
                    </span>
                  </button>
                  <div className="hidden sm:block h-4 w-px bg-white/10" />
                </>
              )}
              <button
                onClick={() =>
                  document
                    .getElementById("releases")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className="group flex items-center gap-2 transition-all hover:text-white/70 active:scale-95 text-white"
              >
                <span className="hidden sm:inline-block text-[10px] font-black uppercase tracking-[0.2em] pt-0.5">
                  Releases
                </span>
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </button>
            </>
          }
        />

        <OriginalStats
          stats={{
            ...original.stats,
            favorites: favoritesCount,
          }}
          signature={original.resonanceSignature}
        />
      </motion.div>

      {/* RECENT RELEASES */}
      <div id="releases">
        <RecentReleasesSection
          customReleases={officialReleases}
          className="pt-8 pb-6"
        />
      </div>

      {/* Franchise Inclusions (sorted by release date) */}
      {original.franchise && original.franchise.length > 1 && (
        <section className="px-8 pt-4 pb-6">
          <SectionHeader
            icon={Layers}
            title="Franchise Inclusions"
            containerClassName="mb-5"
          />

          <div className="overflow-x-auto no-scrollbar pb-2 -mx-8 px-8">
            <div className="flex gap-4 w-max">
              {original.franchise.map((entry, idx) => {
                const year = formatReleaseYear(entry.releaseDate);
                return (
                  <button
                    key={entry.id}
                    onClick={() => {
                      if (!entry.isCurrent) navigate(`/originals/${entry.id}`);
                    }}
                    disabled={entry.isCurrent}
                    className={`group flex flex-col w-28 sm:w-32 text-left transition-all ${
                      entry.isCurrent ? "cursor-default" : "cursor-pointer"
                    }`}
                  >
                    <div
                      className={`relative aspect-[2/3] w-full rounded-xl overflow-hidden border transition-all duration-300 ${
                        entry.isCurrent
                          ? "border-amber-400/70 ring-2 ring-amber-400/20 shadow-[0_0_24px_rgba(245,158,11,0.18)]"
                          : "border-white/10 group-hover:border-white/30"
                      }`}
                    >
                      <PosterImage
                        src={entry.coverImage}
                        alt={entry.title}
                        info={year || undefined}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/75 border border-white/10 text-[8px] font-mono text-white/60">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      {entry.isCurrent && (
                        <span className="absolute bottom-2 inset-x-2 text-center py-0.5 rounded bg-amber-500 text-black text-[8px] font-black uppercase tracking-widest">
                          Current
                        </span>
                      )}
                    </div>
                    <p
                      className={`mt-2 text-[11px] font-black uppercase tracking-tight line-clamp-1 ${
                        entry.isCurrent
                          ? "text-amber-300"
                          : "text-white/85 group-hover:text-white"
                      }`}
                    >
                      {entry.title}
                    </p>
                    <p className="text-[9px] font-mono text-white/35 mt-0.5">
                      {year || entry.category}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Series Episodes (only fetched & shown when category === "SERIES") */}
      {original.category === "SERIES" && (episodesLoading || episodes.length > 0) && (
        <section className="px-8 pt-4 pb-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <SectionHeader
              icon={Film}
              title="Episodes"
              containerClassName="opacity-100"
            />
            {episodesTotal > 0 && (
              <span className="text-[10px] font-mono uppercase tracking-widest text-white/35 shrink-0">
                {episodesTotal} Total
              </span>
            )}
          </div>

          {episodesLoading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
            </div>
          ) : (
            <>
              <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                {episodes.map((ep) => (
                  <div
                    key={ep.id}
                    className="py-3.5 flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span className="text-[11px] font-mono font-bold text-amber-400/80 pt-0.5 shrink-0 w-8">
                        E{String(ep.epNumber).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white/90 leading-snug">
                          {ep.title}
                        </p>
                        {ep.description && (
                          <p className="text-xs text-white/45 line-clamp-1 mt-1">
                            {ep.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {ep.releaseDate && formatReleaseDate(ep.releaseDate) && (
                      <span className="text-[10px] font-mono text-white/35 shrink-0 pt-0.5">
                        {formatReleaseDate(ep.releaseDate)}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {(episodesPage > 1 || episodesHasMore) && (
                <div className="flex items-center justify-between pt-4">
                  <button
                    onClick={() => setEpisodesPage((p) => Math.max(1, p - 1))}
                    disabled={episodesPage <= 1}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/10 bg-white/[0.03] text-[10px] font-black uppercase tracking-widest text-white/75 hover:bg-white/10 disabled:opacity-25 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <span className="text-[10px] font-mono text-white/40">
                    Page {episodesPage}
                  </span>
                  <button
                    onClick={() => setEpisodesPage((p) => p + 1)}
                    disabled={!episodesHasMore}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/10 bg-white/[0.03] text-[10px] font-black uppercase tracking-widest text-white/75 hover:bg-white/10 disabled:opacity-25 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    Next
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* Star Spotlight */}
      {original.stars && original.stars.length > 0 && (
        <section className="px-8 pt-6 pb-4">
          <SectionHeader title="Stars" containerClassName="mb-6" />

          <div className="overflow-x-auto no-scrollbar pb-6 -mx-8 px-8">
            <div className="flex gap-4 sm:gap-6 w-max">
              {original.stars.map((star, index) => (
                <PersonProfile
                  key={star.actorName || `star-${index}`}
                  person={star}
                  delay={index * 0.15}
                  type="Star"
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Makers Spotlight */}
      {original.makers && original.makers.length > 0 && (
        <section className="px-8 pt-6 pb-4">
          <SectionHeader title="Makers" containerClassName="mb-6" />

          <div className="overflow-x-auto no-scrollbar pb-6 -mx-8 px-8">
            <div className="flex gap-4 sm:gap-6 w-max">
              {original.makers.map((maker, index) => (
                <MakerProfile
                  key={maker.actorName || `maker-${index}`}
                  person={maker}
                  delay={index * 0.15}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Top Artists */}
      {artistStripItems.length > 0 && (
        <ArtistSpotlightGrid
          title="Artist Spotlight"
          artists={artistStripItems}
          rows={2}
          variant="default"
          containerClassName="pt-4 pb-4"
        />
      )}

      {/* Originals Theatre Section */}
      <TheatrePreviewSection
        title="Theatre"
        works={theatreWorks.length > 0 ? theatreWorks : original.works || []}
        enterUrl={`/originals/${original.id}/theatre`}
      />

      {/* Detailed Information */}
      <div className="p-8 pt-0">
        <SectionHeader
          iconNode={<div className="w-4 h-px bg-white" />}
          title="Detailed Information"
          containerClassName="mb-8"
        />

        <div className="space-y-8">
          <div>
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/30 mb-2">
              Full Description
            </h4>
            <p className="text-sm text-white/80 leading-relaxed">
              {original.description} This curated original represents a pinnacle
              of cinematic achievement, bringing together the most impactful
              visual and narrative elements from the {original.title} universe.
            </p>
          </div>

          {original.releaseDate && formatReleaseDate(original.releaseDate) && (
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/30 mb-2">
                Release Date
              </h4>
              <p className="text-sm text-white/80 font-mono tracking-tighter">
                {formatReleaseDate(original.releaseDate)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer Space */}
      <div className="h-24" />

      {/* Visual Hit Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-12 left-1/2 -translate-x-1/2 px-6 py-3 bg-white text-black rounded-xl z-[200] flex items-center gap-2 pointer-events-none shadow-2xl"
          >
            <BookPlus size={14} className="fill-current" />
            <span className="text-[10px] font-black uppercase tracking-widest mt-0.5">
              {toastMessage}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add to Ledger Status Modal */}
      <AnimatePresence>
        {showLedgerModal && (
          <LedgerStatusModal
            title={original.title}
            coverImage={original.coverImage}
            releaseYear={formatReleaseYear(original.releaseDate)}
            isBusy={ledgerBusy}
            busyChoice={ledgerBusyChoice}
            onSelect={handleLedgerStatusSelect}
            onClose={() => !ledgerBusy && setShowLedgerModal(false)}
          />
        )}
      </AnimatePresence>

      {/* Management Modal */}
      <AnimatePresence>
        {showManagement && isAssociatedOwner && (
          <OriginalManagementModal
            original={original}
            onClose={() => setShowManagement(false)}
            onSave={(updated) =>
              setLocalOriginal((prev: any) =>
                prev ? { ...prev, ...updated } : prev,
              )
            }
          />
        )}
      </AnimatePresence>
    </div>
  );
}
