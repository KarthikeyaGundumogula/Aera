import { useState, useEffect, useMemo, useRef } from "react";
import { motion } from "motion/react";
import {
  Trophy,
  MessageSquare,
  ChevronRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { MobileTopHeader } from "../navigation/MobileTopHeader";
import { DesktopHeader } from "../navigation/DesktopHeader";
import { SEOHead } from "../../components/SEOHead";
import { RecommendationsSection } from "./components/RecommendationsSection";
import { DiscussionsSection } from "./components/DiscussionsSection";
import { YoutubeReleasesSection } from "./components/YoutubeReleasesSection";
import { TopOriginalsSection } from "./components/TopOriginalsSection";
import { ArtistRecommendationsSection } from "./components/ArtistRecommendationsSection";
import { DailiesSection } from "./components/DailiesSection";
import { FestivalsSection } from "./components/FestivalsSection";
import { SectionHeader } from "../../components/SectionHeader";
import { EmptyState } from "../../components/EmptyState";
import { apiFetch, getSafeApiErrorMessage, showToast } from "@/lib/api";
import type { Festival, DiscussionItem } from "@/types";

export default function HallPage() {
  const navigate = useNavigate();

  const festivalsRef = useRef<HTMLElement>(null);

  // ── Festivals ─────────────────────────────────────────────────────────────
  const [memberFestivals, setMemberFestivals] = useState<Festival[]>([]);

  useEffect(() => {
    apiFetch("/festivals")
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          setMemberFestivals(json.data ?? []);
        } else {
          showToast(getSafeApiErrorMessage(res, "Failed to load festivals"), "error");
        }
      })
      .catch(() => {
        showToast("Unable to load festivals. Check your connection.", "error");
      });
  }, []);

  // ── Discussions ───────────────────────────────────────────────────────────
  const [memberDiscussions, setMemberDiscussions] = useState<DiscussionItem[]>([]);

  useEffect(() => {
    apiFetch("/thoughts")
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          setMemberDiscussions(json.data ?? []);
        } else {
          showToast(getSafeApiErrorMessage(res, "Failed to load discussions"), "error");
        }
      })
      .catch(() => {
        showToast("Unable to load discussions. Check your connection.", "error");
      });
  }, []);

  return (
    <div className="min-h-screen bg-surface-deep text-white pb-28">
      <SEOHead title="The Hall" description="Step into curated cinema dispatches, festival showcases, and artist walls on Framehouse." />
      <MobileTopHeader />
      <DesktopHeader />

      <main className="pt-20 md:pt-24">
        {/* ══════════════════════════════════════════════════════
            DAILIES — NETWORK SIGNALS (OPEN ON TAP)
        ══════════════════════════════════════════════════════ */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mb-8"
        >
          <DailiesSection />
        </motion.section>

        {/* ══════════════════════════════════════════════════════
            NEW SCENE — TALK OF THE WEEK ORIGINALS
        ══════════════════════════════════════════════════════ */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mb-6"
        >
          <TopOriginalsSection />
        </motion.section>

        {/* ══════════════════════════════════════════════════════
            ARTIST RECOMMENDATIONS
        ══════════════════════════════════════════════════════ */}
        <motion.section
          id="section-recommendations"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mb-6 scroll-mt-24"
        >
          <ArtistRecommendationsSection />
        </motion.section>


        {/* ══════════════════════════════════════════════════════
            SCENE 1 — FESTIVALS IN YOUR SETS
        ══════════════════════════════════════════════════════ */}
        <motion.section
          ref={festivalsRef}
          id="section-festivals"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mb-6 scroll-mt-24"
        >
          <div className="px-6 md:px-12 mb-5 flex items-center justify-between">
            <SectionHeader
              icon={Trophy}
              title="Festivals"
              containerClassName="opacity-100"
            />
            <button
              onClick={() => navigate("/sets")}
              className="min-h-[44px] flex items-center gap-1 px-1 text-[9px] font-black uppercase tracking-widest text-white/25 hover:text-white/60 transition-colors touch-target-44 cursor-pointer"
            >
              All Sets <ChevronRight className="w-3 h-3" />
            </button>
          </div>
          {memberFestivals.length > 0 ? (
            <FestivalsSection festivals={memberFestivals} />
          ) : (
            <div className="px-6 md:px-12">
              <EmptyState
                icon={Trophy}
                title="No Member Set Festivals"
                description="Join or create a Set to follow upcoming film showcases and festival competitions."
                badge="NO FESTIVALS"
                actionLabel="Explore Sets"
                onAction={() => navigate("/sets")}
                variant="compact"
              />
            </div>
          )}
        </motion.section>

        {/* ══════════════════════════════════════════════════════
            SCENE 2 — THIS WEEK'S RECOMMENDATIONS
        ══════════════════════════════════════════════════════ */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mb-6"
        >
          <RecommendationsSection />
        </motion.section>

        {/* ══════════════════════════════════════════════════════
            SCENE 3 — DISCUSSIONS IN YOUR SETS
        ══════════════════════════════════════════════════════ */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mb-6"
        >
          <SectionHeader
            icon={MessageSquare}
            title="Discussions"
            containerClassName="px-6 md:px-12 mb-5 opacity-100"
          />
          {memberDiscussions.length > 0 ? (
            <DiscussionsSection thoughts={memberDiscussions} />
          ) : (
            <div className="px-6 md:px-12">
              <EmptyState
                icon={MessageSquare}
                title="No Active Set Discussions"
                description="There are no ongoing dispatches or thoughts in your active Sets."
                badge="NO DISCUSSIONS"
                actionLabel="Discover Sets"
                onAction={() => navigate("/sets")}
                variant="compact"
              />
            </div>
          )}
        </motion.section>



        {/* ══════════════════════════════════════════════════════
            SCENE 5 — TOP RELEASES THIS WEEK
        ══════════════════════════════════════════════════════ */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mb-6"
        >
          <YoutubeReleasesSection />
        </motion.section>
      </main>
    </div>
  );
}
