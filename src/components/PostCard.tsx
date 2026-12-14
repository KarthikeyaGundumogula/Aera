import React, { memo, useState, useEffect } from "react";
import { apiFetch, getSafeApiErrorMessage, isAuthGuardBlocked, showToast } from "@/lib/api";
import { motion } from "motion/react";
import { Camera, Bookmark, Heart, Play, Trash2 } from "lucide-react";
import { WallPost } from "../types/wall";
import { TheatreItem } from "../types/theatre";
import type { Recommendation } from "../types/recommendations";
import { FeedRecommendationCard } from "./FeedRecommendationCard";
import { Original } from "../types/originals";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { ReactionAction } from "./actions/ReactionAction";
import { GifAction } from "./actions/GifAction";
import { EntityGifsDrawer } from "./gifs/EntityGifsDrawer";
import { ReactionId } from "../types/reactions";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useWorkNavigation } from "../hooks/useWorkNavigation";
import { ShareAction } from "./actions/ShareAction";
import type { LedgerItem } from "../types/ledger";
import { LedgerWallCard } from "../features/profile/components/LedgerWallCard";
import { SpiritIcon } from "./icons/AppIcons";
import { EmbeddedWorkBox } from "./EmbeddedWorkBox";

import { formatRelativeTime } from "@/utils/time";
import { formatStat } from "../utils/number";
import { resolveMediaUrl } from "@/utils/media";

export interface ArtistOverride {
  id?: string;
  name?: string;
  image?: string;
  handle?: string;
  followersCount?: number;
  spirit?: number | string;
  favoritesCount?: string | number;
}

// ─── Shared Layout Container ──────────────────────────────────────────────────

interface CardLayoutProps {
  artistName: string;
  artistImage: string;
  postedAt: string;
  postId: string;
  artistId: string;
  artistHandle?: string;
  artistSpirit?: number;
  artistFavoritesCount?: number;
  artistOverride?: ArtistOverride;
  text?: string;
  quoteHeader?: string;
  themeGradient?: [string, string];
  hideReactions?: boolean;
  totalReactions?: number;
  totalGifs?: number;
  initialReaction?: ReactionId | null;
  isSaved?: boolean;
  onToggleSave?: () => void;
  onDelete?: (postId: string) => void;
  isDeleting?: boolean;
  children?: React.ReactNode;
}

