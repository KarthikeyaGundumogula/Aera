/**
 * @fileoverview Unified search module for Aera — handles client-side search with
 *              debouncing, caching, and category-scoped queries against the ParadeDB
 *              BM25 backend.
 *
 * @module src/lib/search
 *
 * @why Provides a reusable hook (`useSearchQuery`) and imperative fetch helper
 *      (`fetchSearchResults`) that share the same debounce, caching, and abort
 *      logic. This eliminates duplication across CreditsStep, AdminOriginalModal,
 *      and any other component needing search capability.
 *
 * @how The hook implements a 300ms debounce, 2-character minimum threshold,
 *      AbortController cancellation, and an LRU cache (max 50 entries, 5-min TTL).
 *      Category-scoped queries use cache keys of the form `${category}:${query}`
 *      so results never collide. The cache persists across re-renders as it is
 *      module-scoped.
 *
 * @connections Consumed by CreditsStep (originals picker), AdminOriginalModal,
 *      FeedRecommendationCard, and any component calling `useSearchQuery` or
 *      `fetchSearchResults`. Exports typed interfaces: ArtistHit, OriginalHit,
 *      SetHit, WorkHit, SearchResults, and SearchCategory.
 */

import { useState, useEffect } from 'react';
import { apiFetch } from '@/lib/api';

// ─── Response Hit Types ────────────────────────────────────────────────────────

export interface ArtistHit {
  id: string;
  userName: string;
  stageName?: string;
  tagLine: string;
  profilePicture?: string;
  score: number;
}

export interface OriginalHit {
  id: string;
  title: string;
  coverImg: string;
  score: number;
}

export interface SetHit {
  id: string;
  name: string;
  statement: string;
  score: number;
}

export interface WorkHit {
  id: string;
  title?: string;
  category: string;
  score: number;
}

export interface SearchResults {
  artists: ArtistHit[];
  originals: OriginalHit[];
  sets: SetHit[];
  works: WorkHit[];
}

// ─── Category ─────────────────────────────────────────────────────────────────

/**
 * Pass 'all' to fan-out all four queries concurrently on the backend.
 * Pass a specific category to hit only that entity's BM25 index.
 */
export type SearchCategory = 'all' | 'artists' | 'originals' | 'sets' | 'works';

// ─── Constants ─────────────────────────────────────────────────────────────────

export const SEARCH_DEBOUNCE_MS = 300;
export const SEARCH_MIN_CHARS = 2;

export const EMPTY_RESULTS: SearchResults = {
  artists: [],
  originals: [],
  sets: [],
  works: [],
};

// ─── LRU-style cache ──────────────────────────────────────────────────────────
// Module-scoped so it persists across re-renders and component remounts.
// Cache key includes the category so `artists:karthik` ≠ `all:karthik`.

const CACHE_MAX = 50;
const CACHE_TTL_MS = 5 * 60 * 1_000; // 5 minutes

interface CacheEntry {
  results: SearchResults;
  timestamp: number;
}

const searchCache = new Map<string, CacheEntry>();

function buildCacheKey(category: SearchCategory, query: string): string {
  return `${category}:${query}`;
}

function getCached(key: string): SearchResults | null {
  const entry = searchCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    searchCache.delete(key);
    return null;
  }
  return entry.results;
}

function setCache(key: string, results: SearchResults): void {
  if (searchCache.size >= CACHE_MAX) {
    const oldest = searchCache.keys().next().value;
    if (oldest !== undefined) searchCache.delete(oldest);
  }
  searchCache.set(key, { results, timestamp: Date.now() });
}

// ─── URL builder ──────────────────────────────────────────────────────────────

function buildSearchUrl(category: SearchCategory, query: string): string {
  const base = `/search?q=${encodeURIComponent(query)}`;
  return category === 'all' ? base : `${base}&category=${category}`;
}

// ─── Core fetch (no React) — usable in imperative contexts too ────────────────

/**
 * Imperative search helper — resolves a single search request.
 * Throws on network failure or non-ok HTTP status.
 * Does NOT use the in-memory cache (intended for one-off programmatic calls).
 */
