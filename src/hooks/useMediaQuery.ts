import { useState, useEffect } from "react";

/**
 * Reactive hook that tracks whether the viewport matches a given media query.
 * Defaults to `(max-width: 767px)` for mobile detection.
 *
 * @module hooks/useMediaQuery
 *
 * @why Centralizes viewport size detection so components can conditionally
 *      render mobile vs. desktop UI without duplicating `window.matchMedia`
 *      logic. Provides a stable boolean across re-renders and server-side
 *      rendering contexts.
 *
 * @how Uses the native `window.matchMedia()` API with a `useEffect` subscription
 *      to the `change` event. The initial value is synced immediately on mount
 *      to handle SSR hydration mismatches. Accepts any valid CSS media query string.
 *
 * @connections Consumed by layout components (e.g. sidebar toggles, responsive
 *      grids) and the ThemeProvider to serve different UI variants based on
 *      viewport size.
 */
export function useMediaQuery(query = "(max-width: 767px)"): boolean {
  const [matches, setMatches] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    const mql = window.matchMedia(query);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);

    // Sync immediately in case SSR hydration differs
    setMatches(mql.matches);

    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, [query]);

  return matches;
}
