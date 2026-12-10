import {
  motion,
  AnimatePresence,
  useSpring,
  useMotionValue,
} from "motion/react";
import React, { memo, useState, useEffect, useRef } from "react";
import { Instagram, Twitter, Youtube, Library, Heart } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { StageIcon, SpiritIcon, WorksIcon } from "../../../components/icons/AppIcons";
import { FavoriteButton } from "../../../components/FavoriteButton";
import { AdaptiveTitle } from "../../../components/AdaptiveTitle";
import { OriginalArtist } from "../../../types";
import { CreditTag } from "../tags";
import { ModalWrapper } from "../modals/ModalWrapper";
import { ArtistAvatar } from "../../../components/ArtistAvatar";
import { apiFetch, getSafeApiErrorMessage, isAuthGuardBlocked, showToast } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

interface ArtistModalData {
  profileId: string;
  profilePicture: string;
  stageName: string;
  userName: string;
  tagLine?: string;
  youtubeProfile?: string;
  twitterProfile?: string;
  instagramProfile?: string;
  spirit: number;
  colorTheme: string;
  worksCount: number;
  favoritesCount: number;
  isFavorited: boolean;
  currentPeakLibrary: number;
  currentPeakRecommendations: number;
  originals: Array<{ id: string; title: string }>;
}

// In-memory cache and in-flight request deduplication
const artistModalCache = new Map<string, ArtistModalData>();
const pendingModalRequests = new Map<string, Promise<ArtistModalData | null>>();

interface ArtistProfileProps {
  artist: OriginalArtist | null;
  onClose?: () => void;
  index?: number;
  variant?: "default" | "featured" | "inline";
  zIndex?: string;
}