export async function fetchSearchResults(
  category: SearchCategory,
  query: string,
  signal?: AbortSignal,
): Promise<SearchResults> {
  /**
   * Imperative search helper — resolves a single search request.
   *
   * @param category - Which entity to search ('all' runs a global fan-out).
   * @param query - The raw input string to search for.
   * @param signal - Optional AbortSignal for request cancellation.
   * @returns Promise resolving to SearchResults containing matching artists,
   *          originals, sets, and works.
   *
   * @why Provides a low-level, dependency-free way to fetch search results
   *      outside React components (e.g. in page loaders or imperative flows).
   *      Does NOT use the in-memory cache, intended for one-off programmatic calls.
   *
   * @how If the trimmed query is shorter than 2 characters, returns empty results.
   *      Otherwise fetches via `apiFetch`, parses the JSON response, and ensures
   *      all four arrays are present (defaulting to empty arrays). Throws on
   *      non-OK HTTP statuses with descriptive messages.
   *
   * @connections Uses {@link apiFetch} internally. Called by {@link useSearchQuery}
   *      when cache misses occur.
   */
  const trimmed = query.trim();
  if (trimmed.length < SEARCH_MIN_CHARS) return { ...EMPTY_RESULTS };

  const res = await apiFetch(buildSearchUrl(category, trimmed), { signal });

  if (!res.ok) {
    if (res.status === 429) {
      throw new Error('Too many search requests. Please wait a moment.');
    }
    const errorJson = await res.json().catch(() => null);
    const msg =
      errorJson?.message ||
      errorJson?.error ||
      res.apiError?.message ||
      `Search request failed (${res.status})`;
    throw new Error(msg);
  }

  const json = await res.json().catch(() => ({}));
  const payload = json?.data ?? {};
  return {
    artists: Array.isArray(payload.artists) ? payload.artists : [],
    originals: Array.isArray(payload.originals) ? payload.originals : [],
    sets: Array.isArray(payload.sets) ? payload.sets : [],
    works: Array.isArray(payload.works) ? payload.works : [],
  };
}

// ─── Generic React hook ───────────────────────────────────────────────────────

export interface UseSearchQueryState {
  results: SearchResults;
  loading: boolean;
  error: string | null;
  debouncedQuery: string;
}

/**
 * useSearchQuery — reusable search hook.
 *
 * @param category  Which entity to search. 'all' runs a global fan-out.
 * @param query     Raw input string (straight from onChange / state).
 * @param debounceMs  Optional debounce override (default: 300ms).
 * @param minChars    Optional minimum query length (default: 2).
 */
/**
 * useSearchQuery — reusable search hook.
 *
 * @param category  Which entity to search. 'all' runs a global fan-out.
 * @param query     Raw input string (straight from onChange / state).
 * @param debounceMs  Optional debounce override (default: 300ms).
 * @param minChars    Optional minimum query length (default: 2).
 * @returns The current search state including results, loading flag, error, and debounced query.
 *
 * @why Encapsulates the debounce, cache lookup, AbortController, and error handling
 *      in a single hook so components don't repeat this logic. The 300ms debounce
 *      prevents excessive API calls, while the LRU cache avoids redundant requests.
 *
 * @how On every change to `query`, the raw input is debounced, then checked against
 *      the module-scoped LRU cache (key = `${category}:${trimmedQuery}`). If a cache
 *      hit exists, results are used immediately; otherwise an AbortController cancels
 *      any in-flight request if the user types again, and a new fetch is launched.
 *
 * @connections Used by CreditsStep (originals picker), AdminOriginalModal,
 *      FeedRecommendationCard search, and any other component needing search results.
 */
export function useSearchQuery(
  category: SearchCategory,
  query: string,
  debounceMs = SEARCH_DEBOUNCE_MS,
  minChars = SEARCH_MIN_CHARS,
): UseSearchQueryState {
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [results, setResults] = useState<SearchResults>(EMPTY_RESULTS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 1. Debounce raw input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), debounceMs);
    return () => clearTimeout(timer);
  }, [query, debounceMs]);

  // 2. Fetch with AbortController + LRU cache
  useEffect(() => {
    const trimmed = debouncedQuery.trim();

    if (trimmed.length < minChars) {
      setResults(EMPTY_RESULTS);
      setLoading(false);
      setError(null);
      return;
    }

    const cacheKey = buildCacheKey(category, trimmed);
    const cached = getCached(cacheKey);

    if (cached) {
      setResults(cached);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    const controller = new AbortController();

    const run = async () => {
      try {
        const fresh = await fetchSearchResults(category, trimmed, controller.signal);
        if (controller.signal.aborted) return;
        setCache(cacheKey, fresh);
        setResults(fresh);
      } catch (err: any) {
        if (controller.signal.aborted) return;
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'Search service currently unavailable. Please try again.';
        setError(msg);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    run();
    return () => controller.abort();
  }, [debouncedQuery, category, minChars]);

  return { results, loading, error, debouncedQuery };
}
