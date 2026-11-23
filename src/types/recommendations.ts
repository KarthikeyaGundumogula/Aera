/**
 * Canonical Recommendation DTO matching `tars::models::response::library_response::RecommendationFeedItem`.
 *
 * Returned inside `{ success: true, data: Recommendation }` by
 * `GET /library/recommendations/{resource_id}` and inside `{ success: true, data: Recommendation[] }`
 * by `GET /library/recommendations` and `GET /artists/saved_recommendations`.
 */
export interface Recommendation {
  id: string;
  artist: {
    id: string;
    stageName: string;
    name?: string;
    profilePicture: string;
    spirit: number | string;
    works?: number;
    handle?: string;
    highestScore?: number;
    isFavorited?: boolean;
  };
  original: {
    id: string;
    title: string;
    coverImage: string;
    releaseDate: string;
    stars?: string[];
    dop?: string;
    director?: string;
    format?: string;
    genres?: string[];
  };
  comment?: string;
  surgeScore?: number;
  score?: number;
  notes?: string;
  postedAt?: string;
  tags?: string[];
  createdAt?: string;
  contextLabel?: string;
  isPeakRecorded?: boolean;
  sequenceThumbnail?: string;
  sequenceId?: string;
  artistLiked?: boolean;
  ledgerEntryId?: string;
  peakSnapshot?: number;
  currentPeakScore?: number;
  isSaved?: boolean;
  isBoosted?: boolean;
  isFramed?: boolean;
  inLedger?: boolean;
}
