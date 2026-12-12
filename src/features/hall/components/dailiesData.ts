export type DailySignalType = "favorited" | "breakdown" | "thought" | "recommended";

export interface DailyItemDto {
  id: string;
  signalType: DailySignalType;
  originalId: string;
  originalTitle: string;
  posterUrl: string;
  releaseYear: string | null;
  director: string | null;
  teaser: string | null;
  surgeScore: number | null;
  peakSnapshot: number | null;
  createdAt: string;
}

export interface DailyMemberDto {
  id: string;
  stageName: string;
  profilePicture: string;
  items: DailyItemDto[];
}

/**
 * Resolves the canonical Framehouse destination route for each Daily signal type:
 * - thought / breakdown -> LedgerViewer (/ledger/:id)
 * - favorited           -> OriginalPage (/originals/:originalId)
 * - recommended         -> WorkPage -> RecommendationViewer (/works/rec-:id)
 */
export function getDailyTargetRoute(item: DailyItemDto): string {
  switch (item.signalType) {
    case "thought":
    case "breakdown":
      return `/ledger/${item.id}`;
    case "favorited":
      return `/originals/${item.originalId}`;
    case "recommended":
      return `/works/rec-${item.id}`;
  }
}
