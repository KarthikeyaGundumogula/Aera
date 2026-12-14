import type { WallPost } from "@/types/wall";
import { DEFAULT_AVATAR_PLACEHOLDER } from "@/constants/placeholders";

/**
 * Maps a TARS WallPostItem (GET /profiles/{id}/wall or GET /works/{id}/lobby)
 * to the frontend WallPost type.
 */
export function mapBackendWallPost(raw: any): WallPost {
  const framedWorkId = raw.framedWorkId || raw.pinnedWorkId;
  const framedOriginalId = raw.framedOriginalId || raw.pinnedOriginalId;
  const framedRecommendationId =
    raw.framedRecommendationId || raw.pinnedRecommendationId;

  let type: WallPost["type"] = "LINE";
  if (framedWorkId) type = "PIN_WORK";
  else if (framedOriginalId) type = "PIN_ORIGINAL";
  else if (framedRecommendationId) type = "RECOMMENDATION";

  return {
    id: raw.id,
    artistId: raw.artistId || "",
    artistName: raw.artistName || "Artist",
    artistImage: raw.artistImage || DEFAULT_AVATAR_PLACEHOLDER,
    artistHandle: raw.artistHandle ?? undefined,
    artistSpirit: raw.artistSpirit ?? undefined,
    artistFavoritesCount: raw.artistFavoritesCount ?? undefined,
    type,
    text: raw.text ?? undefined,
    framedWorkId: framedWorkId ?? undefined,
    pinnedWorkId: framedWorkId ?? undefined,
    framedWork: raw.framedWork ?? undefined,
    framedOriginalId: framedOriginalId ?? undefined,
    pinnedOriginalId: framedOriginalId ?? undefined,
    framedOriginal: raw.framedOriginal ?? undefined,
    framedRecommendationId: framedRecommendationId ?? undefined,
    pinnedRecommendationId: framedRecommendationId ?? undefined,
    framedRecommendation: raw.framedRecommendation ?? undefined,
    totalReactions: raw.totalReactions,
    totalSaves: raw.totalSaves,
    totalGifs: raw.totalGifs,
    isSaved: raw.isSaved,
    userReaction: raw.userReaction,
    postedAt: raw.postedAt,
  };
}