const CardLayout: React.FC<CardLayoutProps> = ({
  artistName,
  artistImage,
  postedAt,
  postId,
  artistId,
  artistHandle,
  artistSpirit,
  artistFavoritesCount,
  artistOverride,
  text,
  quoteHeader,
  themeGradient,
  hideReactions = false,
  totalReactions,
  totalGifs,
  initialReaction,
  isSaved: externalSaved,
  onToggleSave,
  onDelete,
  isDeleting,
  children,
}) => {
  const [activeReaction, setActiveReaction] = useState<ReactionId | null>(initialReaction ?? null);
  const [reactionsCount, setReactionsCount] = useState<number>(totalReactions ?? 0);
  const [internalSaved, setInternalSaved] = useState<boolean>(externalSaved ?? false);
  const [isGifsOpen, setIsGifsOpen] = useState(false);
  const [gifsDelta, setGifsDelta] = useState(0);
  const [syncedGifsBase, setSyncedGifsBase] = useState<number | null>(null);
  const navigate = useNavigate();
  const { currentArtist } = useAuth();

  const saved = onToggleSave && externalSaved !== undefined ? externalSaved : internalSaved;
  const isRealWallPost =
    Boolean(postId) &&
    !postId.startsWith("saved-work-") &&
    !postId.startsWith("post-work-");
  const effectiveTotalGifs = Math.max(0, (syncedGifsBase ?? totalGifs ?? 0) + gifsDelta);

  useEffect(() => {
    setActiveReaction(initialReaction ?? null);
    setReactionsCount(totalReactions ?? 0);
  }, [postId, initialReaction, totalReactions]);

  useEffect(() => {
    setGifsDelta(0);
    setSyncedGifsBase(null);
  }, [postId, totalGifs]);

  useEffect(() => {
    setIsGifsOpen(false);
  }, [postId]);

  useEffect(() => {
    if (externalSaved !== undefined) {
      setInternalSaved(externalSaved);
    }
  }, [postId, externalSaved]);

  const handleReact = async (reactionId: ReactionId | null) => {
    if (!currentArtist) {
      navigate("/profile/login");
      return;
    }

    const prevReaction = activeReaction;
    const prevCount = reactionsCount;
    setActiveReaction(reactionId);

    let diff = 0;
    if (!prevReaction && reactionId) diff = 1;
    if (prevReaction && !reactionId) diff = -1;
    setReactionsCount(Math.max(0, prevCount + diff));

    if (postId) {
      try {
        const res = reactionId
          ? await apiFetch("/artists/add_reaction", {
              method: "POST",
              body: JSON.stringify({
                wall_post_id: postId,
                reaction: reactionId,
              }),
            })
          : await apiFetch("/artists/remove_reaction", {
              method: "POST",
              body: JSON.stringify({
                wall_post_id: postId,
                reaction: prevReaction || "🔥",
              }),
            });
        if (!res.ok) {
          setActiveReaction(prevReaction);
          setReactionsCount(prevCount);
          if (!isAuthGuardBlocked(res)) {
            showToast(getSafeApiErrorMessage(res, "Failed to update reaction"), "error");
          }
        }
      } catch {
        setActiveReaction(prevReaction);
        setReactionsCount(prevCount);
        showToast("Network error while updating reaction", "error");
      }
    }
  };

  const followersCount =
    artistOverride?.followersCount ??
    (artistOverride?.favoritesCount
      ? typeof artistOverride.favoritesCount === "number"
        ? artistOverride.favoritesCount
        : parseInt(String(artistOverride.favoritesCount).replace(/,/g, ""), 10) || 0
      : undefined) ??
    artistFavoritesCount ??
    0;

  const spiritCount =
    artistOverride?.spirit !== undefined
      ? String(artistOverride.spirit)
      : artistSpirit !== undefined
      ? String(artistSpirit)
      : "0";

  const displayHandle =
    artistHandle ||
    artistOverride?.handle ||
    `//${artistName.toUpperCase().replace(/\s+/g, "_")}`;

  const handleSaveToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentArtist) {
      navigate("/profile/login");
      return;
    }
    if (onToggleSave) {
      onToggleSave();
      return;
    }
    const nextSaved = !saved;
    setInternalSaved(nextSaved);
    if (postId) {
      try {
        const endpoint = nextSaved ? "/artists/save_wall_post" : "/artists/unsave_wall_post";
        const method = nextSaved ? "POST" : "DELETE";
        const res = await apiFetch(endpoint, {
          method,
          body: JSON.stringify(postId),
        });
        if (res.ok) {
          showToast(nextSaved ? "Saved post" : "Removed from saved", "success");
        } else {
          setInternalSaved(!nextSaved);
          if (!isAuthGuardBlocked(res)) {
            showToast(getSafeApiErrorMessage(res, "Failed to update saved state"), "error");
          }
        }
      } catch {
        setInternalSaved(!nextSaved);
        showToast("Network error while saving post", "error");
      }
    }
  };

  return (
    <div className="flex flex-col px-4 pt-4 pb-4 gap-3">
      {/* Header: Avatar + Name/Handle/Metrics (Left) & Timing (Right) */}
      <div className="flex items-start justify-between gap-3 w-full">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={resolveMediaUrl(artistImage, "w185")}
            alt={artistName}
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/profile/${artistId}`);
            }}
            className="w-10 h-10 rounded-xl object-cover object-top border border-white/10 shadow-sm shrink-0 cursor-pointer hover:border-amber-500/50 transition-colors"
          />
          <div className="flex flex-col justify-center min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/profile/${artistId}`);
                }}
                className="text-[11px] font-black uppercase tracking-[0.15em] text-white/90 truncate leading-tight cursor-pointer hover:text-white transition-colors"
              >
                {artistName}
              </span>
              <span className="text-[9px] font-mono text-white/40 truncate">
                {displayHandle}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-white/40 mt-1 leading-tight">
              <span className="flex items-center gap-1">
                <Heart className="w-3 h-3 text-white/40" />
                {formatStat(followersCount)}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <SpiritIcon className="w-3 h-3 text-white/70" />
                {spiritCount}
              </span>
            </div>
          </div>
        </div>

        {/* Timing on top right corner */}
        <div className="flex items-center gap-2 shrink-0 pt-0.5">
          <span className="text-[9px] font-black uppercase tracking-[0.15em] text-white/30">
            {formatRelativeTime(postedAt)}
          </span>
          {onDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(postId);
              }}
              disabled={isDeleting}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center -mr-2 rounded-lg bg-white/5 hover:bg-red-500/10 border border-white/5 hover:border-red-500/30 text-white/40 hover:text-red-400 transition-all hover:scale-105 active:scale-95 cursor-pointer disabled:opacity-40 touch-target-44"
              title="Delete post"
              aria-label="Delete post"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-col w-full min-w-0">
        {/* Main Post Text / Quote (only rendered if non-empty text/line exists) */}
        {text && text.trim().length > 0 && (
          <div
            className={children ? "mb-3 relative pl-3.5 py-0.5" : ""}
            style={
              children
                ? {
                    borderLeft: `2px solid ${
                      themeGradient ? themeGradient[0] : "#F59E0B"
                    }`,
                  }
                : {}
            }
          >
            {quoteHeader && (
              <div className="flex items-center gap-1.5 opacity-80 mb-1">
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-white/50">
                  {quoteHeader}
                </span>
              </div>
            )}
            <p
              className={`text-[15px] leading-[1.55] text-white/85 whitespace-pre-wrap break-words ${
                children ? "italic" : "font-normal"
              }`}
            >
              {children ? `"${text.trim()}"` : text.trim()}
            </p>
          </div>
        )}

        {/* Attached Media */}
        {children && <div className="mt-3 w-full">{children}</div>}

        {/* Action Row: Reaction + Save + GIFs + Share (Wall Posts ONLY) */}
        {!hideReactions && (
          <div className="flex items-center gap-2 mt-4 mb-1 w-full">
            <div className="flex-1 min-w-0">
              <ReactionAction
                activeReaction={activeReaction}
                onReact={handleReact}
                count={reactionsCount}
                variant="comment-bar"
              />
            </div>

            {isRealWallPost && (
              <GifAction
                isActive={isGifsOpen}
                onClick={() => setIsGifsOpen((prev) => !prev)}
                count={formatStat(effectiveTotalGifs)}
                variant="wall"
              />
            )}

            <button
              onClick={handleSaveToggle}
              className={`h-11 px-3 rounded-2xl border text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all shrink-0 active:scale-95 ${
                saved
                  ? "bg-amber-500/15 border-amber-500/30 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)]"
                  : "bg-white/[0.03] border-white/10 text-white/70 hover:text-white hover:bg-white/[0.06]"
              }`}
              aria-label={saved ? "Unsave post" : "Save post"}
            >
              <Bookmark className="w-3.5 h-3.5" fill={saved ? "currentColor" : "none"} />
              <span className="hidden sm:inline">{saved ? "Saved" : "Save"}</span>
            </button>

            <ShareAction
              title={`${artistName} on Aera`}
              text={`See this post by ${artistName}`}
              url={`${window.location.origin}/wall/${artistId}/${postId}`}
              variant="button"
            />
          </div>
        )}
      </div>

      {isRealWallPost && !hideReactions && (
        <EntityGifsDrawer
          isOpen={isGifsOpen}
          onClose={() => setIsGifsOpen(false)}
          entityType="wall_post"
          entityId={postId}
          entityTitle={text?.trim() ? text.trim() : `${artistName}'s Wall Post`}
          ownerProfileId={artistId}
          totalGifs={effectiveTotalGifs}
          onTotalGifsDelta={(delta) => setGifsDelta((prev) => prev + delta)}
          onTotalGifsSync={(count) => {
            setSyncedGifsBase(count);
            setGifsDelta(0);
          }}
        />
      )}
    </div>
  );
};

