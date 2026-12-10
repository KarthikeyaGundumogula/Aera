/**
 * @fileoverview usePaginatedOriginals — A custom hook for managing cursor-based pagination
 *              of the Originals archive from the backend.
 *
 * @module hooks/usePaginatedOriginals
 *
 * @why Centralizes the logic for fetching batches of Originals, handling loading states
 *      for both initial and incremental loads, and managing the pagination cursor.
 *      This prevents redundant state management in page components.
 *
 * @how It uses `apiFetch` to call the `/originals` endpoint. It maintains a `nextCursor`
 *      to fetch the next page and maps the raw backend response to a normalized
 *      `OriginalItem` array. The `loadMore` function triggers subsequent fetches.
 *
 * @connections Consumes `apiFetch` from @/lib/api and `Original` type from @/types.
 *      Used by the Originals gallery and search pages for infinite scrolling.
 */
import { useState, useEffect, useCallback } from "react";
import { apiFetch, getSafeApiErrorMessage, showToast } from "@/lib/api";
import { Original } from "@/types";

/**
 * Defines the structure of a single original artifact item as presented in the UI.
 * @typedef {Original} OriginalItem
 */
/**
 * Defines the structure returned from the backend pagination endpoint for originals.
 * @typedef {object} FetchOriginalsResponse
 * @property {boolean} success - Indicates successful data retrieval.
 * @property {Array<{id: string, title: string, description?: string | null, coverImage?: string | null, releaseDate?: string | null, genre?: string[] | null, presence?: number | null, members?: number | null, director?: string | null, castPreview?: string | null}> data
 * @property {object} [meta] - Pagination metadata.
 * @property {string | null} meta.nextCursor - Cursor for the next page, or null if none exists.
 * @property {number} meta.totalCount - Total count of all original artifacts.
 */
export type OriginalItem = Original;
export type FetchOriginalsResponse = {
  success: boolean;
  data?: Array<{
    id: string;
    title: string;
    description?: string | null;
    coverImage?: string | null;
    releaseDate?: string | null;
    genre?: string[] | null;
    presence?: number | null;
    members?: number | null;
    director?: string | null;
    castPreview?: string | null;
  }>;
  meta?: {
    nextCursor?: string | null;
    totalCount?: number;
  };
};

/**
 * Custom hook for managing cursor-based pagination of the Originals archive.
 *
 * @param {number} [pageSize=24] - The number of items to fetch per API call.
 * @returns {{items: OriginalItem[], loading: boolean, loadingMore: boolean, hasMore: boolean, totalCount: number, loadMore: () => void, refresh: () => void}}
 *
 * @why Centralizes the logic for fetching batches of Originals, handling loading states
 *      for both initial and incremental loads, and managing the pagination cursor.
 *      This prevents redundant state management in page components.
 *
 * @how Uses `apiFetch` to call the `/originals` endpoint with a `cursor` parameter.
 *      Maintains `nextCursor` to fetch the next page and maps the raw backend response to a normalized
 *      `OriginalItem` array. The `loadMore` function triggers subsequent fetches.
 *
 * @connections Consumes `apiFetch` from @/lib/api and `Original` type from @/types.
 *      Used by the Originals gallery and search pages for infinite scrolling.
 */
export function usePaginatedOriginals(pageSize = 24) {
  const [items, setItems] = useState<OriginalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);

  const fetchBatch = useCallback(async (cursor?: string) => {
    const isInitial = !cursor;
    if (isInitial) setLoading(true);
    else setLoadingMore(true);

    try {
      const url = cursor
        ? `/originals?limit=${pageSize}&cursor=${encodeURIComponent(cursor)}`
        : `/originals?limit=${pageSize}`;
      const res = await apiFetch(url);

      if (res.ok) {
        const json: FetchOriginalsResponse = await res.json();
        const rawList = json.data ?? [];
        const mapped: OriginalItem[] = rawList.map((og) => ({
          id: og.id,
          title: og.title,
          description: og.description || "",
          coverImage: og.coverImage || "",
          releaseDate: og.releaseDate || "",
          genre: og.genre || undefined,
          director: og.director || undefined,
          castPreview: og.castPreview || undefined,
          stats: {
            presence: og.presence ?? 0,
            members: og.members ?? 0,
            releases: 0,
          },
          topArtists: [],
          works: [],
        }));

        if (isInitial) setItems(mapped);
        else setItems((prev) => [...prev, ...mapped]);

        const next = json.meta?.nextCursor || null;
        setNextCursor(next);
        setHasMore(next !== null);
        setTotalCount(json.meta?.totalCount ?? mapped.length);
      } else {
        showToast(getSafeApiErrorMessage(res, "Failed to load Originals"), "error");
        if (isInitial) {
          setItems([]);
          setHasMore(false);
          setTotalCount(0);
        }
      }
    } catch {
      showToast("Network error while loading Originals", "error");
      if (isInitial) {
        setItems([]);
        setHasMore(false);
        setTotalCount(0);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [pageSize]);

  useEffect(() => {
    fetchBatch();
  }, [fetchBatch]);

  const loadMore = useCallback(() => {
    if (!loadingMore && hasMore && nextCursor) {
      fetchBatch(nextCursor);
    }
  }, [fetchBatch, hasMore, loadingMore, nextCursor]);

  return {
    items,
    loading,
    loadingMore,
    hasMore,
    totalCount,
    loadMore,
    refresh: () => fetchBatch(),
  };
}