export const ArtistProfile = memo(
  ({ artist, index = 0, variant = "default", onClose, zIndex = "z-[160]" }: ArtistProfileProps) => {
    const { currentArtist } = useAuth();
    const targetIdentifier = artist ? (artist.userName || artist.id) : undefined;

    const [localIsOpen, setLocalIsOpen] = useState(false);
    const [isFlipped, setIsFlipped] = useState(false);
    const [modalData, setModalData] = useState<ArtistModalData | null>(() => {
      if (targetIdentifier && artistModalCache.has(targetIdentifier)) {
        return artistModalCache.get(targetIdentifier)!;
      }
      return null;
    });
    const [isFavorited, setIsFavorited] = useState<boolean>(() => {
      if (targetIdentifier && artistModalCache.has(targetIdentifier)) {
        return !!artistModalCache.get(targetIdentifier)!.isFavorited;
      }
      return false;
    });
    const [isLoadingModal, setIsLoadingModal] = useState(false);
    
    // Support inline variant, internal click triggers, and external triggers
    const isOpen = variant === "inline" ? true : (onClose ? !!artist : localIsOpen);
    const setIsOpen = (val: boolean) => {
      if (onClose && !val) {
        onClose();
      } else {
        setLocalIsOpen(val);
      }
    };

    const isFeatured = variant === "featured";
    const portraitRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

    // Parallax Values for the portrait only
    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);
    const springX = useSpring(mouseX, { damping: 20, stiffness: 100 });
    const springY = useSpring(mouseY, { damping: 20, stiffness: 100 });

    const handleMouseMove = (e: React.MouseEvent) => {
      if (!portraitRef.current || isFlipped) return;
      const rect = portraitRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      mouseX.set((e.clientX - centerX) / 15);
      mouseY.set((e.clientY - centerY) / 15);
    };

    const handleMouseLeave = () => {
      mouseX.set(0);
      mouseY.set(0);
    };

    // Reset flip state when modal closes
    useEffect(() => {
      if (!isOpen) {
        setIsFlipped(false);
        handleMouseLeave();
      }
    }, [isOpen]);

    // Fetch ArtistModal data when open with deduplication and caching
    useEffect(() => {
      if (!isOpen || !artist) return;

      const identifier = artist.userName || artist.id;
      if (!identifier) return;

      // 1. If already cached, apply immediately without network call
      if (artistModalCache.has(identifier)) {
        const cached = artistModalCache.get(identifier)!;
        setModalData(cached);
        if (typeof cached.isFavorited === "boolean") {
          setIsFavorited(cached.isFavorited);
        }
        return;
      }

      let isMounted = true;
      setIsLoadingModal(true);

      // 2. Deduplicate in-flight requests for the same identifier
      let reqPromise = pendingModalRequests.get(identifier);
      if (!reqPromise) {
        reqPromise = apiFetch(`/profiles/modal/${encodeURIComponent(identifier)}`, { method: "GET" })
          .then(async (res) => {
            if (res.ok) {
              const json = await res.json();
              const data: ArtistModalData = json?.data ?? null;
              if (data) {
                artistModalCache.set(identifier, data);
                if (data.profileId) artistModalCache.set(data.profileId, data);
                if (data.userName) artistModalCache.set(data.userName, data);
              }
              return data;
            }
            return null;
          })
          .catch((err) => {
            console.warn("[ArtistProfile] Failed to fetch artist modal data:", err);
            return null;
          })
          .finally(() => {
            pendingModalRequests.delete(identifier);
          });

        pendingModalRequests.set(identifier, reqPromise);
      }

      reqPromise.then((data) => {
        if (!isMounted) return;
        if (data) {
          setModalData(data);
          if (typeof data.isFavorited === "boolean") {
            setIsFavorited(data.isFavorited);
          }
        }
        setIsLoadingModal(false);
      });

      return () => {
        isMounted = false;
      };
    }, [isOpen, artist?.id, artist?.userName]);

    if (!artist) return null;

    const currentName = modalData?.stageName || artist.name || "Artist";
    const currentUsername = modalData?.userName || artist.userName || "";
    const displayHandle = currentUsername
      ? (currentUsername.startsWith("@") ? currentUsername : `@${currentUsername}`)
      : (currentName ? `@${currentName.toLowerCase().replace(/\s+/g, "")}` : "@artist");
    const currentImage = modalData?.profilePicture || artist.image || "";
    const currentBio = modalData?.tagLine || artist.bio || "FrameHouse creator contributing to the cinematic evolution.";
    const currentSpirit = modalData ? modalData.spirit : artist.spirit;
    const currentWorks = modalData ? modalData.worksCount : (artist.worksCount ?? artist.works);
    const currentSocials = {
      instagram: modalData?.instagramProfile || artist.socials?.instagram,
      twitter: modalData?.twitterProfile || artist.socials?.twitter,
      youtube: modalData?.youtubeProfile || artist.socials?.youtube,
    };
    const currentOriginals: Array<{ id: string; title: string }> = modalData
      ? modalData.originals.map((item) => ({
          id: item.id,
          title: item.title,
        }))
      : (artist.workedOn || []);

    const handleProjectClick = () => {
      setIsOpen(false);
      onClose?.();
    };

    const handleFavoriteToggle = async () => {
      if (!currentArtist) {
        setIsOpen(false);
        onClose?.();
        navigate("/profile/login");
        return;
      }

      const rawTargetId = modalData?.profileId || artist?.id;
      if (!rawTargetId || !/^[0-9a-fA-F-]{36}$/.test(rawTargetId)) {
        console.warn("[ArtistProfile] Cannot favorite: valid profile UUID not available");
        return;
      }

      const nextState = !isFavorited;
      setIsFavorited(nextState);
      if (modalData) {
        const updated = { ...modalData, isFavorited: nextState };
        setModalData(updated);
        if (rawTargetId) artistModalCache.set(rawTargetId, updated);
        if (modalData.userName) artistModalCache.set(modalData.userName, updated);
      }

      try {
        const endpoint = nextState ? "/artists/favorite_artist" : "/artists/unfavorite_artist";
        const res = await apiFetch(endpoint, {
          method: "POST",
          body: JSON.stringify(rawTargetId),
        });

        if (res.ok) {
          showToast(nextState ? "Added to favorites" : "Removed from favorites", "success");
        } else {
          setIsFavorited(!nextState);
          if (modalData) {
            const reverted = { ...modalData, isFavorited: !nextState };
            setModalData(reverted);
            if (rawTargetId) artistModalCache.set(rawTargetId, reverted);
            if (modalData.userName) artistModalCache.set(modalData.userName, reverted);
          }
          if (!isAuthGuardBlocked(res)) {
            showToast(getSafeApiErrorMessage(res, "Failed to update favorite status"), "error");
          }
        }
      } catch {
        setIsFavorited(!nextState);
        if (modalData) {
          const reverted = { ...modalData, isFavorited: !nextState };
          setModalData(reverted);
          if (rawTargetId) artistModalCache.set(rawTargetId, reverted);
          if (modalData.userName) artistModalCache.set(modalData.userName, reverted);
        }
        showToast("Network error while updating favorites", "error");
      }
    };

    const cardContent = (
            <motion.div
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{
                duration: 0.8,
                type: "spring",
                damping: 20,
                stiffness: 100,
              }}
              style={{ transformStyle: "preserve-3d" }}
              onClick={(e) => {
                e.stopPropagation();
                // Prevent flipping if an interactive element (like CreditTag or Social Link or Button) was clicked
                const target = e.target as HTMLElement;
                if (target.closest("button") || target.closest("a")) return;
                setIsFlipped(!isFlipped);
              }}
              className="relative w-full h-full cursor-pointer"
            >
              {/* FRONT SIDE (RESTORED CLASSIC ID CARD) */}
              <div
                className={`w-full backface-hidden ${isFlipped ? "pointer-events-none" : ""}`}
                style={{ backfaceVisibility: "hidden" }}
              >
                <div className="relative w-full rounded-[32px] overflow-hidden bg-white/[0.03] border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.37)] flex flex-col backdrop-blur-xl">
                  {/* Card Header */}
                  <div className="p-6 pb-2 flex justify-between items-start z-10">
                    <div className="flex flex-col items-start">
                      <span className="text-[10px] font-black tracking-[0.3em] text-white/40 uppercase">
                        Artist Stage
                      </span>
                      <span className="text-[9px] font-mono text-white/35 mt-0.5 tracking-wider">
                        {displayHandle}
                      </span>
                    </div>

                    {/* Visit Profile Button (Top Right) */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsOpen(false);
                        onClose?.();
                        navigate(`/profile/${currentUsername || artist.id}`);
                      }}
                      className="bg-[#f0f0f0] text-[#111] px-4 py-2 rounded-xl font-black text-[9px] uppercase tracking-[0.2em] hover:bg-white hover:scale-105 transition-all shadow-xl backdrop-blur-md cursor-pointer pointer-events-auto"
                    >
                      Visit
                    </button>
                  </div>

                  {/* Portrait Section (Identity Frame) */}
                  <div className="px-6 py-4 z-10 flex items-center justify-center gap-2 sm:gap-6 overflow-hidden">
                    {/* Left side Vertical Username */}
                    <div className="flex flex-col items-center gap-4 opacity-25 select-none shrink-0">
                      <div className="w-[1px] h-10 sm:h-12 bg-white" />
                      <span className="[writing-mode:vertical-rl] rotate-180 text-[7px] sm:text-[8px] font-mono tracking-[0.4em] uppercase text-white whitespace-nowrap">
                        {displayHandle}
                      </span>
                      <div className="w-[1px] h-10 sm:h-12 bg-white" />
                    </div>

                    {/* Portrait */}
                    <div className="perspective-1000 w-48 sm:w-64 shrink-0">
                      <motion.div
                        ref={portraitRef}
                        onMouseMove={handleMouseMove}
                        onMouseLeave={handleMouseLeave}
                        style={{ rotateX: springY, rotateY: springX }}
                        className="relative aspect-square w-full rounded-2xl overflow-hidden border border-white/10 group bg-black/20 shadow-2xl"
                      >
                        <ArtistAvatar
                          src={currentImage}
                          name={currentName}
                          size={240}
                          className="w-full h-full rounded-2xl"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                      </motion.div>
                    </div>

                    {/* Right side Vertical Username */}
                    <div className="flex flex-col items-center gap-4 opacity-25 select-none shrink-0">
                      <div className="w-[1px] h-10 sm:h-12 bg-white" />
                      <span className="[writing-mode:vertical-rl] rotate-180 text-[7px] sm:text-[8px] font-mono tracking-[0.4em] uppercase text-white whitespace-nowrap">
                        {displayHandle}
                      </span>
                      <div className="w-[1px] h-10 sm:h-12 bg-white" />
                    </div>
                  </div>

                  {/* Bio Section */}
                  <div className="px-8 py-2 text-center z-10">
                    <h2 className="text-2xl font-black uppercase tracking-tighter text-white mb-2 leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]">
                      {currentName}
                    </h2>
                    <div className="h-px w-12 bg-white/10 mx-auto my-4" />
                    <p className="text-[11px] font-medium text-white/50 leading-relaxed max-w-[90%] mx-auto line-clamp-3 italic">
                      "
                      {currentBio}
                      "
                    </p>
                  </div>

                  {/* Stats Section */}
                  <div className="mt-6 mx-6 p-4 rounded-xl bg-white/5 border border-white/5 flex justify-around items-center z-10">
                    <div className="flex flex-col items-center">
                      <span className="text-[8px] font-bold uppercase tracking-[0.2em] text-white/30 mb-1">
                        Spirit
                      </span>
                      <div className="flex items-center gap-2">
                        <SpiritIcon className="w-3 h-3 text-white/80" />
                        <span className="text-sm font-black text-white">
                          {currentSpirit}
                        </span>
                      </div>
                    </div>

                    <div className="w-px h-6 bg-white/10" />

                    <div className="flex flex-col items-center justify-center">
                      <FavoriteButton
                        isFavorited={isFavorited}
                        onFavorite={handleFavoriteToggle}
                        activeColor="#B45309"
                        iconSize={20}
                        className="p-1"
                      />
                    </div>

                    <div className="w-px h-6 bg-white/10" />

                    <div className="flex flex-col items-center">
                      <span className="text-[8px] font-bold uppercase tracking-[0.2em] text-white/30 mb-1">
                        Works
                      </span>
                      <div className="flex items-center gap-2">
                        <WorksIcon className="w-3 h-3 text-white/80" />
                        <span className="text-sm font-black text-white">
                          {currentWorks}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Social Footer */}
                  <div className="p-8 flex justify-center items-center gap-8 z-10">
                    {currentSocials.instagram && (
                      <a
                        href={`https://instagram.com/${currentSocials.instagram.replace("@", "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-white/40 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-xl"
                      >
                        <Instagram size={18} />
                      </a>
                    )}
                    {currentSocials.twitter && (
                      <a
                        href={`https://twitter.com/${currentSocials.twitter.replace("@", "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-white/40 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-xl"
                      >
                        <Twitter size={18} />
                      </a>
                    )}
                    {currentSocials.youtube && (
                      <a
                        href={`https://youtube.com/@${currentSocials.youtube.replace("@", "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-white/40 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-xl"
                      >
                        <Youtube size={20} />
                      </a>
                    )}
                  </div>
                  <div className="h-1 bg-gradient-to-r from-white/20 via-white/10 to-white/20 w-full" />
                </div>
              </div>

              {/* BACK SIDE (THE NEON VAULT) */}
              <div
                className={`absolute inset-0 w-full h-full rotate-y-180 backface-hidden ${!isFlipped ? "pointer-events-none" : ""}`}
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                }}
              >
                <div className="relative w-full h-full rounded-[32px] overflow-hidden bg-white/[0.03] border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.37)] flex flex-col backdrop-blur-xl">
                  <div className="p-6 pb-2 flex justify-between items-start z-10">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black tracking-[0.3em] text-white/40 uppercase">
                        Credit Gallery
                      </span>
                      <span className="text-[9px] font-mono text-white/35 mt-0.5 tracking-wider">
                        {displayHandle}
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 px-8 py-10 flex flex-col justify-start items-center gap-6 z-10 overflow-y-auto no-scrollbar">
                    <div className="space-y-4 w-full">
                      <div className="flex items-center justify-center gap-2 mb-6">
                        <Library className="w-3 h-3 text-white/20" />
                        <h3 className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/20 text-center">
                          Collected Originals
                        </h3>
                      </div>

                      <div 
                        className="flex flex-row flex-wrap justify-center gap-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {currentOriginals.map((project, pIdx) => (
                          <CreditTag
                            key={`${project.id}-${pIdx}`}
                            id={project.id}
                            title={project.title}
                            index={pIdx}
                            onClick={handleProjectClick}
                          />
                        ))}

                        {currentOriginals.length === 0 && (
                          <p className="text-[9px] uppercase tracking-[0.3em] text-white/20 italic text-center">
                            No public records found
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-8 flex items-center justify-center border-t border-white/5 bg-white/[0.02]">
                    <p className="text-[10px] font-medium text-white/40 italic text-center leading-relaxed">
                      "Cinema is a matter of what's in the frame and what's
                      out."
                    </p>
                  </div>

                  <div className="h-1 bg-gradient-to-r from-transparent via-white/10 to-transparent w-full" />
                </div>
              </div>
            </motion.div>
    );

    return (
      <>
        {/* CARD TRIGGER - Film Strip Style (Only show if not an external modal) */}
        {variant !== "inline" && !onClose && (
          <motion.div
            onClick={() => setIsOpen(true)}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: (index % 5) * 0.05 }}
            className={`group relative overflow-hidden cursor-pointer ${isFeatured ? "min-h-[84px] md:min-h-[96px]" : "min-h-[88px]"}`}
          >
            <div className="flex h-full items-center gap-2.5 px-1.5 py-2">
              <div
                className={`shrink-0 overflow-hidden rounded-xl ${isFeatured ? "h-10 w-10 md:h-14 md:w-14" : "h-12 w-12 md:h-11 md:w-11"}`}
              >
                <ArtistAvatar
                  src={artist.image}
                  name={artist.name}
                  size={56}
                  className="h-full w-full rounded-xl"
                />
              </div>

              <div
                className={`min-w-0 ${isFeatured ? "space-y-0.5 md:space-y-1" : "space-y-1"}`}
              >
                <AdaptiveTitle
                  title={artist.name}
                  as="h4"
                  multiWordClass={isFeatured ? "text-xs md:text-base" : "text-sm md:text-[15px]"}
                  singleWordClamp={isFeatured ? "clamp(0.75rem, 4vw, 1.1rem)" : "clamp(0.8rem, 3.5vw, 1rem)"}
                  className="tracking-tight"
                />

                <div
                  className={`flex items-center ${isFeatured ? "gap-3 md:gap-5" : "gap-3 md:gap-4"}`}
                >
                  <div>
                    <p
                      className={`mb-0.5 flex items-center gap-1 font-bold uppercase tracking-[0.2em] text-white/30 ${isFeatured ? "text-[7px] md:text-[9px]" : "text-[8px]"}`}
                    >
                      <SpiritIcon
                        className={` ${isFeatured ? "h-2 w-2 md:h-3 md:w-3" : "h-3 w-3"}`}
                      />
                      Spirit
                    </p>
                    <p
                      className={`font-bold text-white ${isFeatured ? "text-[10px] md:text-sm" : "text-xs md:text-sm"}`}
                    >
                      {artist.spirit}
                    </p>
                  </div>
                  <div>
                    <p
                      className={`mb-0.5 flex items-center gap-1 font-bold uppercase tracking-[0.2em] text-white/30 ${isFeatured ? "text-[7px] md:text-[9px]" : "text-[8px]"}`}
                    >
                      <WorksIcon
                        className={` ${isFeatured ? "h-2 w-2 md:h-3 md:w-3" : "h-3 w-3"}`}
                      />
                      Works
                    </p>
                    <p
                      className={`font-bold text-white ${isFeatured ? "text-[10px] md:text-sm" : "text-xs md:text-sm"}`}
                    >
                      {artist.works}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {variant === "inline" ? (
          <div className="perspective-2000 w-full max-w-[340px] sm:max-w-[380px] h-fit mx-auto my-auto pointer-events-auto">
            {cardContent}
          </div>
        ) : (
          <ModalWrapper 
            isOpen={isOpen} 
            onClose={() => setIsOpen(false)}
            className="bg-black/80 backdrop-blur-xl"
            zIndex={zIndex}
          >
            <div className="perspective-2000 w-full max-w-[340px] sm:max-w-[380px] h-fit">
              {cardContent}
            </div>
          </ModalWrapper>
        )}
      </>
    );
  },
);
