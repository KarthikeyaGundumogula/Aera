import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { apiFetch, getSafeApiErrorMessage } from "@/lib/api";
import type { WallPost } from "@/types/wall";
import { mapBackendWallPost } from "@/utils/wallPostMapper";
import { PostCard } from "@/components/PostCard";
import { FHLoader } from "@/components/FHLoader";
import { LobbyIcon } from "@/components/icons/LobbyIcon";
import { CinematicPageHeader } from "@/components/CinematicPageHeader";

export default function WorkLobbyPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const stateTitle = (location.state as { workTitle?: string } | null)?.workTitle;

  const [posts, setPosts] = useState<WallPost[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLobby = useCallback(
    async (cursor?: string | null) => {
      if (!id) return;
      const isMore = Boolean(cursor);
      if (isMore) setIsLoadingMore(true);
      else {
        setIsLoading(true);
        setError(null);
      }

      try {
        const params = new URLSearchParams({ limit: "12" });
        if (cursor) params.set("cursor", cursor);
        const res = await apiFetch(`/works/${id}/lobby?${params.toString()}`);
        if (!res.ok) {
          setError(getSafeApiErrorMessage(res, "Failed to load lobby."));
          return;
        }
        const json = await res.json();
        const rawItems = Array.isArray(json.data) ? json.data : [];
        const mapped = rawItems.map(mapBackendWallPost);
        setPosts((prev) => (isMore ? [...prev, ...mapped] : mapped));
        setTotalCount(
          typeof json.meta?.totalCount === "number"
            ? json.meta.totalCount
            : mapped.length
        );
        setNextCursor(json.meta?.nextCursor ?? null);
      } catch {
        setError("Network error while loading lobby.");
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [id]
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    void fetchLobby(null);
  }, [fetchLobby]);

  const resolvedTitle =
    stateTitle ||
    posts.find((p) => p.framedWork?.title)?.framedWork?.title ||
    undefined;

  return (
    <div className="min-h-screen bg-surface-deep text-white pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] md:pb-16">
      <CinematicPageHeader
        title="Lobby"
        onBack={() => navigate(-1)}
        onTitleClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        rightActions={
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300">
            <LobbyIcon size={15} isHovered />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] tabular-nums">
              {totalCount}
            </span>
          </div>
        }
      />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 md:px-8 pt-20 md:pt-24">
        <div className="mb-8 flex items-center justify-between gap-4 border-b border-white/[0.06] pb-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="text-amber-400">
                <LobbyIcon size={18} isHovered />
              </span>
              <h1 className="text-lg sm:text-xl font-black uppercase tracking-[0.2em] text-white">
                Work Lobby
              </h1>
            </div>
            {resolvedTitle && (
              <p className="text-xs text-white/45 mt-1 truncate">
                {resolvedTitle}
              </p>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <FHLoader />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
            <p className="text-xs text-red-400">{error}</p>
            <button
              type="button"
              onClick={() => fetchLobby(null)}
              className="px-5 py-2.5 rounded-xl bg-white/8 hover:bg-white/15 text-[10px] font-black uppercase tracking-widest text-white transition-colors cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 px-6 text-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-white/40">
              <LobbyIcon size={22} />
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-white/60">
              The lobby is quiet
            </p>
            <p className="text-xs text-white/35 max-w-xs leading-relaxed">
              No creators have framed or quoted this work yet.
            </p>
          </div>
        ) : (
          <>
            <div className="columns-1 md:columns-2 gap-5 space-y-5">
              {posts.map((post) => (
                <div key={post.id} className="break-inside-avoid">
                  <PostCard post={post} />
                </div>
              ))}
            </div>

            {nextCursor && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => fetchLobby(nextCursor)}
                  disabled={isLoadingMore}
                  className="px-8 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-black uppercase tracking-[0.22em] text-white/70 hover:text-white transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isLoadingMore && <Loader2 size={13} className="animate-spin" />}
                  {isLoadingMore ? "Loading..." : "Load More"}
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