// ─── 1. Pure Line Variant ─────────────────────────────────────────────────────

interface LineVariantProps {
  text: string;
  artistName: string;
  artistImage: string;
  postedAt: string;
  postId: string;
  artistId: string;
  artistHandle?: string;
  artistSpirit?: number;
  artistFavoritesCount?: number;
  artistOverride?: ArtistOverride;
  themeGradient?: [string, string];
  totalReactions?: number;
  totalGifs?: number;
  initialReaction?: ReactionId | null;
  isSaved?: boolean;
  onToggleSave?: () => void;
  onDelete?: (postId: string) => void;
  isDeleting?: boolean;
}

const LineVariant: React.FC<LineVariantProps> = ({
  text,
  artistName,
  artistImage,
  postedAt,
  postId,
  artistId,
  artistHandle,
  artistSpirit,
  artistFavoritesCount,
  artistOverride,
  themeGradient,
  totalReactions,
  totalGifs,
  initialReaction,
  isSaved,
  onToggleSave,
  onDelete,
  isDeleting,
}) => (
  <CardLayout
    artistName={artistName}
    artistImage={artistImage}
    postedAt={postedAt}
    postId={postId}
    artistId={artistId}
    artistHandle={artistHandle}
    artistSpirit={artistSpirit}
    artistFavoritesCount={artistFavoritesCount}
    artistOverride={artistOverride}
    text={text}
    themeGradient={themeGradient}
    totalReactions={totalReactions}
    totalGifs={totalGifs}
    initialReaction={initialReaction}
    isSaved={isSaved}
    onToggleSave={onToggleSave}
    onDelete={onDelete}
    isDeleting={isDeleting}
  />
);

