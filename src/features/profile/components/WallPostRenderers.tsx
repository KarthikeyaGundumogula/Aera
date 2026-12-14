import React, { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, Sparkles } from "lucide-react";
import { WallPost } from "../../../types/wall";
import { TheatreItem } from "../../../types/theatre";
import { Original } from "../../../types/originals";
import type { Recommendation } from "@/types/recommendations";
import { buildEmbedUrl } from "../../../utils/embed";
import { StarAction } from "../../../components/actions/StarAction";
import { SaveAction } from "../../../components/actions/SaveAction";
import { FeedRecommendationCard } from "../../../components/FeedRecommendationCard";
import { useTwitterWidgets } from "../../../hooks/useTwitterWidgets";
import { useYoutubeEmbed } from "../../../hooks/useYoutubeEmbed";
import { FHLoader } from "../../../components/FHLoader";
import { formatRelativeTime } from "@/utils/time";
import type { LedgerItem } from "@/types/ledger";
import { LedgerWallCard } from "./LedgerWallCard";
import { CollectionWorksModal } from "../../../components/CollectionWorksModal";
import { resolveMediaUrl } from "@/utils/media";

function AvatarFallback({ className }: { className: string }) {
  const baseClasses = className
    .replace(/object-cover|object-top|border-white\/[0-9]+|shadow-[^ ]+/g, "")
    .trim();
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-white/6 border border-white/15 shadow-xl transition-transform ${baseClasses}`}
    >
      <div className="absolute inset-[15%] rounded-[9px] border border-white/10" />
      <div className="relative flex items-center gap-[2px] text-[11px] font-black uppercase tracking-tight text-white">
        <span>F</span>
        <span className="text-white/45">H</span>
      </div>
    </div>
  );
}

function AvatarImage({
  src,
  alt,
  className,
}: {
  src?: string;
  alt: string;
  className: string;
}) {
  const resolvedSrc = resolveMediaUrl(src, "w185");
  const [error, setError] = useState(!resolvedSrc);
  if (error) return <AvatarFallback className={className} />;
  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      draggable={false}
      onError={() => setError(true)}
    />
  );
}

interface WorkActionsProps {
  item: TheatreItem;
  onNavigate: () => void;
}

function WorkActions({ item, onNavigate }: WorkActionsProps) {
  const [isStarred, setIsStarred] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  return (
    <div className="flex items-center justify-between w-full pt-2 relative z-[310]">
      <div className="flex items-center gap-2 cursor-pointer group">
        {item.artistAvatar ? (
          <img
            src={resolveMediaUrl(item.artistAvatar, "w185")}
            alt={item.artist || ""}
            className="w-7 h-7 rounded-xl object-cover object-top border border-white/10 group-hover:border-white/30 transition-colors shrink-0"
            draggable={false}
          />
        ) : (
          <div className="w-7 h-7 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center text-[9px] font-black uppercase text-white/50 shrink-0">
            {item.artist ? item.artist.substring(0, 2) : "FH"}
          </div>
        )}
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-white/90 group-hover:text-white transition-colors">
            {item.artist || "Framehouse Artist"}
          </span>
          <span className="text-[8px] font-medium text-white/40 uppercase tracking-widest">
            Original Artist
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <StarAction
          isActive={isStarred}
          onClick={(e) => {
            e?.stopPropagation();
            setIsStarred(!isStarred);
          }}
          variant="viewer"
        />
        <SaveAction
          isActive={isSaved}
          onClick={(e) => {
            e?.stopPropagation();
            setIsSaved(!isSaved);
          }}
          variant="viewer"
        />
        <button
          onClick={(e) => {
            e.stopPropagation();
            onNavigate();
          }}
          className="h-8 px-3.5 bg-white/10 hover:bg-white/20 active:scale-95 text-white/90 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all border border-white/10 flex items-center justify-center"
        >
          View
        </button>
      </div>
    </div>
  );
}

interface EditEmbedProps {
  item: TheatreItem;
  isActive: boolean;
  onNavigate: () => void;
}

function EditEmbed({ item, isActive, onNavigate }: EditEmbedProps) {
  const isYoutube = item.platform === "youtube";
  const { isYoutubeLoaded, handleIframeLoad } = useYoutubeEmbed(
    isYoutube && isActive ? item.srcId : undefined,
    isYoutube && isActive,
  );
  const { containerRef: twitterRef, isLoaded: twitterLoaded } =
    useTwitterWidgets(
      !isYoutube && item.srcId ? item.srcId : undefined,
      isActive,
    );
  const isLoaded = isYoutube ? isYoutubeLoaded : twitterLoaded;
  const embedUrl =
    isYoutube && item.srcId ? buildEmbedUrl("youtube", item.srcId) : "";

  return (
    <div className="w-full flex flex-col gap-3">
      <div
        className={`relative w-full ${isYoutube ? "aspect-video" : ""} rounded-xl overflow-hidden bg-black/40`}
      >
        {!isLoaded && isActive && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-10 rounded-xl pointer-events-none">
            <FHLoader label="Loading" />
          </div>
        )}
        {isActive &&
          (isYoutube ? (
            <iframe
              src={embedUrl}
              className="w-full h-full border-none relative z-[310] pointer-events-auto"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              title={item.title}
              loading="lazy"
              onLoad={handleIframeLoad}
            />
          ) : (
            <div className="w-full flex justify-center py-2 relative z-[310] pointer-events-auto">
              <div ref={twitterRef} className="w-full max-w-[540px]" />
            </div>
          ))}
        {!isActive && (
          <div className="w-full aspect-video bg-black/40 rounded-xl" />
        )}
      </div>
      <div className="w-full pointer-events-auto">
        <WorkActions item={item} onNavigate={onNavigate} />
      </div>
    </div>
  );
}

interface CoverCardProps {
  item: TheatreItem;
  onNavigate: () => void;
}

function CoverCard({ item, onNavigate }: CoverCardProps) {
  return (
    <div className="w-full flex flex-col gap-3">
      <div className="group relative w-full block aspect-[4/5] rounded-xl overflow-hidden bg-white/[0.02] border border-white/[0.06] pointer-events-none">
        {item.image ? (
          <img
            src={resolveMediaUrl(item.image, "w500")}
            alt={item.title || ""}
            className="absolute inset-0 w-full h-full object-cover object-top opacity-85 group-hover:opacity-100 group-hover:scale-[1.03] transition-all duration-700"
            loading="lazy"
            draggable={false}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-white/5">
            <span className="text-[9px] font-black uppercase tracking-widest text-white/20">
              {item.category}
            </span>
          </div>
        )}
      </div>
      <div className="w-full pointer-events-auto">
        <WorkActions item={item} onNavigate={onNavigate} />
      </div>
    </div>
  );
}

const LineFull: React.FC<{ post: WallPost }> = ({ post }) => (
  <div className="flex flex-col items-center justify-center w-full h-full max-w-lg mx-auto px-8 text-center gap-6 pointer-events-none">
    <AvatarImage
      src={post.artistImage || ""}
      alt={post.artistName || "Artist"}
      className="w-12 h-12 rounded-xl object-cover object-top border border-white/15 shrink-0"
    />
    <p className="text-[18px] sm:text-[22px] leading-[1.6] font-normal text-white/90 whitespace-pre-wrap break-words">
      {post.text}
    </p>
    <div className="flex flex-col items-center gap-1">
      <span className="text-[10px] font-black uppercase tracking-[0.22em] text-white/40">
        {post.artistName || "Artist"}
      </span>
      <span className="text-[10px] font-black uppercase tracking-[0.15em] text-white/20">
        {formatRelativeTime(post.postedAt, true)}
      </span>
    </div>
  </div>
);

interface FrameFullProps {
  post: WallPost;
  resolvedWork?: TheatreItem;
  resolvedOriginal?: Original;
  isActive: boolean;
  onClose: () => void;
}

const FrameFull: React.FC<FrameFullProps> = ({
  post,
  resolvedWork,
  resolvedOriginal,
  isActive,
  onClose,
}) => {
  const navigate = useNavigate();

  const openViewer = useCallback(
    (item: TheatreItem) => {
      onClose();
      navigate(`/works/${item.id}`, { state: { item } });
    },
    [navigate, onClose],
  );

  if (resolvedWork) {
    const isEdit =
      !resolvedWork.category ||
      resolvedWork.category === "Edit" ||
      resolvedWork.category === "Call" ||
      resolvedWork.category.toUpperCase() === "EDIT";
    return (
      <div className="w-full flex flex-col gap-4 max-w-[700px] mx-auto pointer-events-none">
        <div className="w-full text-left px-1 pointer-events-none mb-1">
          <h2 className="text-[20px] sm:text-[24px] font-black uppercase tracking-tight text-white leading-none">
            {resolvedWork.title || "Untitled"}
          </h2>
          {resolvedWork.category && (
            <span className="text-[10px] font-black uppercase tracking-widest text-white/40 mt-2 block">
              {resolvedWork.category}
            </span>
          )}
        </div>

        {isEdit ? (
          <EditEmbed
            item={resolvedWork}
            isActive={isActive}
            onNavigate={() => openViewer(resolvedWork)}
          />
        ) : (
          <CoverCard
            item={resolvedWork}
            onNavigate={() => openViewer(resolvedWork)}
          />
        )}

        {post.text && (
          <div className="flex flex-col items-start gap-1.5 px-1 py-0.5 border-l-2 border-amber-500 pl-3 pointer-events-none mt-2">
            <p className="text-[14px] sm:text-[15px] leading-[1.6] text-white/80 italic">
              "{post.text}"
            </p>
          </div>
        )}
      </div>
    );
  }

  const image = resolvedOriginal?.coverImage;
  const title = resolvedOriginal?.title;

  return (
    <div className="w-full flex flex-col gap-4 px-4 max-w-[700px] mx-auto pointer-events-none">
      <div className="w-full text-left px-1 mb-1">
        <h2 className="text-[20px] sm:text-[24px] font-black uppercase tracking-tight text-white leading-none">
          {title || "Untitled"}
        </h2>
      </div>
      {image && (
        <div className="relative w-full rounded-xl overflow-hidden shadow-2xl">
          <img
            src={resolveMediaUrl(image, "w500")}
            alt={title ?? "Framed"}
            className="w-full h-auto object-cover object-top"
            draggable={false}
          />
        </div>
      )}
      {post.text && (
        <div className="w-full flex flex-col items-start gap-1.5 px-1 py-0.5 border-l-2 border-amber-500 pl-3 pointer-events-none mt-2 text-left">
          <p className="text-[14px] sm:text-[15px] leading-[1.6] text-white/80 italic">
            "{post.text}"
          </p>
        </div>
      )}
    </div>
  );
};

const PinFull = FrameFull;

const RecommendationFull: React.FC<{
  post: WallPost;
  rec?: Recommendation;
}> = ({ post, rec }) => {
  const navigate = useNavigate();

  if (!rec) return null;

  return (
    <div className="w-full flex flex-col gap-6 px-4 max-w-[680px] mx-auto pointer-events-none">
      <div className="pointer-events-none bg-[#0d0d0d] rounded-2xl border border-white/10 shadow-2xl p-1.5 overflow-hidden">
        <FeedRecommendationCard rec={rec} />
      </div>

      {post.text && (
        <div className="w-full flex flex-col items-start gap-1.5 px-1 py-0.5 border-l-2 border-amber-500 pl-3.5 mt-1 text-left pointer-events-none">
          <p className="text-[14px] sm:text-[15px] leading-[1.6] text-white/80 italic">
            "{post.text}"
          </p>
        </div>
      )}

      <button
        onClick={(e) => {
          e.stopPropagation();
          const targetRecId = rec.id;
          const theatreItem: TheatreItem = {
            id: `rec-${targetRecId}`,
            category: "Recommendation",
            recId: targetRecId,
            image: rec.original?.coverImage || (rec as any).coverImage || "",
            title: rec.original?.title || (rec as any).title || "Recommendation",
            artist: rec.artist?.stageName || rec.artist?.name || (rec as any).author?.name || "",
            artistId: rec.artist?.id || (rec as any).artistId || "",
            artistAvatar: rec.artist?.profilePicture || (rec as any).author?.avatar || "",
            originalIds: rec.original?.id ? [rec.original.id] : [],
            raw: rec,
          } as any;
          navigate(`/works/rec-${targetRecId}`, { state: { item: theatreItem } });
        }}
        className="mx-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white/90 hover:text-white text-xs font-black uppercase tracking-widest transition-all pointer-events-auto active:scale-95"
      >
        View
      </button>
    </div>
  );
};

const LedgerFull: React.FC<{
  post: WallPost;
  entry?: LedgerItem;
}> = ({ post, entry }) => {
  const navigate = useNavigate();
  const [showCollectionModal, setShowCollectionModal] = useState(false);

  if (!entry) return null;

  return (
    <div className="w-full flex flex-col gap-6 px-4 max-w-[680px] mx-auto pointer-events-auto">
      <LedgerWallCard
        post={post}
        entry={entry}
        previewOnly={true}
        onOpenCollection={() => navigate(`/saved-works/${entry.originalId}?mode=collection`)}
      />
      <div className="flex items-center justify-center gap-3 flex-wrap">
        <button
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/saved-works/${entry.originalId}?mode=collection`);
          }}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-black uppercase tracking-widest transition-all shadow-[0_0_24px_rgba(245,158,11,0.2)] cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>Check Collection</span>
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/profile/${entry.artistId || "fh-001"}?tab=library`);
          }}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white/70 hover:text-white text-xs font-black uppercase tracking-widest transition-all cursor-pointer"
        >
          <span>View Library Entry</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <CollectionWorksModal
        isOpen={showCollectionModal}
        onClose={() => setShowCollectionModal(false)}
        entry={entry}
      />
    </div>
  );
};

export function mapFramedToRecommendation(framed: any, post?: any): Recommendation {
  if (!framed) return null as any;
  return {
    id: framed.id,
    notes: framed.notes || "",
    title: framed.originalTitle || "",
    coverImage: framed.coverImage || "",
    surgeScore: framed.surgeScore ?? framed.score ?? 85,
    score: framed.score ?? framed.surgeScore ?? 85,
    director: framed.director,
    cast: framed.cast,
    postedAt: post?.postedAt || framed.createdAt || new Date().toISOString(),
    ledgerEntryId: framed.ledgerEntryId,
    original: {
      id: framed.originalId || "",
      title: framed.originalTitle || "",
      coverImage: framed.coverImage || "",
      director: framed.director,
      stars: framed.cast,
    },
    artist: {
      id: framed.authorId || post?.artistId || "",
      name: framed.authorName || post?.artistName || "Artist",
      stageName: framed.authorName || post?.artistName || "Artist",
      handle: framed.authorHandle || "",
      profilePicture: framed.authorAvatar || post?.artistImage || "",
      spirit: framed.authorSpirit || 0,
      works: framed.authorWorksCount || 0,
    },
    author: framed.authorName
      ? {
          id: framed.authorId || "",
          name: framed.authorName || "",
          handle: framed.authorHandle || "",
          avatar: framed.authorAvatar || "",
          spirit: framed.authorSpirit || 0,
          worksCount: framed.authorWorksCount || 0,
        }
      : undefined,
  } as any;
}

export {
  AvatarImage,
  formatRelativeTime,
  LineFull,
  FrameFull,
  PinFull,
  RecommendationFull,
  LedgerFull,
};
