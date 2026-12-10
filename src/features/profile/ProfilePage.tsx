import React, {
  useMemo,
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useDeferredValue,
  useCallback,
} from "react";
import { motion } from "motion/react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { OriginalPosterCard } from "../originals/components/OriginalPosterCard";
import { LibraryItemSheet } from "./components/LibraryItemSheet";
import { AnimatePresence } from "motion/react";
import { UnifiedTheatre } from "../theatre/components/UnifiedTheatre";
import { EmptyState, EMPTY_PRESETS } from "../../components/EmptyState";
import { SectionHeader } from "../../components/SectionHeader";
import { Film, ArrowRight, Sparkles } from "lucide-react";
import { Logo } from "../../components/Logo";
import { ProfileNav } from "../../components/ProfileNav";
import { ProfileHero } from "../shared/profile/ProfileHero";
import { FavoritesListModal } from "./components/FavoritesListModal";
import { WallFeed } from "./components/WallFeed";
import { useAuth, parseColorTheme } from "../../context/AuthContext";
import { apiFetch, getSafeApiErrorMessage, isAuthGuardBlocked, showToast } from "@/lib/api";
import type { TheatreItem, Original } from "../../types";
import type { WallPost } from "../../types/wall";
import { DEFAULT_AVATAR_PLACEHOLDER } from "@/constants/placeholders";

/**
 * @fileoverview ProfilePage — The main dynamic page displaying a user's public
 *              profile, including Theatre works, Wall Feed, and Library Originals.
 *
 * @module features/profile/ProfilePage
 *
 * @why Centralizes all profile data aggregation (Theatre, Wall, Originals) from
 *      multiple backend endpoints, allowing a unified, cross-tabbed user experience.
 *
 * @how Fetches profile details, works, wall posts, and originals based on the
 *      `profileId` from URL params. Uses tab navigation (THEATRE, WALL, LIBRARY)
 *      to switch views, loading data lazily per tab. Implements visual effects
 *      like scroll-triggered header transitions and a 'focus' orb element for
 *      the active tab.
 *
 * @connections Consumes useAuth from context/AuthContext, apiFetch from @/lib/api,
 *      and UI components like ProfileHero, UnifiedTheatre, WallFeed, OriginalPosterCard,
 *      LibraryItemSheet, etc.
 */
/**
 * Maps a TARS WallPostItem (GET /profiles/{id}/wall) to the frontend WallPost type.
 * Infers the post type from which optional pin field is present.
 */
function mapBackendWallPost(raw: any): WallPost {
  const framedWorkId = raw.framedWorkId || raw.pinnedWorkId;
  const framedOriginalId = raw.framedOriginalId || raw.pinnedOriginalId;
  const framedRecommendationId = raw.framedRecommendationId || raw.pinnedRecommendationId;

  let type: WallPost["type"] = "LINE";
  if (framedWorkId) type = "PIN_WORK";
  else if (framedOriginalId) type = "PIN_ORIGINAL";
  else if (framedRecommendationId) type = "RECOMMENDATION";

  return {
    id: raw.id,
    artistId: raw.artistId || "",
    artistName: raw.artistName || "Artist",
    artistImage: raw.artistImage || DEFAULT_AVATAR_PLACEHOLDER,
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
    isSaved: raw.isSaved,
    userReaction: raw.userReaction,
    postedAt: raw.postedAt,
  };
}

const THEMES: Record<
  string,
  {
    bg: string;
    nameGradient: [string, string];
    grainOpacity: number;
  }
> = {
  "profile-pawan-kalyan": {
    bg: "#050505",
    nameGradient: ["#b91c1c", "#ef4444"],
    grainOpacity: 0.03,
  },
  "profile-ram-charan": {
    bg: "#050505",
    nameGradient: ["#737373", "#e5e5e5"],

    grainOpacity: 0.05,
  },
  "fh-001": {
    bg: "#0B0E14",
    nameGradient: ["#334155", "#64748b"],
    grainOpacity: 0.04,
  },
};

const DEFAULT_THEME = {
  bg: "#050505",
  nameGradient: ["#fac107", "#fac107"] as [string, string],
  grainOpacity: 0.03,
};

