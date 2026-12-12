import { TheatreItem } from "./theatre";

export interface OriginalArtist {
  id: string;
  name: string;
  userName?: string;
  image: string;
  spirit: number;
  works: number;
  worksCount?: number;
  favoritesCount?: number;
  role?: string;
  bio?: string;
  socials?: {
    instagram?: string;
    twitter?: string;
    youtube?: string;
  };
  workedOn?: { id: string; title: string; color?: string }[];
  themeTextColor?: string;
  themeBgColor?: string;
  color_theme?: string;
  imagePosition?: string;
  currentPeakLibrary?: number;
  currentPeakRecommendations?: number;
  memberSetIds?: string[];
  isClaimed?: boolean;
}

export interface OriginalStar {
  id?: string;
  userName?: string;
  actorName: string;
  characterName: string;
  imageUrl: string;
  originalId?: string;
  workedOn?: { id: string; title: string; color?: string }[];
}

export interface OriginalMaker extends OriginalStar {}

export interface OriginalFranchiseItem {
  id: string;
  title: string;
  coverImage: string;
  releaseDate?: string | null;
  category: string;
  isCurrent: boolean;
}

export interface OriginalEpisodeItem {
  id: string;
  title: string;
  description?: string | null;
  epNumber: number;
  releaseDate?: string | null;
}

export interface Original {
  id: string;
  libraryEntryId?: string;
  title: string;
  description: string;
  coverImage: string;
  associatedWith?: string;
  membersCount?: number;
  taggedWorksCount?: number;
  category?: "MOVIE" | "SERIES" | string;
  isSequel?: boolean;
  franchise?: OriginalFranchiseItem[];
  stats: {
    presence: number;
    members: number;
    releases: number;
    favorites?: number;
  };
  topArtists: OriginalArtist[];
  works: TheatreItem[];
  stars?: OriginalStar[];
  makers?: OriginalMaker[];
  heroHighlights?: TheatreItem[];
  releaseDate?: string;
  genre?: string[];
  director?: string;
  castPreview?: string;
  isFavorited?: boolean;
  isFavoritedByProfile?: boolean;
  hasWorkByProfile?: boolean;
  creditedWorksCount?: number;
  resonanceSignature?: {
    peakMagnitude: number;
    normalizedSurgeDensity: number;
    surgeSpread: "UNIVERSAL" | "DISTINCT" | "POLARIZING";
    totalSurges?: number;
  };
}
