/**
 * @fileoverview usePaginatedSets — A custom hook for managing cursor/page-based pagination
 *              of the Sets archive from the backend.
 *
 * @module hooks/usePaginatedSets
 *
 * @why Centralizes the logic for fetching batches of Sets, handling loading states
 *      for both initial and incremental loads, and managing page/cursor state.
 *      This prevents redundant state management in set listing components.
 *
 * @how Uses `apiFetch` to call the `/sets` endpoint, managing page number and limit.
 *      It maps raw backend data (including festival statuses) to a normalized
 *      `Set` array, updating the state array progressively (`append = true`).
 *
 * @connections Consumes `apiFetch` from @/lib/api and `Set` type from @/types.
 *      Used by the Sets archive page for infinite scrolling.
 */
import { useState, useEffect, useCallback } from "react";
import { apiFetch, getSafeApiErrorMessage, showToast } from "@/lib/api";
import { Set } from "@/types";

/**
 * Defines the structure of a single set item as returned by the backend pagination endpoint.
 * @typedef {object} SetResponseItem
 * @property {string} id - The unique identifier for the set.
 * @property {string} title - The set's display name.
 * @property {string} [description] - Brief overview of the set.
 * @property {string} [captainId] - The ID of the set's lead captain.
 * @property {string} [coverImage] - URL to the set's representative cover image.
 * @property {string} [accentColor] - Brand color associated with the set.
 * @property {string} [themeLine] - The set's thematic motto.
 * @property {number} [memberCount] - Total number of members in the set.
 * @property {number} [totalFestivals] - Total festivals the set has participated in.
 * @property {number} [liveFestivals] - Number of currently active festivals.
 * @property {boolean} [isMember] - Whether the current authenticated user is a member.
 * @property {string} [activeFestivalId] - ID of the currently live festival for this set.
 * @property {string} [festivalStatus] - Status of the set's activity (e.g. "LIVE").
 */
interface SetResponseItem {
  id: string;
  title: string;
  description?: string;
  captainId?: string;
  coverImage?: string;
  accentColor?: string;
  themeLine?: string;
  memberCount?: number;
  totalFestivals?: number;
  liveFestivals?: number;
  isMember?: boolean;
  activeFestivalId?: string;
  festivalStatus?: string;
}

/**
 * Defines pagination metadata returned by the backend.
 * @typedef {object} PaginationMeta
 * @property {number} [page] - Current page index.
 * @property {number} [limit] - Items per page.
 * @property {number} [totalCount] - Total number of sets in the archive.
 * @property {boolean} [hasMore] - Whether more pages are available to fetch.
 */
interface PaginationMeta {
  page?: number;
  limit?: number;
  totalCount?: number;
  hasMore?: boolean;
}

/**
 * Custom hook for managing page-based pagination of the Sets archive.
 *
 * @param {number} [pageSize=10] - Number of items to fetch per page.
 * @returns {{sets: Set[], loading: boolean, loadingMore: boolean, hasMore: boolean, totalCount: number, loadMore: () => void, refresh: () => void}}
 *
 * @why Centralizes the logic for fetching batches of Sets, handling loading states
 *      for both initial and incremental loads, and managing page/cursor state.
 *
 * @how Calls `/sets?page=X&limit=Y`. Maps raw `SetResponseItem` data to the
 *      frontend `Set` type. Maintains state for `sets`, `loading`, and `hasMore`.
 *
 * @connections Consumes `apiFetch` from @/lib/api and `Set` type from @/types.
 *      Used by the Sets archive page for infinite scrolling.
 */
export function usePaginatedSets(pageSize = 10) {
  const [sets, setSets] = useState<Set[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const fetchPage = useCallback(
    async (pageToFetch: number, append = false) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await apiFetch(`/sets?page=${pageToFetch}&limit=${pageSize}`);
        if (res.ok) {
          const json = await res.json();
          const rawList: SetResponseItem[] = json.data ?? [];

          const mapped: Set[] = rawList.map((s) => ({
            id: s.id,
            title: s.title || "Untitled Set",
            description: s.description || "",
            captainId: s.captainId || "c1",
            coverImage: s.coverImage || "https://images.unsplash.com/photo-1579783902614-a3fb3927b675",
            accentColor: s.accentColor || "#D97706",
            themeLine: s.themeLine || "",
            members: [],
            memberCount: s.memberCount ?? 0,
            totalFestivals: s.totalFestivals ?? 0,
            liveFestivals: s.liveFestivals ?? 0,
            isMember: s.isMember ?? false,
            activeFestivalId: s.activeFestivalId,
            festivalStatus: s.festivalStatus === "LIVE" ? "ONGOING" : undefined,
          }));

          const meta: PaginationMeta | undefined = json.meta;
          const serverHasMore = meta ? (meta.hasMore ?? false) : rawList.length >= pageSize;
          const serverTotal = meta ? (meta.totalCount ?? mapped.length) : mapped.length;

          setHasMore(serverHasMore);
          setTotalCount(serverTotal);
          setSets((prev) => (append ? [...prev, ...mapped] : mapped));
        } else {
          showToast(getSafeApiErrorMessage(res, "Failed to load Sets"), "error");
          if (!append) {
            setSets([]);
            setHasMore(false);
          }
        }
      } catch {
        showToast("Network error while loading Sets", "error");
        if (!append) {
          setSets([]);
          setHasMore(false);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [pageSize]
  );

  useEffect(() => {
    fetchPage(1, false);
  }, [fetchPage]);

  const loadMore = useCallback(() => {
    if (!loadingMore && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchPage(nextPage, true);
    }
  }, [fetchPage, hasMore, loadingMore, page]);

  return {
    sets,
    loading,
    loadingMore,
    hasMore,
    totalCount,
    loadMore,
    refresh: () => {
      setPage(1);
      fetchPage(1, false);
    },
  };
}