const ProfileSkeleton: React.FC = () => {
  return (
    <div className="relative w-full min-h-screen bg-surface-deep overflow-hidden flex flex-col font-sans">
      <div className="fixed inset-0 z-0 opacity-10">
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent animate-pulse" />
      </div>
      <header className="fixed top-0 left-0 right-0 z-[100] flex items-center justify-between px-6 py-4 md:px-8 md:py-6 bg-surface-deep/95 border-b border-white/5">
        <div className="w-10 h-10 rounded-xl bg-white/5 animate-pulse" />
        <div className="w-10 h-10 rounded-xl bg-white/5 animate-pulse" />
      </header>
      <main className="flex-1 flex flex-col items-center justify-center pt-24 pb-20">
        <div className="w-[80vw] h-64 bg-white/5 rounded-3xl animate-pulse mb-12" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full px-12">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="aspect-[3/4] bg-white/5 rounded-2xl animate-pulse"
            />
          ))}
        </div>
      </main>
    </div>
  );
};

interface ProfileDisplayData {
  id: string;
  name: string;
  handle: string;
  tagline: string;
  image: string;
  spirit: string;
  favoritesCount: string;
  type: "ARTIST" | "STAR" | "MAKER";
  isClaimed?: boolean;
  socials?: {
    instagram?: string;
    twitter?: string;
    youtube?: string;
  };
  colorTheme?: string;
}

const loadedProfiles = new Set<string>();

const PROFILE_TABS = ["THEATRE", "WALL", "LIBRARY"] as const;
type ProfileTab = (typeof PROFILE_TABS)[number];