// ─── 2. Frame Media Preview ───────────────────────────────────────────────────

interface FrameMediaPreviewProps {
  image?: string;
  title?: string;
  resolvedWork?: TheatreItem;
  resolvedOriginal?: Original;
  isOriginal?: boolean;
  themeGradient?: [string, string];
  pinnedWorkId?: string;
  pinnedOriginalId?: string;
  hideReactions?: boolean;
  hideFrameBadge?: boolean;
  hideCameraPin?: boolean;
  postType?: string;
}

const FrameMediaPreview: React.FC<FrameMediaPreviewProps> = ({
  image,
  title,
  resolvedWork,
  resolvedOriginal,
  isOriginal = false,
  pinnedWorkId,
  pinnedOriginalId,
  hideReactions = false,
  hideFrameBadge,
  hideCameraPin = false,
  postType,
}) => {
  const navigate = useNavigate();
  const shouldHideFrame = hideFrameBadge ?? hideCameraPin;

  if (resolvedWork || (!isOriginal && pinnedWorkId)) {
    return (
      <div className="w-full">
        <EmbeddedWorkBox
          work={resolvedWork}
          workId={pinnedWorkId}
          variant="default"
          showFrameBadge={postType === "PIN_WORK" && !hideReactions && !shouldHideFrame}
        />
      </div>
    );
  }

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (resolvedOriginal) {
      navigate(`/originals/${resolvedOriginal.id}`);
    } else if (pinnedOriginalId) {
      navigate(`/originals/${pinnedOriginalId}`);
    }
  };

  const displayImage = image || resolvedOriginal?.coverImage;
  const displayTitle = title || resolvedOriginal?.title;

  return (
    <div
      onClick={handleClick}
      className="relative w-full aspect-[16/9] rounded-2xl overflow-hidden bg-[#0a0a0a] border border-white/10 cursor-pointer group/frame hover:opacity-95 transition-opacity"
    >
      {displayImage ? (
        <img
          src={resolveMediaUrl(displayImage, "w500")}
          alt={displayTitle ?? "Framed item"}
          className="w-full h-full object-cover object-center group-hover/frame:scale-[1.01] transition-transform duration-300"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-48 bg-white/5 flex items-center justify-center">
          <span className="text-[10px] font-black uppercase tracking-widest text-white/20">
            Original
          </span>
        </div>
      )}

      {/* Cinematic gradient overlay */}
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />

      {/* Frame badge — top-left */}
      {!hideReactions && (
        <div className="absolute top-3 left-3 z-20 w-7 h-7 rounded-xl bg-black/60 backdrop-blur-md border border-white/15 shadow-md flex items-center justify-center">
          <Camera size={12} className="text-amber-500 fill-amber-500 [&>circle]:fill-black" aria-hidden="true" />
        </div>
      )}

      {/* Category chip for Originals */}
      <div className="absolute top-3 right-3 z-10 px-2 py-1 rounded bg-black/60 backdrop-blur-md border border-white/10">
        <span className="text-[8px] font-black uppercase tracking-widest text-white/70">
          Original
        </span>
      </div>

      {/* Work Title overlay at bottom-left */}
      {displayTitle && (
        <div className="absolute bottom-3 left-4 right-4 z-10">
          <span className="text-[12px] sm:text-[13px] font-black uppercase tracking-[0.15em] text-white truncate block drop-shadow-md">
            {displayTitle}
          </span>
        </div>
      )}
    </div>
  );
};

