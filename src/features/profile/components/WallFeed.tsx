import React, { useMemo } from "react";
import { motion } from "motion/react";
import { WallPost } from "../../../types/wall";
import { WallPostCard, ArtistOverride } from "./WallPostCard";
import { EmptyState, EMPTY_PRESETS } from "../../../components/EmptyState";

interface WallFeedProps {
  posts: WallPost[];
  artistOverride?: ArtistOverride;
  themeGradient?: [string, string];
  onDelete?: (postId: string) => void;
  deletingPostId?: string | null;
}

/**
 * WallFeed — 2-column masonry feed of WallPostCards.
 */
export const WallFeed: React.FC<WallFeedProps> = ({
  posts,
  artistOverride,
  themeGradient,
  onDelete,
  deletingPostId,
}) => {
  const worksById = {};
  const originalsById = {};
  const recommendationsById = {};
  const ledgerById = {};

  if (posts.length === 0) {
    return (
      <div className="py-8 px-4">
        <EmptyState {...EMPTY_PRESETS.wall} />
      </div>
    );
  }

  return (
    <>
      {/* ── Responsive Layout: Twitter-like feed on mobile, multi-column Masonry on desktop ── */}
      <div className="flex flex-col gap-3 md:block md:columns-2 lg:columns-3 xl:columns-4 md:gap-5">
        {posts.map((post, index) => {
          const resolvedWork = post.pinnedWorkId ? (worksById as any)[post.pinnedWorkId] : undefined;
          const resolvedOriginal = post.pinnedOriginalId ? (originalsById as any)[post.pinnedOriginalId] : undefined;
          const resolvedRecommendation = post.pinnedRecommendationId
            ? (recommendationsById as any)[post.pinnedRecommendationId]
            : undefined;
          const resolvedLedgerEntry = post.ledgerEntryId ? (ledgerById as any)[post.ledgerEntryId] : undefined;

          // Only LEDGER_ENTRY posts span full width across both columns
          const isFullWidth = post.type === "LEDGER_ENTRY";

          return (
            <React.Fragment key={post.id}>
              {index > 0 && <div className="mx-8 md:hidden h-px bg-white/[0.08]" />}
              <motion.div
                className={`break-inside-avoid md:mb-5 ${
                  isFullWidth ? "md:column-span-all" : ""
                }`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.22,
                  ease: [0.23, 1, 0.32, 1],
                  delay: index * 0.04,
                }}
              >
                <WallPostCard
                  post={post}
                  artistOverride={artistOverride}
                  resolvedWork={resolvedWork}
                  resolvedOriginal={resolvedOriginal}
                  resolvedRecommendation={resolvedRecommendation}
                  resolvedLedgerEntry={resolvedLedgerEntry}
                  themeGradient={themeGradient}
                  onDelete={onDelete}
                  isDeleting={deletingPostId === post.id}
                />
            </motion.div>
            </React.Fragment>
          );
        })}
      </div>
    </>
  );
};
