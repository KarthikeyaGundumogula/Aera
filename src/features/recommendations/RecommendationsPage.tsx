import { useState, useEffect, useMemo } from "react";
import { MobileTopHeader } from "../navigation/MobileTopHeader";
import { DesktopHeader } from "../navigation/DesktopHeader";
import { FeedRecommendationCard } from "../../components/FeedRecommendationCard";
import { FeedContext } from "../../context/FeedContext";
import { TheatreItem } from "../../types";
import { apiFetch, getSafeApiErrorMessage } from "@/lib/api";
import type { Recommendation } from "@/types/recommendations";

export function RecommendationsPage() {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setLoadError(null);
    apiFetch("/library/recommendations")
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          setRecommendations(json.data ?? []);
        } else {
          setLoadError(getSafeApiErrorMessage(res, "Failed to load recommendations."));
        }
      })
      .catch(() => {
        setLoadError("Unable to reach server. Please try again.");
      });
  }, []);

  const feedContextItems = useMemo(() => {
    return recommendations.map((rec) => ({
      id: `rec-${rec.id}`,
      category: "Recommendation",
      recId: rec.id,
      image: rec.original.coverImage,
      title: rec.original.title,
      artist: rec.artist.stageName,
      artistId: rec.artist.id,
      artistAvatar: rec.artist.profilePicture,
      originalIds: [rec.original.id],
    } as TheatreItem));
  }, [recommendations]);

  return (
    <div className="min-h-screen bg-surface-deep text-white pb-28">
      <MobileTopHeader />
      <DesktopHeader />

      <main className="pt-[61px] md:pt-[72px]">
        {/* Grid Layout for Desktop, List for Mobile */}
        <section className="w-full max-w-[2000px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-0 md:gap-4 lg:gap-5 px-0 md:px-4 lg:px-6 pb-4 lg:pb-8 pt-0 md:pt-3 lg:pt-4">
          <FeedContext.Provider value={feedContextItems}>
            {recommendations.map((rec, idx: number) => (
              <div 
                key={rec.id} 
                className={`w-full px-4 md:px-4 py-3 md:py-4 ${
                  idx !== recommendations.length - 1 ? "border-b border-white/[0.08] md:border-transparent" : "md:border-transparent"
                } md:border md:border-white/10 md:rounded-2xl md:bg-[#0A0A0A]/50 md:shadow-lg`}
              >
                <div className="w-full max-w-2xl mx-auto md:max-w-none relative z-10">
                  <FeedRecommendationCard rec={rec} />
                </div>
              </div>
            ))}
          </FeedContext.Provider>

          {recommendations.length === 0 && (
             <div className="text-center py-20 col-span-full">
               <p className={`text-[11px] font-mono uppercase tracking-widest ${loadError ? "text-red-400" : "text-white/40"}`}>
                 {loadError || "No recommendations available"}
               </p>
             </div>
          )}
        </section>
      </main>
    </div>
  );
}