// ─── 3. Frame Variant (Work or Original) ──────────────────────────────────────

interface FrameVariantProps {
  image?: string;
  pinnedTitle?: string;
  text?: string;
  artistName: string;
  artistImage: string;
  postedAt: string;
  postId: string;
  artistId: string;
  artistHandle?: string;
  artistSpirit?: number;
  artistFavoritesCount?: number;
  artistOverride?: ArtistOverride;
  resolvedWork?: TheatreItem;
  resolvedOriginal?: Original;
  isOriginal?: boolean;
  themeGradient?: [string, string];
  pinnedWorkId?: string;
  pinnedOriginalId?: string;
  hideReactions?: boolean;
  hideFrameBadge?: boolean;
  hideCameraPin?: boolean;
  totalReactions?: number;
  totalGifs?: number;
  initialReaction?: ReactionId | null;
  isSaved?: boolean;
  onToggleSave?: () => void;
  onDelete?: (postId: string) => void;
  isDeleting?: boolean;
}

const FrameVariant: React.FC<FrameVariantProps> = ({
  image,
  pinnedTitle,
  text,
  artistName,
  artistImage,
  postedAt,
  postId,
  artistId,
  artistHandle,
  artistSpirit,
  artistFavoritesCount,
  artistOverride,
  resolvedWork,
  resolvedOriginal,
  isOriginal = false,
  themeGradient,
  pinnedWorkId,
  pinnedOriginalId,
  hideReactions,
  hideFrameBadge,
  hideCameraPin,
  totalReactions,
  totalGifs,
  initialReaction,
  isSaved,
  onToggleSave,
  onDelete,
  isDeleting,
}) => (
  <CardLayout
    artistName={artistName}
    artistImage={artistImage}
    postedAt={postedAt}
    postId={postId}
    artistId={artistId}
    artistHandle={artistHandle}
    artistSpirit={artistSpirit}
    artistFavoritesCount={artistFavoritesCount}
    artistOverride={artistOverride}
    text={text}
    themeGradient={themeGradient}
    hideReactions={hideReactions}
    totalReactions={totalReactions}
    totalGifs={totalGifs}
    initialReaction={initialReaction}
    isSaved={isSaved}
    onToggleSave={onToggleSave}
    onDelete={onDelete}
    isDeleting={isDeleting}
  >
    <FrameMediaPreview
      image={image}
      title={pinnedTitle}
      resolvedWork={resolvedWork}
      resolvedOriginal={resolvedOriginal}
      isOriginal={isOriginal}
      themeGradient={themeGradient}
      pinnedWorkId={pinnedWorkId}
      pinnedOriginalId={pinnedOriginalId}
      hideReactions={hideReactions}
      hideFrameBadge={hideFrameBadge ?? hideCameraPin}
      postType={isOriginal ? "PIN_ORIGINAL" : "PIN_WORK"}
    />
  </CardLayout>
);