const ProfilePage: React.FC = () => {
  const { profileId } = useParams<{ profileId: string }>();
  const { currentArtist } = useAuth();
  const [isFavorited, setIsFavorited] = useState(false);
  const [isFavoritesModalOpen, setIsFavoritesModalOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [profileLoadError, setProfileLoadError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab")?.toUpperCase();
  const [backendProfile, setBackendProfile] = useState<ProfileDisplayData | null>(null);
  const isUnclaimed = backendProfile?.isClaimed === false;
  const isTalentProfile =
    backendProfile?.type === "STAR" || backendProfile?.type === "MAKER";
  const isUnclaimedTalent = isUnclaimed && isTalentProfile;
  const visibleTabs = useMemo(
    () => (isUnclaimed ? (["THEATRE", "LIBRARY"] as const) : PROFILE_TABS),
    [isUnclaimed]
  );
  const activeTab: ProfileTab =
    rawTab === "THEATRE" || rawTab === "DISCOGRAPHY"
      ? "THEATRE"
      : rawTab === "WALL" && !isUnclaimed
      ? "WALL"
      : "LIBRARY";

  const getTabLabel = (tab: ProfileTab): string => {
    if (!isTalentProfile) return tab;
    if (tab === "LIBRARY") return isUnclaimedTalent ? "FILMOGRAPHY" : "LIBRARY";
    if (tab === "THEATRE") return "DISCOGRAPHY";
    return tab;
  };

  const setActiveTab = (tab: ProfileTab) => {
    setSearchParams({ tab: tab.toLowerCase() }, { replace: true });
  };
  const [selectedOriginalId, setSelectedOriginalId] = useState<string | null>(null);
  const rawOriginal = searchParams.get("original");
  useEffect(() => {
    if (rawOriginal) {
      setSelectedOriginalId(rawOriginal);
    }
  }, [rawOriginal]);
  const deferredProfileId = useDeferredValue(profileId);
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);
  const [showHeaderTabs, setShowHeaderTabs] = useState(false);
  const [backendWorks, setBackendWorks] = useState<TheatreItem[]>([]);
  const [backendWallPosts, setBackendWallPosts] = useState<any[]>([]);
  const [backendOriginals, setBackendOriginals] = useState<Original[]>([]);
  const [worksNextCursor, setWorksNextCursor] = useState<string | null>(null);
  const [isWorksLoadingMore, setIsWorksLoadingMore] = useState(false);
  const [libraryNextCursor, setLibraryNextCursor] = useState<string | null>(null);
  const [isLibraryLoadingMore, setIsLibraryLoadingMore] = useState(false);

  // Tab orb tracking
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const tabsRowRef = useRef<HTMLDivElement>(null);
  const [orbX, setOrbX] = useState<number | null>(null);

  // Initial loading state
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
      if (tabsRowRef.current) {
        const top = tabsRowRef.current.getBoundingClientRect().top;
        setShowHeaderTabs(top <= 65);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useLayoutEffect(() => {
    if (isInitialLoading) return;
    const activeEl = tabRefs.current[activeTab];
    const row = tabsRowRef.current;
    if (!activeEl || !row) return;
    const rowRect = row.getBoundingClientRect();
    const elRect = activeEl.getBoundingClientRect();
    setOrbX(elRect.left + elRect.width / 2 - rowRect.left);
  }, [activeTab, isInitialLoading, isTalentProfile, isUnclaimed]);

  useEffect(() => {
    const onResize = () => {
      const activeEl = tabRefs.current[activeTab];
      const row = tabsRowRef.current;
      if (!activeEl || !row) return;
      const rowRect = row.getBoundingClientRect();
      const elRect = activeEl.getBoundingClientRect();
      setOrbX(elRect.left + elRect.width / 2 - rowRect.left);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activeTab]);

  const currentArtistRef = useRef(currentArtist);
  currentArtistRef.current = currentArtist;

  // Track loaded tabs per profile to prevent duplicate network calls on tab switching
  const loadedTabsRef = useRef<{ [profileId: string]: Set<string> }>({});

  useEffect(() => {
    if (!profileId) {
      setIsInitialLoading(false);
      return;
    }

    const abortController = new AbortController();
    const cleanHandle = profileId.replace(/^profile-/, "").toLowerCase();
    const loggedIn = currentArtistRef.current;

    // Reset tab cache for this new profile
    loadedTabsRef.current[profileId] = new Set<string>();

    setIsInitialLoading(true);

    // Optimistic hydration: If this is the logged-in user, populate profile state immediately
    const isOwnProfile = !!(
      loggedIn &&
      (loggedIn.name.toLowerCase() === cleanHandle ||
        loggedIn.id.toLowerCase() === profileId.toLowerCase() ||
        loggedIn.id.toLowerCase().includes(cleanHandle))
    );

    if (isOwnProfile && loggedIn) {
      const isUuid = (str?: string) => typeof str === "string" && /^[0-9a-fA-F-]{36}$/.test(str.trim());
      const ownHandle = (loggedIn.userName && !isUuid(loggedIn.userName))
        ? loggedIn.userName
        : (!isUuid(cleanHandle) && cleanHandle)
        ? cleanHandle
        : (loggedIn.name && !isUuid(loggedIn.name))
        ? loggedIn.name.toLowerCase().replace(/\s+/g, "")
        : "artist";
      const ownName = (loggedIn.name && !isUuid(loggedIn.name)) ? loggedIn.name : "ARTIST";

      setBackendProfile({
        id: loggedIn.id,
        name: ownName,
        handle: ownHandle,
        tagline: loggedIn.bio || "Visionary Artist",
        image: loggedIn.image || DEFAULT_AVATAR_PLACEHOLDER,
        spirit: (loggedIn.spirit || 0).toLocaleString(),
        favoritesCount: (loggedIn.favoritesCount || 0).toLocaleString(),
        type: "ARTIST",
        socials: loggedIn.socials,
        colorTheme: loggedIn.color_theme || `${loggedIn.themeTextColor || "#fac107"},${loggedIn.themeBgColor || "#0f1a42"}`,
      });
    }

    (async () => {
      setProfileLoadError(null);
      try {
        const res = await apiFetch(`/profiles/get_profile_details/${cleanHandle}`, {
          signal: abortController.signal,
        });
        if (res.ok) {
          const json = await res.json();
          const stage = json.data;
          if (stage && !abortController.signal.aborted) {
            if (typeof stage.isFavorited === "boolean") {
              setIsFavorited(stage.isFavorited);
            }
            const isUuid = (str?: string) => typeof str === "string" && /^[0-9a-fA-F-]{36}$/.test(str.trim());
            const rawUserName = stage.userName;
            const rawStageName = stage.stageName;

            const fetchedHandle = (rawUserName && !isUuid(rawUserName))
              ? rawUserName
              : (rawStageName && !isUuid(rawStageName))
              ? rawStageName.toLowerCase().replace(/\s+/g, "")
              : (!isUuid(cleanHandle) ? cleanHandle : "artist");

            const fetchedName = (rawStageName && !isUuid(rawStageName))
              ? rawStageName
              : (rawUserName && !isUuid(rawUserName))
              ? rawUserName
              : (!isUuid(cleanHandle) ? cleanHandle : "ARTIST");

            setBackendProfile({
              id: stage.id || profileId,
              name: fetchedName,
              handle: fetchedHandle,
              tagline: stage.tagLine || "Visionary Artist",
              image: stage.profilePicture || DEFAULT_AVATAR_PLACEHOLDER,
              spirit: (stage.spirit || 0).toLocaleString(),
              favoritesCount: (stage.favoritesCount || 0).toLocaleString(),
              type: stage.profileType || "ARTIST",
              isClaimed: typeof stage.isClaimed === "boolean" ? stage.isClaimed : undefined,
              socials: {
                instagram: stage.instagramProfile || undefined,
                twitter: stage.twitterProfile || undefined,
                youtube: stage.youtubeProfile || undefined,
              },
              colorTheme: stage.colorTheme || "#fac107,#0f1a42",
            });

            const rawOriginals = stage.originals || [];
            if (Array.isArray(rawOriginals) && rawOriginals.length > 0) {
              const mapped: Original[] = rawOriginals.map((og: any) => ({
                id: og.id,
                libraryEntryId: og.libraryEntryId,
                title: og.title || "Untitled Original",
                description: og.description || "",
                coverImage: og.coverImage || "",
                releaseDate: og.releaseDate || "",
                genre: og.genre || undefined,
                director: og.director,
                castPreview: og.castPreview,
                isFavoritedByProfile: Boolean(og.isFavoritedByProfile),
                hasWorkByProfile: Boolean(og.hasWorkByProfile),
                creditedWorksCount: typeof og.creditedWorksCount === "number" ? og.creditedWorksCount : 0,
                stats: {
                  presence: og.presence ?? 0,
                  members: 0,
                  releases: 0,
                },
                topArtists: [],
                works: [],
              }));
              setBackendOriginals(mapped);
            } else {
              setBackendOriginals([]);
            }
            setLibraryNextCursor(stage.originalsNextCursor || null);

            setIsInitialLoading(false);
            return;
          }
        } else if (!abortController.signal.aborted && res.status !== 404) {
          setProfileLoadError(getSafeApiErrorMessage(res, "Failed to load profile."));
        }
      } catch (e: any) {
        if (e?.name !== "AbortError" && !abortController.signal.aborted) {
          setProfileLoadError("Unable to reach server. Please try again.");
        }
      }

      if (!abortController.signal.aborted) {
        if (!isOwnProfile) {
          setBackendProfile(null);
        }
        setIsInitialLoading(false);
      }
    })();

    return () => {
      abortController.abort();
    };
  }, [profileId]);

  // Synchronize local currentArtist changes without triggering network requests
  useEffect(() => {
    if (!currentArtist || !backendProfile) return;
    if (backendProfile.id === currentArtist.id) {
      setBackendProfile(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          name: currentArtist.name || prev.name,
          image: currentArtist.image || prev.image,
          tagline: currentArtist.bio || prev.tagline,
          spirit: (currentArtist.spirit || 0).toLocaleString(),
          favoritesCount: (currentArtist.favoritesCount || 0).toLocaleString(),
          socials: currentArtist.socials || prev.socials,
        };
      });
    }
  }, [currentArtist]);

  // Lazy tab feed fetching with local cache
  useEffect(() => {
    if (!backendProfile?.id) return;
    const isUuid = /^[0-9a-fA-F-]{36}$/.test(backendProfile.id);
    if (!isUuid) return;

    const profileKey = backendProfile.id;
    if (!loadedTabsRef.current[profileKey]) {
      loadedTabsRef.current[profileKey] = new Set<string>();
    }
    const profileLoadedTabs = loadedTabsRef.current[profileKey];

    // Only fetch if not already loaded for this profile
    if (activeTab === "THEATRE" && !profileLoadedTabs.has("THEATRE")) {
      let isMounted = true;
      (async () => {
        try {
          const endpoint = isTalentProfile
            ? `/profiles/${backendProfile.id}/discography?limit=12`
            : `/profiles/${backendProfile.id}/works?limit=12`;
          const res = await apiFetch(endpoint);
          if (res.ok && isMounted) {
            const json = await res.json();
            const items = json.data ?? [];
            const cursor = json.meta?.nextCursor || null;
            setBackendWorks(items);
            setWorksNextCursor(cursor);
            profileLoadedTabs.add("THEATRE");
          } else {
            showToast(getSafeApiErrorMessage(res, "Failed to load works"), "error");
          }
        } catch {
          showToast("Network error while loading works", "error");
        }
      })();
      return () => {
        isMounted = false;
      };
    } else if (activeTab === "LIBRARY" && isUnclaimedTalent && !profileLoadedTabs.has("FILMOGRAPHY")) {
      let isMounted = true;
      (async () => {
        try {
          const res = await apiFetch(`/profiles/${backendProfile.id}/filmography`);
          if (res.ok && isMounted) {
            const json = await res.json();
            const rawOriginals = json.data ?? [];
            const mapped: Original[] = rawOriginals.map((og: any) => ({
              id: og.id,
              libraryEntryId: og.libraryEntryId,
              title: og.title || "Untitled Original",
              description: og.description || "",
              coverImage: og.coverImage || "",
              releaseDate: og.releaseDate || "",
              genre: og.genre || undefined,
              director: og.director,
              castPreview: og.castPreview,
              stats: {
                presence: og.presence ?? 0,
                members: og.members ?? 0,
                releases: 0,
              },
              topArtists: [],
              works: [],
            }));
            setBackendOriginals(mapped);
            profileLoadedTabs.add("FILMOGRAPHY");
          } else {
            showToast(getSafeApiErrorMessage(res, "Failed to load filmography"), "error");
          }
        } catch {
          showToast("Network error while loading filmography", "error");
        }
      })();
      return () => {
        isMounted = false;
      };
    } else if (activeTab === "WALL" && !profileLoadedTabs.has("WALL")) {
      let isMounted = true;
      (async () => {
        try {
          const res = await apiFetch(`/profiles/${backendProfile.id}/wall?limit=12`);
          if (res.ok && isMounted) {
            const json = await res.json();
            const items = json.data ?? [];
            setBackendWallPosts(items);
            profileLoadedTabs.add("WALL");
          } else {
            showToast(getSafeApiErrorMessage(res, "Failed to load wall"), "error");
          }
        } catch {
          showToast("Network error while loading wall", "error");
        }
      })();
      return () => {
        isMounted = false;
      };
    }
  }, [backendProfile?.id, activeTab, isTalentProfile, isUnclaimedTalent]);

  const loadMoreWorks = useCallback(async () => {
    if (!backendProfile?.id || !worksNextCursor || isWorksLoadingMore) return;
    setIsWorksLoadingMore(true);
    try {
      const basePath = isTalentProfile
        ? `/profiles/${backendProfile.id}/discography`
        : `/profiles/${backendProfile.id}/works`;
      const res = await apiFetch(`${basePath}?limit=12&cursor=${encodeURIComponent(worksNextCursor)}`);
      if (res.ok) {
        const json = await res.json();
        const items = json.data ?? [];
        const newCursor = json.meta?.nextCursor || null;
        if (items.length > 0) {
          setBackendWorks(prev => [...prev, ...items]);
          setWorksNextCursor(newCursor);
        } else {
          setWorksNextCursor(null);
        }
      } else {
        showToast(getSafeApiErrorMessage(res, "Failed to load more works"), "error");
      }
    } catch {
      showToast("Network error while loading more works", "error");
    } finally {
      setIsWorksLoadingMore(false);
    }
  }, [backendProfile?.id, worksNextCursor, isWorksLoadingMore, isTalentProfile]);

  const loadMoreLibrary = useCallback(async () => {
    if (!backendProfile?.id || !libraryNextCursor || isLibraryLoadingMore) return;
    setIsLibraryLoadingMore(true);
    try {
      const res = await apiFetch(
        `/profiles/${backendProfile.id}/library?limit=24&cursor=${encodeURIComponent(libraryNextCursor)}`
      );
      if (res.ok) {
        const json = await res.json();
        const rawOriginals = json.data ?? [];
        const nextCursor = json.meta?.nextCursor || null;
        if (Array.isArray(rawOriginals)) {
          const mapped: Original[] = rawOriginals.map((og: any) => ({
            id: og.id,
            libraryEntryId: og.libraryEntryId,
            title: og.title || "Untitled Original",
            description: og.description || "",
            coverImage: og.coverImage || "",
            releaseDate: og.releaseDate || "",
            genre: og.genre || undefined,
            director: og.director,
            castPreview: og.castPreview,
            isFavoritedByProfile: Boolean(og.isFavoritedByProfile),
            hasWorkByProfile: Boolean(og.hasWorkByProfile),
            creditedWorksCount: typeof og.creditedWorksCount === "number" ? og.creditedWorksCount : 0,
            stats: {
              presence: og.presence ?? 0,
              members: 0,
              releases: 0,
            },
            topArtists: [],
            works: [],
          }));
          setBackendOriginals((prev) => {
            const existingIds = new Set(prev.map((o) => String(o.id)));
            const uniqueNew = mapped.filter((o) => !existingIds.has(String(o.id)));
            return [...prev, ...uniqueNew];
          });
        }
        setLibraryNextCursor(nextCursor);
      } else {
        showToast(getSafeApiErrorMessage(res, "Failed to load more library items"), "error");
      }
    } catch {
      showToast("Network error while loading more library items", "error");
    } finally {
      setIsLibraryLoadingMore(false);
    }
  }, [backendProfile?.id, libraryNextCursor, isLibraryLoadingMore]);

  const profile = backendProfile;

  const handleOpenFavoritesModal = useCallback(() => {
    if (!currentArtist) {
      setAuthNotice("Sign in to view favorites");
      setTimeout(() => setAuthNotice(null), 2800);
      return;
    }
    setIsFavoritesModalOpen(true);
  }, [currentArtist]);

  const handleFavoriteToggle = async () => {
    if (!profile) return;
    const nextState = !isFavorited;
    setIsFavorited(nextState);

    const currentNum = parseInt(String(profile.favoritesCount).replace(/,/g, ""), 10) || 0;
    const newNum = Math.max(0, nextState ? currentNum + 1 : currentNum - 1);
    setBackendProfile(prev => prev ? { ...prev, favoritesCount: newNum.toLocaleString() } : prev);

    if (/^[0-9a-fA-F-]{36}$/.test(profile.id)) {
      try {
        const endpoint = nextState ? "/artists/favorite_artist" : "/artists/unfavorite_artist";
        const res = await apiFetch(endpoint, {
          method: "POST",
          body: JSON.stringify(profile.id),
        });

        if (res.ok) {
          showToast(nextState ? "Added to favorites" : "Removed from favorites", "success");
        } else {
          setIsFavorited(!nextState);
          setBackendProfile(prev => prev ? { ...prev, favoritesCount: currentNum.toLocaleString() } : prev);
          if (!isAuthGuardBlocked(res)) {
            showToast(getSafeApiErrorMessage(res, "Failed to update favorite status"), "error");
          }
        }
      } catch {
        setIsFavorited(!nextState);
        setBackendProfile(prev => prev ? { ...prev, favoritesCount: currentNum.toLocaleString() } : prev);
        showToast("Network error while updating favorites", "error");
      }
    }
  };

  const parsedTheme = useMemo(() => {
    if (profile?.colorTheme) {
      return parseColorTheme(profile.colorTheme);
    }
    const themeObj = profileId ? THEMES[profileId] || DEFAULT_THEME : DEFAULT_THEME;
    return { themeTextColor: themeObj.nameGradient[0], themeBgColor: themeObj.bg };
  }, [profile?.colorTheme, profileId]);

  const heroTheme = useMemo(() => ({
    nameGradient: [parsedTheme.themeTextColor, parsedTheme.themeTextColor] as [string, string],
  }), [parsedTheme.themeTextColor]);

  const userWorks = useMemo(() => {
    return backendWorks;
  }, [backendWorks]);

  const mappedWallPosts = useMemo<WallPost[]>(() => {
    return backendWallPosts.map(mapBackendWallPost);
  }, [backendWallPosts]);

  const artistOriginals = useMemo(() => {
    return backendOriginals;
  }, [backendOriginals]);


  if (isInitialLoading) return <ProfileSkeleton />;

  if (!profile) {
    return (
      <div className="min-h-screen bg-surface-deep flex items-center justify-center p-6 text-center">
        <div>
          <h1 className={`text-4xl font-black uppercase tracking-tighter mb-4 ${profileLoadError ? "text-red-400" : "text-white/20"}`}>
            {profileLoadError || "Archive Not Found"}
          </h1>
          <button
            onClick={() => navigate("/")}
            className="px-8 py-3 bg-white text-black rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all"
          >
            Return to Theatre
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative w-full min-h-screen overflow-x-clip flex flex-col font-sans"
      style={{ backgroundColor: parsedTheme.themeBgColor }}
    >
      <div className="fixed top-0 left-0 right-0 h-32 bg-gradient-to-b from-black/20 to-transparent z-[90] pointer-events-none" />

      <header
        className={`fixed top-0 left-0 right-0 z-[100] flex items-center justify-between px-6 py-4 md:px-8 md:py-5 transition-all duration-500 ${
          isScrolled
            ? "bg-[#070706]/90 backdrop-blur-2xl border-b shadow-lg"
            : "bg-transparent border-b border-transparent"
        }`}
        style={
          isScrolled
            ? {
                borderBottomColor: `${parsedTheme.themeTextColor}33`,
                boxShadow: `0 8px 32px ${parsedTheme.themeTextColor}15`,
              }
            : undefined
        }
      >
        <Logo onClick={() => navigate("/")} showText={false} />

        {/* Center Tab Switcher */}
        <div
          className={`flex items-center gap-6 md:gap-12 transition-all duration-300 ${
            showHeaderTabs
              ? "opacity-100 translate-y-0 pointer-events-auto"
              : "opacity-0 -translate-y-2 pointer-events-none"
          }`}
        >
          {visibleTabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`text-[10px] md:text-[11px] font-black tracking-[0.2em] uppercase transition-all duration-200 ${
                activeTab === tab
                  ? "text-white"
                  : "text-white/40 hover:text-white/70"
              }`}
              style={{
                color: activeTab === tab ? parsedTheme.themeTextColor : undefined,
                textShadow:
                  activeTab === tab
                    ? `0 0 8px ${parsedTheme.themeTextColor}99, 0 0 16px ${parsedTheme.themeTextColor}4D`
                    : "none",
              }}
            >
              {getTabLabel(tab)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-8">
          <ProfileNav />
        </div>
      </header>

      <div
        className="fixed inset-0 pointer-events-none z-[1]"
        style={{
          backgroundImage: `url('https://www.transparenttextures.com/patterns/stardust.png')`,
          opacity: 0.03,
          mixBlendMode: "overlay",
        }}
      />

      {/* ─── PROFILE HERO ─── */}
      <ProfileHero
        name={profile.name}
        handle={profile.handle.toUpperCase()}
        tagline={profile.tagline}
        image={profile.image}
        spirit={profile.spirit}
        favoritesCount={profile.favoritesCount}
        theme={heroTheme}
        isFavorited={isFavorited}
        onFavorite={handleFavoriteToggle}
        onFavoritesClick={handleOpenFavoritesModal}
        isUnclaimed={isUnclaimed}
        socials={profile.socials}
        className="pt-16 md:pt-32 pb-8"
      />

      {/* ─── TABS & CONTENT ─── */}
      <div className="relative z-20 w-full bg-surface-deep min-h-screen text-white">
        <div ref={tabsRowRef} className="relative w-full">
          <div className="w-full flex justify-center py-3.5 md:py-4">
            <div className="flex items-center gap-8 md:gap-16">
              {visibleTabs.map((tab) => (
                <button
                  key={tab}
                  ref={(el) => {
                    tabRefs.current[tab] = el;
                  }}
                  onClick={() => setActiveTab(tab)}
                  className={`text-[10px] md:text-[11px] font-black tracking-[0.2em] uppercase transition-colors duration-300 ${
                    activeTab === tab
                      ? "text-white"
                      : "text-white/40 hover:text-white/70"
                  }`}
                  style={{
                    textShadow:
                      activeTab === tab
                        ? `0 0 8px ${parsedTheme.themeTextColor}99, 0 0 16px ${parsedTheme.themeTextColor}4D`
                        : "none",
                    transition: "text-shadow 0.4s ease",
                  }}
                >
                  {getTabLabel(tab)}
                </button>
              ))}
            </div>
          </div>

          <div
            className="w-full h-px"
            style={{
              background: `linear-gradient(to right, transparent 0%, rgba(255,255,255,0.08) 20%, rgba(255,255,255,0.13) 50%, rgba(255,255,255,0.08) 80%, transparent 100%)`,
            }}
          />

          {orbX !== null && (
            <motion.div
              className="absolute pointer-events-none"
              animate={{ x: orbX }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              style={{ bottom: "0px" }}
            >
              <div
                className="w-[120px] md:w-[200px] h-[56px] md:h-[64px] -translate-x-1/2"
                style={{
                  background: `radial-gradient(ellipse at 50% 100%, ${parsedTheme.themeTextColor}B3 0%, ${parsedTheme.themeTextColor}4D 40%, transparent 70%)`,
                  filter: "blur(10px)",
                  clipPath: "inset(-200px -200px 0px -200px)",
                }}
              />
            </motion.div>
          )}
        </div>

        {/* ─── TAB CONTENT ─── */}
        <div className="w-full pt-0 pb-20">
          <section className={activeTab === "THEATRE" ? "px-2 md:px-4" : "px-8 md:px-12"}>
            {activeTab === "THEATRE" && (
              <div className="mt-3">
                <UnifiedTheatre
                  works={userWorks}
                  variant="full"
                  showHeader={false}
                  disablePadding={true}
                  isLoading={isWorksLoadingMore}
                  onLoadMore={loadMoreWorks}
                  hasMore={!!worksNextCursor}
                />
              </div>
            )}

            {activeTab === "WALL" && (
              <div className="mt-4 -mx-8 md:mx-0">
                <WallFeed
                  posts={mappedWallPosts}
                  artistOverride={
                    profile
                      ? {
                          id: profile.id,
                          name: profile.name,
                          handle: profile.handle,
                          image: profile.image,
                          spirit: profile.spirit,
                          favoritesCount: profile.favoritesCount,
                        }
                      : undefined
                  }
                  themeGradient={[parsedTheme.themeTextColor, parsedTheme.themeTextColor]}
                />
              </div>
            )}


            {activeTab === "LIBRARY" && (
              <>
                {artistOriginals.length > 0 ? (
                  <>
                  <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8 gap-1.5 sm:gap-4 md:gap-5 items-stretch mt-2">
                    {artistOriginals.map((original, index) => (
                      <OriginalPosterCard
                        key={original.id}
                        original={original}
                        makers={[]}
                        stars={[]}
                        index={index}
                        onClick={() => {
                          if (isUnclaimedTalent) {
                            navigate(`/originals/${original.id}`);
                          } else {
                            setSelectedOriginalId(original.id);
                          }
                        }}
                      />
                    ))}
                  </div>
                  {!isUnclaimedTalent && libraryNextCursor && (
                    <div className="flex justify-center mt-8">
                      <button
                        type="button"
                        onClick={loadMoreLibrary}
                        disabled={isLibraryLoadingMore}
                        className="px-6 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-50 border border-white/10 text-[10px] font-black uppercase tracking-[0.2em] text-white/80 hover:text-white transition-all cursor-pointer"
                      >
                        {isLibraryLoadingMore ? "Loading..." : "Load More"}
                      </button>
                    </div>
                  )}
                  </>
                ) : (
                  <div className="py-8">
                    {isUnclaimedTalent ? (
                      <EmptyState
                        {...EMPTY_PRESETS.library}
                        sectionTitle="FILMOGRAPHY"
                        title="No Filmography Credits"
                        description="No original motion pictures are credited to this profile yet."
                        badge="NO CREDITS"
                      />
                    ) : (
                      <EmptyState {...EMPTY_PRESETS.library} />
                    )}
                  </div>
                )}
                <AnimatePresence>
                  {!isUnclaimedTalent && selectedOriginalId && (() => {
                    const selData = artistOriginals.find((o) => String(o.id) === String(selectedOriginalId));
                    return (
                      <LibraryItemSheet
                        originalId={selectedOriginalId}
                        profileId={profile?.id || "fh-001"}
                        libraryEntryId={selData?.libraryEntryId}
                        originalData={selData}
                        onClose={() => setSelectedOriginalId(null)}
                      />
                    );
                  })()}
                </AnimatePresence>
              </>
            )}
          </section>
        </div>
      </div>

      {profile?.id && (
        <FavoritesListModal
          isOpen={isFavoritesModalOpen}
          onClose={() => setIsFavoritesModalOpen(false)}
          profileId={profile.id}
          profileName={profile.name}
        />
      )}

      <AnimatePresence>
        {authNotice && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[300] px-4 py-2.5 rounded-2xl bg-[#141418]/95 border border-white/15 text-[11px] font-black uppercase tracking-widest text-white shadow-2xl backdrop-blur-xl pointer-events-none"
          >
            {authNotice}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProfilePage;
