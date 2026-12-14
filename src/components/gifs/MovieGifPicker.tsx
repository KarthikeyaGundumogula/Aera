import React, { useState, useEffect, useCallback, useRef } from "react";
import { Search, X, Loader2, Lock, AlertCircle, Film } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { apiFetch, getSafeApiErrorMessage, isAuthGuardBlocked, showToast } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { GifCandidateDto, GifSearchResult } from "@/types";
import { GifMediaLoop } from "./GifMediaLoop";

const CINEMA_QUICK_TABS = [
  "Standing Ovation",
  "Cinema",
  "Plot Twist",
  "Shock",
  "Clap",
  "Laugh",
] as const;

const PER_PAGE = 18;

interface MovieGifPickerProps {
  onSelectGif: (candidate: GifCandidateDto) => void;
  postingMediaId: string | null;
  userGifCount: number;
  maxGifsPerUser?: number;
  entityLabel?: string;
  onNavigateAuth?: () => void;
}

export const MovieGifPicker: React.FC<MovieGifPickerProps> = ({
  onSelectGif,
  postingMediaId,
  userGifCount,
  maxGifsPerUser = 3,
  entityLabel = "work",
  onNavigateAuth,
}) => {
  const { currentArtist } = useAuth();
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState("");
  const [activeQuery, setActiveQuery] = useState<string>("Standing Ovation");
  const [items, setItems] = useState<GifCandidateDto[]>([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const requestCounterRef = useRef(0);

  const fetchGifs = useCallback(
    async (query: string, targetPage: number, append: boolean) => {
      if (!currentArtist) return;

      const reqId = ++requestCounterRef.current;
      if (append) setIsLoadingMore(true);
      else {
        setIsLoading(true);
        setErrorMessage(null);
      }

      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          per_page: String(PER_PAGE),
        });
        const trimmed = query.trim();
        if (trimmed) {
          params.set("q", trimmed);
        }

        const res = await apiFetch(`/gifs/search?${params.toString()}`);
        if (reqId !== requestCounterRef.current) return;

        if (!res.ok) {
          const msg = getSafeApiErrorMessage(res, "Failed to search cinema GIFs.");
          setErrorMessage(msg);
          if (!isAuthGuardBlocked(res)) {
            showToast(msg, "error");
          }
          return;
        }

        const json = await res.json();
        const data = json?.success === true ? (json.data as GifSearchResult | undefined) : undefined;
        if (!data || !Array.isArray(data.items)) {
          const msg = "Unexpected response from GIF search.";
          setErrorMessage(msg);
          showToast(msg, "error");
          return;
        }

        setItems((prev) => (append ? [...prev, ...data.items] : data.items));
        setPage(data.page);
        setHasNext(Boolean(data.hasNext));
        setErrorMessage(null);
      } catch {
        if (reqId !== requestCounterRef.current) return;
        const msg = "Network error while searching cinema GIFs.";
        setErrorMessage(msg);
        showToast(msg, "error");
      } finally {
        if (reqId === requestCounterRef.current) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [currentArtist]
  );

  // Debounce typed search updates
  useEffect(() => {
    if (!currentArtist) return;
    const trimmed = searchInput.trim();
    if (!trimmed) return;

    const timer = window.setTimeout(() => {
      setActiveQuery(trimmed);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchInput, currentArtist]);

  // Fetch whenever activeQuery changes
  useEffect(() => {
    if (!currentArtist) return;
    void fetchGifs(activeQuery, 1, false);
  }, [activeQuery, currentArtist, fetchGifs]);

  const handleTabClick = (tab: string) => {
    setSearchInput("");
    setActiveQuery(tab);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setActiveQuery("Standing Ovation");
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    setActiveQuery(trimmed || "");
  };

  if (!currentArtist) {
    return (
      <div className="flex flex-col items-center justify-center text-center px-6 py-14 rounded-2xl border border-white/10 bg-white/[0.02]">
        <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center mb-4">
          <Lock className="w-5 h-5 text-amber-400" />
        </div>
        <p className="text-xs font-black uppercase tracking-[0.2em] text-white">
          Sign In Required
        </p>
        <p className="mt-2 text-xs text-white/50 max-w-[260px] leading-relaxed">
          Sign in to your FrameHouse profile to browse cinema GIFs and post reactions to this {entityLabel}.
        </p>
        <button
          type="button"
          onClick={() => {
            onNavigateAuth?.();
            navigate("/profile/login");
          }}
          className="mt-5 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-[10px] font-black uppercase tracking-[0.2em] transition-colors cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  const atLimit = userGifCount >= maxGifsPerUser;

  return (
    <div className="flex flex-col gap-3.5">
      {/* Search bar */}
      <form onSubmit={handleSearchSubmit} className="relative flex items-center">
        <Search className="w-4 h-4 text-white/35 absolute left-3.5 pointer-events-none" />
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search cinema reactions..."
          aria-label="Search cinema GIFs"
          className="w-full h-10 pl-10 pr-9 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-amber-500/50 transition-colors"
        />
        {searchInput && (
          <button
            type="button"
            onClick={handleClearSearch}
            aria-label="Clear GIF search"
            className="absolute right-2.5 p-1 rounded-md text-white/40 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      {/* Curated cinema quick-tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {CINEMA_QUICK_TABS.map((tab) => {
          const isSelected = activeQuery.toLowerCase() === tab.toLowerCase() && !searchInput.trim();
          return (
            <button
              key={tab}
              type="button"
              onClick={() => handleTabClick(tab)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-[0.14em] whitespace-nowrap border transition-all cursor-pointer shrink-0 ${
                isSelected
                  ? "border-amber-500/45 bg-amber-500/15 text-amber-300"
                  : "border-white/8 bg-white/[0.03] text-white/50 hover:text-white/85 hover:bg-white/[0.07]"
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Cap status notice */}
      {atLimit && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[11px]">
          <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>
            You have reached the maximum of {maxGifsPerUser} GIFs on this {entityLabel}. Remove one to post another.
          </span>
        </div>
      )}

      {/* Results */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-square rounded-xl bg-white/[0.04] border border-white/[0.06] animate-pulse"
            />
          ))}
        </div>
      ) : errorMessage ? (
        <div className="flex flex-col items-center justify-center text-center py-10 px-4 rounded-2xl border border-red-500/20 bg-red-950/15">
          <AlertCircle className="w-5 h-5 text-red-400 mb-2" />
          <p className="text-xs text-red-200/90 max-w-xs">{errorMessage}</p>
          <button
            type="button"
            onClick={() => fetchGifs(activeQuery, 1, false)}
            className="mt-3 px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[10px] font-black uppercase tracking-[0.18em] text-white transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-12 px-4 rounded-2xl border border-white/8 bg-white/[0.02]">
          <Film className="w-5 h-5 text-white/25 mb-2" />
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/45">
            No cinema GIFs found
          </p>
          <p className="mt-1 text-xs text-white/35">
            Try another scene mood or cinema term.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {items.map((candidate) => {
              const isPostingThis = postingMediaId === candidate.mediaId;
              return (
                <button
                  key={`${candidate.provider}-${candidate.mediaId}`}
                  type="button"
                  disabled={Boolean(postingMediaId)}
                  onClick={() => onSelectGif(candidate)}
                  title={candidate.title || "Select GIF"}
                  className="group relative rounded-xl overflow-hidden border border-white/10 hover:border-amber-400/60 focus:outline-none focus:border-amber-400 transition-all bg-[#10100f] cursor-pointer disabled:opacity-60 text-left"
                >
                  <GifMediaLoop
                    mp4Url={candidate.mp4Url}
                    previewUrl={candidate.previewUrl}
                    gifUrl={candidate.gifUrl}
                    alt={candidate.title || "Cinema GIF"}
                    forceSquare
                    className="w-full"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                    <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/90 truncate">
                      {candidate.title || "Post GIF"}
                    </span>
                  </div>
                  {isPostingThis && (
                    <div className="absolute inset-0 bg-black/65 flex items-center justify-center">
                      <Loader2 className="w-5 h-5 text-amber-400 animate-spin" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {hasNext && (
            <button
              type="button"
              disabled={isLoadingMore}
              onClick={() => fetchGifs(activeQuery, page + 1, true)}
              className="w-full py-2.5 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-[10px] font-black uppercase tracking-[0.2em] text-white/70 hover:text-white transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoadingMore ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Loading More...
                </>
              ) : (
                "Load More"
              )}
            </button>
          )}
        </>
      )}
    </div>
  );
};