const PinVariant = FrameVariant;

// ─── 4. Recommendation Variant ────────────────────────────────────────────────

interface RecommendationVariantProps {
  rec: Recommendation;
  text?: string;
  artistName: string;
  artistImage: string;
  postedAt: string;
  postId: string;
  artistId: string;
  artistHandle?: string;
  artistSpirit?: number;
  artistFavoritesCount?: number;
  artistOverride?: ArtistOverride;
  themeGradient?: [string, string];
  totalReactions?: number;
  totalGifs?: number;
  initialReaction?: ReactionId | null;
  isSaved?: boolean;
  onToggleSave?: () => void;
  onDelete?: (postId: string) => void;
  isDeleting?: boolean;
}

const RecommendationVariant: React.FC<RecommendationVariantProps> = ({
  rec,
  text,
  artistName,
  artistImage,
  postedAt,
  postId,
  artistId,
  artistHandle,
  artistSpirit,
  artistFavoritesCount,
  artistOverride,
  themeGradient,
  totalReactions,
  totalGifs,
  initialReaction,
  isSaved,
  onToggleSave,
  onDelete,
  isDeleting,
}) => {
  return (
    <CardLayout
      artistName={artistName}
      artistImage={artistImage}
      postedAt={postedAt}
      postId={postId}
      artistId={artistId}
      artistHandle={artistHandle}
      artistSpirit={artistSpirit}
      artistFavoritesCount={artistFavoritesCount}
      artistOverride={artistOverride}
      themeGradient={themeGradient}
      totalReactions={totalReactions}
      totalGifs={totalGifs}
      initialReaction={initialReaction}
      isSaved={isSaved}
      onToggleSave={onToggleSave}
      onDelete={onDelete}
      isDeleting={isDeleting}
    >
      {text && (
        <div
          className="relative pl-3.5 py-0.5 mb-3"
          style={{ borderLeft: `2px solid ${themeGradient ? themeGradient[0] : "#F59E0B"}` }}
        >
          <p className="text-[15px] leading-[1.55] text-white/85 italic">
            "{text}"
          </p>
        </div>
      )}

      <div className="pointer-events-auto bg-[#0d0d0d] rounded-xl border border-white/5 shadow-sm overflow-hidden mb-3">
        <FeedRecommendationCard rec={rec} variant="wall-embed" />
      </div>
    </CardLayout>
  );
};

// ─── Root Shared Component: PostCard ──────────────────────────────────────────

export interface PostCardProps {
  post: WallPost;
  artistOverride?: ArtistOverride;
  resolvedWork?: TheatreItem;
  resolvedOriginal?: Original;
  resolvedRecommendation?: Recommendation;
  resolvedLedgerEntry?: LedgerItem;
  themeGradient?: [string, string];
  className?: string;
  hideReactions?: boolean;
  hideFrameBadge?: boolean;
  hideCameraPin?: boolean;
  isSaved?: boolean;
  onToggleSave?: () => void;
  onDelete?: (postId: string) => void;
  isDeleting?: boolean;
  onClick?: () => void;
}

