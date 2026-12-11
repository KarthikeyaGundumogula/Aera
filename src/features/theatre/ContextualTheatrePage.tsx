/**
 * @fileoverview ContextualTheatrePage — renders a theatre view scoped to a
 *               specific context (Originals, Sets, or Festival). It fetches
 *               backend data and maps it to TheatreItem components for display
 *               within UnifiedTheatre.
 *
 * @module features/theatre/ContextualTheatrePage
 *
 * @why A dedicated page component avoids duplicating fetch + rendering logic
 *      across different context routes (originals, sets, festivals). It also
 *      provides context-specific titles and subtitles while reusing the shared
 *      UnifiedTheatre engine for consistent cluster rendering.
 *
 * @how It uses useParams to read the context ID from the URL, then performs
 *      apiFetch calls per context type. The resulting works are mapped via
 *      mapBackendWorkToTheatreItem and passed to UnifiedTheatre with appropriate
 *      props (title, subtitle, onExit, etc.).
 *
 * @connections Consumes mapBackendWorkToTheatreItem from AuthContext and
 *      UnifiedTheatre from ./components/UnifiedTheatre. Also uses useParams
 *      and useNavigate from react-router-dom for URL routing.
 */
import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { UnifiedTheatre } from "./components/UnifiedTheatre";
import { TheatreItem } from "../../types";
import { apiFetch, getSafeApiErrorMessage, showToast } from "@/lib/api";
import { mapBackendWorkToTheatreItem } from "@/context/AuthContext";

export interface ContextualTheatrePageProps {
  type: "original" | "set" | "festival";
}

export function ContextualTheatrePage({ type }: ContextualTheatrePageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [subtitle, setSubtitle] = useState<string>("");
  const [visibleWorks, setVisibleWorks] = useState<TheatreItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);

  // Initialize & fetch context data
  useEffect(() => {
    if (!id) return;
    let isMounted = true;
    setIsLoading(true);

    if (type === "original") {
      apiFetch(`/originals/${id}`)
        .then(async (res) => {
          if (res.ok) {
            const json = await res.json();
            const remote = json.data;
            if (remote?.title && isMounted) {
              setSubtitle(remote.title);
            }
          }
        })
        .catch(() => undefined);

      apiFetch(`/originals/${id}/theatre?limit=30`)
        .then(async (res) => {
          if (res.ok) {
            const json = await res.json();
            const theatreCards = json.data ?? [];
            if (Array.isArray(theatreCards) && isMounted) {
              const mappedWorks: TheatreItem[] = theatreCards.map(mapBackendWorkToTheatreItem);
              setVisibleWorks(mappedWorks);
              setHasMore(mappedWorks.length >= 30);
            }
          } else if (isMounted) {
            showToast(getSafeApiErrorMessage(res, "Failed to load theatre works"), "error");
          }
        })
        .catch(() => {
          if (isMounted) showToast("Network error while loading theatre works", "error");
        })
        .finally(() => {
          if (isMounted) setIsLoading(false);
        });
    } else if (type === "set") {
      apiFetch(`/sets/${id}`)
        .then(async (res) => {
          if (res.ok) {
            const json = await res.json();
            const data = json.data;
            if (isMounted && data?.title) setSubtitle(data.title);
          }
        })
        .catch(() => undefined);

      apiFetch(`/sets/${id}/theatre`)
        .then(async (res) => {
          if (res.ok) {
            const json = await res.json();
            const items = json.data ?? [];
            if (Array.isArray(items) && isMounted) {
              const mappedWorks: TheatreItem[] = items.map(mapBackendWorkToTheatreItem);
              setVisibleWorks(mappedWorks);
            }
          } else if (isMounted) {
            showToast(getSafeApiErrorMessage(res, "Failed to load set theatre"), "error");
          }
        })
        .catch(() => {
          if (isMounted) showToast("Network error while loading set theatre", "error");
        })
        .finally(() => {
          if (isMounted) setIsLoading(false);
        });
    } else if (type === "festival") {
      apiFetch(`/festivals/${id}`)
        .then(async (res) => {
          if (res.ok) {
            const json = await res.json();
            const data = json.data;
            if (isMounted && data?.title) setSubtitle(data.title);
          }
        })
        .catch(() => undefined);

      apiFetch(`/festivals/${id}/theatre_works?limit=30`)
        .then(async (res) => {
          if (res.ok) {
            const json = await res.json();
            const items = json.data?.items ?? [];
            if (Array.isArray(items) && isMounted) {
              const mappedWorks: TheatreItem[] = items.map(mapBackendWorkToTheatreItem);
              setVisibleWorks(mappedWorks);
              setHasMore(Boolean(json.data?.meta?.nextCursor));
            }
          } else if (isMounted) {
            showToast(getSafeApiErrorMessage(res, "Failed to load festival works"), "error");
          }
        })
        .catch(() => {
          if (isMounted) showToast("Network error while loading festival works", "error");
        })
        .finally(() => {
          if (isMounted) setIsLoading(false);
        });
    }

    return () => {
      isMounted = false;
    };
  }, [id, type]);

  const backUrl = type === "original" ? `/originals/${id}` : type === "set" ? `/sets/${id}` : `/festivals/${id}`;
  const title = type === "original" ? "Originals Theatre" : type === "set" ? "Sets Theatre" : "Festival Theatre";

  return (
    <UnifiedTheatre 
      works={visibleWorks}
      variant="full"
      title={title}
      subtitle={subtitle}
      onExit={() => navigate(backUrl)}
      isLoading={isLoading}
      onLoadMore={() => undefined}
      hasMore={hasMore}
    />
  );
}
