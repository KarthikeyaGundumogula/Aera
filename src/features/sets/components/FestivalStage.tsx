import { useState, useEffect, memo } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, ArrowRight } from "lucide-react";
import { apiFetch, getSafeApiErrorMessage, showToast } from "@/lib/api";
import { PosterImage } from "../../../components/PosterImage";

/**
 * @fileoverview FestivalStage — Displays a horizontally scrollable list of
 *              currently 'LIVE' or 'UPCOMING' festivals within a set.
 *
 * @module features/sets/components/FestivalStage
 *
 * @why Provides a prominent, dynamic section to surface immediate and near-future
 *      events to set members, driving engagement with active content.
 *
 * @how Fetches all festivals from the API upon mount (`/festivals`). Filters results
 *      to include only statuses "LIVE" or "UPCOMING". Renders them in a responsive,
 *      snapping, horizontal scroll container, linking each card to its detail page.
 *
 * @connections Consumes PosterImage from ../../components/PosterImage,
 *      apiFetch from @/lib/api, and navigates using useNavigate.
 */
export const FestivalStage = memo(function FestivalStage() {
  const navigate = useNavigate();
  const [activeFestivals, setActiveFestivals] = useState<any[]>([]);

  useEffect(() => {
    apiFetch("/festivals")
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          const items = json.data ?? [];
          setActiveFestivals(
            items.filter((f: any) => f.status === "LIVE" || f.status === "UPCOMING")
          );
        } else {
          showToast(getSafeApiErrorMessage(res, "Failed to load festivals"), "error");
        }
      })
      .catch(() => {
        showToast("Network error while loading festivals", "error");
      });
  }, []);

  if (activeFestivals.length === 0) {
    return (
      <section
        className="w-full py-8 border-b border-white/[0.04] bg-surface-deep/50"
        aria-label="Live Festival Stage"
      >
        <div className="px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-xl bg-white/20" />
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">
              Festivals
            </span>
          </div>
          <span className="text-[9px] font-mono tracking-widest uppercase text-white/20">
            No Active Events
          </span>
        </div>
      </section>
    );
  }

  return (
    <section
      className="w-full pt-6 pb-8 border-b border-white/[0.02] bg-surface-deep"
      aria-label="Live Festival Stage"
    >
      <div className="px-6 flex items-center gap-3 mb-6">
        <div className="w-2 h-2 rounded-xl bg-red-500 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.8)]" />
        <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/90 drop-shadow-md">
          Festivals
        </span>
      </div>

      <div className="w-full overflow-x-auto no-scrollbar snap-x snap-mandatory flex gap-4 px-6 pb-4">
        {activeFestivals.map((festival: any) => {
          const accentColor = festival.accentColor || "#ef4444";

          return (
            <article
              key={festival.id}
              onClick={() => navigate(`/festivals/${festival.id}`)}
              className="group relative flex-none w-[85vw] md:w-[50vw] lg:w-[40vw] max-w-[600px] aspect-video snap-center cursor-pointer rounded-2xl overflow-hidden bg-surface-deep border border-white/5 hover:border-white/20 transition-all duration-500 shadow-2xl"
            >
              {/* Image & Overlay */}
              <PosterImage
                src={festival.coverImage}
                alt={festival.title}
                info={festival.status}
                className="absolute inset-0 w-full h-full object-cover object-top opacity-50 group-hover:scale-105 group-hover:opacity-70 transition-all duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-black/40 to-transparent pointer-events-none" />

              <div className="absolute inset-0 p-5 flex flex-col justify-end pointer-events-none">
                <div className="flex items-end justify-between">
                  <div className="pr-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Activity
                        className="w-3 h-3"
                        style={{ color: accentColor }}
                      />
                      <span className="text-[8px] font-black uppercase tracking-[0.3em] text-white/80">
                        {festival.setName || "Unknown Source"}
                      </span>
                    </div>
                    <h3 className="text-xl md:text-3xl font-black text-white uppercase tracking-tighter leading-[0.9] mb-2 drop-shadow-lg">
                      {festival.title}
                    </h3>
                    <p className="text-[10px] md:text-[11px] text-white/50 line-clamp-2 leading-relaxed font-medium">
                      {festival.description}
                    </p>
                  </div>

                  <button className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/10 shrink-0 group-hover:bg-white group-hover:text-black transition-all duration-300 pointer-events-auto">
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
});