export const PostCard = memo<PostCardProps>(
  ({
    post,
    artistOverride,
    resolvedWork,
    resolvedOriginal,
    resolvedRecommendation,
    resolvedLedgerEntry,
    themeGradient,
    className,
    hideReactions,
    hideFrameBadge,
    hideCameraPin,
    isSaved,
    onToggleSave,
    onDelete,
    isDeleting,
    onClick,
  }) => {
    const shouldHideFrame = hideFrameBadge ?? hideCameraPin;
    const isMobile = useMediaQuery();

    const artistName = artistOverride?.name || post.artistName || "Artist";
    const artistImage = artistOverride?.image || post.artistImage || "";
    const artistId = artistOverride?.id || post.artistId || "";
    const artistHandle = artistOverride?.handle || post.artistHandle;
    const artistSpirit = post.artistSpirit ?? post.framedRecommendation?.authorSpirit;
    const artistFavoritesCount = post.artistFavoritesCount;

    const effectiveWork =
      resolvedWork ||
      (post.framedWork
        ? ({
            id: post.framedWork.id,
            title: post.framedWork.title,
            category: (post.framedWork as any).workType || (post.framedWork as any).category,
            image: post.framedWork.thumbnail,
          } as any)
        : undefined);

    const effectiveOriginal =
      resolvedOriginal ||
      (post.framedOriginal
        ? ({
            id: post.framedOriginal.id,
            title: post.framedOriginal.title,
            coverImage: post.framedOriginal?.coverImage,
          } as any)
        : undefined);

    const effectiveRecommendation =
      resolvedRecommendation ||
      (post.framedRecommendation
        ? ({
            id: post.framedRecommendation.id,
            notes: post.framedRecommendation.notes,
            title: post.framedRecommendation.originalTitle,
            coverImage: post.framedRecommendation?.coverImage,
            surgeScore: post.framedRecommendation.surgeScore,
            score: post.framedRecommendation.score,
            director: post.framedRecommendation.director,
            cast: post.framedRecommendation.cast,
            postedAt: post.postedAt || post.framedRecommendation.createdAt,
            ledgerEntryId: post.framedRecommendation.ledgerEntryId,
            original: {
              id: post.framedRecommendation.originalId || "",
              title: post.framedRecommendation.originalTitle || "",
              coverImage: post.framedRecommendation.coverImage || "",
              director: post.framedRecommendation.director,
              stars: post.framedRecommendation.cast,
            },
            artist: {
              id: post.framedRecommendation.authorId || post.artistId || "",
              name: post.framedRecommendation.authorName || post.artistName || "",
              stageName: post.framedRecommendation.authorName || post.artistName || "",
              handle: post.framedRecommendation.authorHandle || "",
              profilePicture: post.framedRecommendation.authorAvatar || post.artistImage || "",
              spirit: post.framedRecommendation.authorSpirit || 0,
              works: post.framedRecommendation.authorWorksCount || 0,
            },
            author: post.framedRecommendation.authorName
              ? {
                  id: post.framedRecommendation.authorId,
                  name: post.framedRecommendation.authorName,
                  handle: post.framedRecommendation.authorHandle,
                  avatar: post.framedRecommendation.authorAvatar,
                  spirit: post.framedRecommendation.authorSpirit,
                  worksCount: post.framedRecommendation.authorWorksCount,
                }
              : undefined,
          } as any)
        : undefined);

    const pinnedImage: string | undefined =
      effectiveWork?.image ||
      (post.type === "PIN_ORIGINAL" ? effectiveOriginal?.coverImage : undefined);

    const pinnedTitle: string | undefined =
      effectiveWork?.title ||
      (post.type === "PIN_ORIGINAL" ? effectiveOriginal?.title : undefined);

    const postSaved = isSaved !== undefined ? isSaved : post.isSaved;
    const postReaction = (post.userReaction as ReactionId) || null;
    const postTotalReactions = post.totalReactions ?? 0;
    const postTotalGifs = post.totalGifs ?? 0;

    const cardContent = (
      <>
        {post.type === "LEDGER_ENTRY" && resolvedLedgerEntry && (
          <LedgerWallCard
            post={post}
            entry={resolvedLedgerEntry}
            onClick={onClick}
          />
        )}
        {post.type === "LINE" && (
          <LineVariant
            text={post.text!}
            artistName={artistName}
            artistImage={artistImage}
            postedAt={post.postedAt}
            postId={post.id}
            artistId={artistId}
            artistHandle={artistHandle}
            artistSpirit={artistSpirit}
            artistFavoritesCount={artistFavoritesCount}
            artistOverride={artistOverride}
            themeGradient={themeGradient}
            totalReactions={postTotalReactions}
            totalGifs={postTotalGifs}
            initialReaction={postReaction}
            isSaved={postSaved}
            onToggleSave={onToggleSave}
            onDelete={onDelete}
            isDeleting={isDeleting}
          />
        )}
        {(post.type === "PIN_WORK" || post.type === "PIN_ORIGINAL" || Boolean(effectiveWork)) &&
          post.type !== "RECOMMENDATION" &&
          post.type !== "LINE" &&
          post.type !== "LEDGER_ENTRY" && (
            <FrameVariant
              image={pinnedImage}
              pinnedTitle={pinnedTitle}
              text={post.text}
              artistName={artistName}
              artistImage={artistImage}
              postedAt={post.postedAt}
              postId={post.id}
              artistId={artistId}
              artistHandle={artistHandle}
              artistSpirit={artistSpirit}
              artistFavoritesCount={artistFavoritesCount}
              artistOverride={artistOverride}
              resolvedWork={effectiveWork}
              resolvedOriginal={resolvedOriginal}
              isOriginal={post.type === "PIN_ORIGINAL"}
              themeGradient={themeGradient}
              pinnedWorkId={post.pinnedWorkId}
              pinnedOriginalId={post.pinnedOriginalId}
              hideReactions={hideReactions}
              hideFrameBadge={shouldHideFrame}
              totalReactions={postTotalReactions}
              totalGifs={postTotalGifs}
              initialReaction={postReaction}
              isSaved={postSaved}
              onToggleSave={onToggleSave}
              onDelete={onDelete}
              isDeleting={isDeleting}
            />
          )}
        {post.type === "RECOMMENDATION" && effectiveRecommendation && (
          <RecommendationVariant
            rec={effectiveRecommendation}
            text={post.text}
            artistName={artistName}
            artistImage={artistImage}
            postedAt={post.postedAt}
            postId={post.id}
            artistId={artistId}
            artistHandle={artistHandle}
            artistSpirit={artistSpirit}
            artistFavoritesCount={artistFavoritesCount}
            artistOverride={artistOverride}
            themeGradient={themeGradient}
            totalReactions={postTotalReactions}
            totalGifs={postTotalGifs}
            initialReaction={postReaction}
            isSaved={postSaved}
            onToggleSave={onToggleSave}
            onDelete={onDelete}
            isDeleting={isDeleting}
          />
        )}
      </>
    );

    if (post.type === "LEDGER_ENTRY") {
      return <>{cardContent}</>;
    }

    return (
      <motion.div
        className={`
          relative select-none
          py-2 md:py-0
          rounded-2xl overflow-hidden
          bg-[#0d0d0d] border border-white/[0.06]
          shadow-[0_4px_24px_rgba(0,0,0,0.5)]
          ${onClick ? "cursor-pointer" : "cursor-default"}
          ${className ?? ""}
        `}
        onClick={onClick}
        whileHover={
          isMobile || !onClick
            ? undefined
            : {
                rotate: 0,
                scale: 1.02,
                boxShadow: "0 8px_40px_rgba(0,0,0,0.7)",
                transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] },
              }
        }
        whileTap={onClick ? { scale: 0.98 } : undefined}
        transition={{
          rotate: { duration: 0.15, ease: [0.23, 1, 0.32, 1] },
          scale: { duration: 0.15, ease: [0.23, 1, 0.32, 1] },
        }}
        role="article"
        aria-label={
          post.type === "LINE"
            ? `Line by ${artistName}`
            : `Framed by ${artistName}: ${pinnedTitle ?? ""}`
        }
      >
        {cardContent}
      </motion.div>
    );
  }
);

PostCard.displayName = "PostCard";
