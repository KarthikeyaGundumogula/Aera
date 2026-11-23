import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { TheatreItem } from "../../../types";
import type { Recommendation } from "@/types/recommendations";
import { ViewerFrame } from "./ViewerFrame";
import { RecommendationCard } from "../../../components/RecommendationCard";
import { FHLoader } from "@/components/FHLoader";
import { apiFetch } from "@/lib/api";

interface RecommendationViewerProps {
  item: TheatreItem;
}

/**
 * Standalone recommendation viewer rendered by `WorkPage` for `/works/rec-:id`.
 *
 * Self-contained resolution strategy:
 * 1. Always resolves the full `Recommendation` payload directly from the canonical backend
 *    endpoint `GET /library/recommendations/{resource_id}` (`tars/src/routes/library_routes.rs`),
 *    so direct links, bookmarks, and cold browser reloads work identically to in-app navigation
 *    even when the recommendation is outside the top-5 Foyer feed.
 * 2. Uses pre-passed navigation state (`item.raw` / `item.rec`) only when its `id` matches
 *    `recId`, then refreshes viewer interaction flags (`isSaved`, `isBoosted`, `isFramed`,
 *    `inLedger`, `artist.isFavorited`) from the live endpoint.
 * 3. Surfaces backend error envelopes (`ErrorResponse.message`, HTTP 404 / 400) explicitly
 *    with a clear recovery CTA instead of rendering a blank placeholder card.
 */
export function RecommendationViewer({ item }: RecommendationViewerProps) {
  const navigate = useNavigate();
  const recId = item.recId || String(item.id).replace(/^rec-/, "");

  const preloaded = ((item as any)?.raw || (item as any)?.rec || null) as Recommendation | null;
  const initialRec = preloaded && String(preloaded.id) === String(recId) ? preloaded : null;

  const [rec, setRec] = useState<Recommendation | null>(initialRec);
  const [isLoading, setIsLoading] = useState<boolean>(!initialRec);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!recId) {
      setRec(null);
      setIsLoading(false);
      setErrorMessage("Invalid recommendation link.");
      return;
    }

    let isMounted = true;
    const matchedPreload =
      preloaded && String(preloaded.id) === String(recId) ? preloaded : null;

    setRec(matchedPreload);
    setIsLoading(!matchedPreload);
    setErrorMessage(null);

    const fetchRecommendation = async () => {
      try {
        const res = await apiFetch(`/library/recommendations/${recId}`);
        const json = await res.json().catch(() => null);

        if (!isMounted) return;

        if (res.ok && json?.success === true && json.data) {
          setRec(json.data as Recommendation);
          setErrorMessage(null);
        } else {
          const message =
            json?.message ||
            (res.status === 404
              ? "Recommendation not found."
              : res.status === 400
                ? "Invalid recommendation identifier."
                : `Failed to load recommendation (${res.status}).`);
          if (!matchedPreload) {
            setRec(null);
            setErrorMessage(message);
          }
        }
      } catch (err) {
        console.error("[RecommendationViewer] Failed to fetch recommendation detail:", err);
        if (isMounted && !matchedPreload) {
          setRec(null);
          setErrorMessage("Unable to reach server. Please try again.");
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchRecommendation();

    return () => {
      isMounted = false;
    };
  }, [recId]);

  if (isLoading) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#080807]">
        <FHLoader label="Retrieving Recommendation..." />
      </div>
    );
  }

  if (errorMessage || !rec) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#080807] px-6 text-center">
        <p className="text-white/30 text-[10px] font-black uppercase tracking-[0.4em]">
          Recommendation Not Found
        </p>
        {errorMessage && (
          <p className="mt-3 text-xs text-white/50 max-w-sm leading-relaxed">
            {errorMessage}
          </p>
        )}
        <button
          onClick={() => navigate("/theatre")}
          className="mt-6 px-6 py-2.5 rounded-xl border border-white/15 text-white/60 text-[9px] font-black uppercase tracking-[0.25em] hover:bg-white hover:text-black transition-all cursor-pointer"
        >
          Return to Theatre
        </button>
      </div>
    );
  }

  const workData: any = {
    id: `rec-${rec.id}`,
    title: rec.original.title,
    category: "RECOMMENDATION",
    stars: 0,
    isSaved: Boolean(rec.isSaved),
    isFramed: Boolean(rec.isFramed),
    artist: {
      id: rec.artist.id,
      stageName: rec.artist.stageName || rec.artist.name || "",
      userName: rec.artist.handle || rec.artist.stageName || "",
      profilePicture: rec.artist.profilePicture || "",
      favoritesCount: 0,
      spirit: Number(rec.artist.spirit) || 0,
    },
    originals: [
      {
        originalId: rec.original.id,
        title: rec.original.title,
        coverPoster: rec.original.coverImage,
      },
    ],
  };

  return (
    <ViewerFrame
      work={workData}
      showIdentityBlock={false}
      mediaMaxWidth="min(600px,calc(100vw-2rem))"
      mediaSlot={() => (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="w-full"
        >
          <RecommendationCard rec={rec} variant="modal" />
        </motion.div>
      )}
    />
  );
}
