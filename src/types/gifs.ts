export type GifProvider = "klipy" | "tenor" | "giphy" | "framehouse";

export interface GifCandidateDto {
  provider: GifProvider;
  mediaId: string;
  title: string;
  previewUrl: string;
  mp4Url: string | null;
  gifUrl: string;
  width: number | null;
  height: number | null;
}

export interface GifSearchResult {
  items: GifCandidateDto[];
  page: number;
  hasNext: boolean;
}

export interface EntityGifDto {
  id: string;
  profileId: string;
  authorStageName: string;
  authorAvatar: string | null;
  provider: GifProvider;
  mediaId: string;
  previewUrl: string | null;
  mp4Url: string | null;
  gifUrl: string | null;
  width: number | null;
  height: number | null;
  createdAt: string;
  workId?: string;
  wallPostId?: string;
}

export interface WorkGifDto extends EntityGifDto {
  workId: string;
}

export interface WallPostGifDto extends EntityGifDto {
  wallPostId: string;
}

export interface WorkGifsMeta {
  nextCursor: string | null;
  hasMore: boolean;
}

export interface CreateWorkGifPayload {
  provider: GifProvider;
  mediaId: string;
}

export interface DeleteEntityGifResult {
  deletedId: string;
  workId?: string;
  wallPostId?: string;
}

export type DeleteWorkGifResult = DeleteEntityGifResult;
