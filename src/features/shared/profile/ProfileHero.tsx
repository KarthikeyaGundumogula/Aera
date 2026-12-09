import { useId, useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Users, Heart, Share2, Instagram, Twitter, Youtube, ShieldAlert, Info } from "lucide-react";
import { SpiritIcon } from "../../../components/icons/AppIcons";
import { FavoriteButton } from "../../../components/FavoriteButton";
import { ArtistAvatar } from "../../../components/ArtistAvatar";

interface ProfileHeroProps {
  name: string;
  handle: string;
  tagline: string;
  image: string;
  spirit?: number | string;
  favoritesCount?: number | string;
  theme?: {
    nameGradient: [string, string];
  };
  imagePosition?: string;
  isFavorited?: boolean;
  onFavorite?: () => void;
  onFavoritesClick?: () => void;
  className?: string;
  scale?: number;
  showGradient?: boolean;
  socials?: {
    instagram?: string;
    twitter?: string;
    youtube?: string;
  };
  hideMetrics?: boolean;
  hideActions?: boolean;
  isUnclaimed?: boolean;
  onImagePositionChange?: (pos: string) => void;
  leftFlankContent?: React.ReactNode;
}

export function ProfileHero({
  name,
  handle,
  tagline,
  image,
  spirit = 0,
  favoritesCount = 0,
  theme = {
    nameGradient: ["#fac107", "#fac107"],
  },
  imagePosition = "50% 0%",
  isFavorited = false,
  onFavorite,
  onFavoritesClick,
  className = "",
  scale = 1,
  showGradient = true,
  socials,
  portraitOverlay,
  hideMetrics = false,
  hideActions = false,
  isUnclaimed = false,
  onImagePositionChange,
  leftFlankContent,
}: ProfileHeroProps & { portraitOverlay?: React.ReactNode }) {
  const gradientId = `profileHeroGradient-${useId()}`;
  const [showUnclaimedInfo, setShowUnclaimedInfo] = useState(false);
  const unclaimedBadgeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showUnclaimedInfo) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (unclaimedBadgeRef.current && !unclaimedBadgeRef.current.contains(e.target as Node)) {
        setShowUnclaimedInfo(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowUnclaimedInfo(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [showUnclaimedInfo]);
  const isUuid = (str?: string) => typeof str === "string" && /^[0-9a-fA-F-]{36}$/.test(str.trim());
  const cleanHandleStr = handle && !isUuid(handle)
    ? (handle.startsWith("@") ? handle : `@${handle}`)
    : name && !isUuid(name)
    ? `@${name.toLowerCase().replace(/\s+/g, "")}`
    : "@ARTIST";

  return (
    <div 
      className={`relative z-30 w-full flex flex-col items-center overflow-hidden transition-all duration-700 ${className}`}
      style={{ transform: `scale(${scale})`, transformOrigin: "top center" }}
    >
      {/* Profile-Hero Level Amber Flare Effect */}
      <AnimatePresence>
        {isFavorited && (
          <motion.div
            key="hero-amber-flare"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: [0, 0.6, 0], scale: [0.8, 1.1, 1] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, ease: "easeOut", opacity: { times: [0, 0.2, 1] } }}
            className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-[#B45309]/30 blur-[150px] rounded-xl pointer-events-none z-0"
          />
        )}
      </AnimatePresence>
      {/* 5-Row Fractional Grid (Strictly for Name and Portrait) */}
      <div className="relative w-full h-[35vh] md:h-[50vh] grid grid-cols-1 grid-rows-5 justify-items-center items-stretch mt-4 md:mt-0">
        {/* Rows 1, 2, 3: Background Username */}
        <div className="col-start-1 row-start-1 row-end-4 w-full h-full max-w-[95%] z-0 pointer-events-none">
          <svg
            className="w-full h-full"
            viewBox="0 0 1000 180"
            preserveAspectRatio="none"
            style={{ opacity: 1 }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={theme.nameGradient[0]} />
                <stop offset="100%" stopColor={theme.nameGradient[1]} />
              </linearGradient>
            </defs>
            <text
              x="500"
              y="150"
              fontFamily='-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
              fontSize="168"
              fontWeight="900"
              fill={`url(#${gradientId})`}
              textAnchor="middle"
              textLength="1000"
              lengthAdjust="spacingAndGlyphs"
              className="uppercase select-none"
            >
              {name || "ARTIST"}
            </text>
          </svg>
        </div>

        {/* Rows 3, 4, 5: Profile Picture (Dynamic aspect-square fit matching inner image) */}
        <div className="col-start-1 row-start-3 row-end-6 relative z-10 h-full flex items-center justify-center">
          {/* Left Flank slot (e.g. for Pan Y Slider) */}
          {leftFlankContent && (
            <div className="absolute -left-12 md:-left-16 top-1/2 -translate-y-1/2 z-20">
              {leftFlankContent}
            </div>
          )}

          <div className="relative h-full aspect-square max-w-full overflow-hidden rounded-2xl shadow-2xl border border-white/10 bg-white/5 flex items-center justify-center">
            <ArtistAvatar
              src={image}
              name={name}
              size={300}
              imagePosition={imagePosition}
              className="w-full h-full rounded-2xl"
            />
            
            {/* Absolute Centered Portrait Overlay */}
            {portraitOverlay && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 z-20">
                {portraitOverlay}
              </div>
            )}
          </div>

          {/* Avant-Garde Floating Vertical Social Instrument */}
          {socials && (Object.keys(socials).length > 0) && (
            <div className="absolute -right-12 md:-right-16 top-1/2 -translate-y-1/2 flex flex-col items-center gap-4 py-4 z-20 group">
              {socials.instagram && (
                <a
                  href={`https://instagram.com/${socials.instagram.replace("@", "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white/40 hover:text-white hover:scale-125 transition-all p-2"
                  title="Instagram"
                >
                  <Instagram size={18} />
                </a>
              )}
              {socials.twitter && (
                <a
                  href={`https://twitter.com/${socials.twitter.replace("@", "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white/40 hover:text-white hover:scale-125 transition-all p-2"
                  title="X / Twitter"
                >
                  <Twitter size={18} />
                </a>
              )}
              {socials.youtube && (
                <a
                  href={`https://youtube.com/@${socials.youtube.replace("@", "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white/40 hover:text-white hover:scale-125 transition-all p-2"
                  title="YouTube"
                >
                  <Youtube size={20} />
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Dedicated Tagline & Metrics Block */}
      <div className="relative z-20 w-full flex flex-col items-center px-8 mt-6 space-y-3">
        <div className="w-full text-center flex flex-col items-center gap-3">
          {/* Minimalist Handle Display */}
          <div className="flex items-center gap-4">
            <div className="w-8 h-[1px] bg-white/20" />
            <span className="text-[10px] font-mono tracking-[0.6em] uppercase text-white/60 drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]">
              {cleanHandleStr}
            </span>
            <div className="w-8 h-[1px] bg-white/20" />
          </div>

          <p
            className="text-base md:text-xl font-serif tracking-tight text-white/90 leading-none bg-transparent"
          >
            {tagline || "The Art of Cinema"}
          </p>

          {isUnclaimed && (
            <div ref={unclaimedBadgeRef} className="relative inline-flex items-center pt-1">
              <button
                type="button"
                onClick={() => setShowUnclaimedInfo((prev) => !prev)}
                aria-expanded={showUnclaimedInfo}
                aria-label="Unclaimed profile info"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/30 text-[9px] font-black uppercase tracking-[0.25em] text-amber-300 transition-colors cursor-pointer"
              >
                <ShieldAlert className="w-3 h-3 text-amber-400" />
                <span>Unclaimed Profile</span>
                <Info className="w-3 h-3 text-amber-300/80 ml-0.5" />
              </button>

              <AnimatePresence>
                {showUnclaimedInfo && (
                  <motion.div
                    initial={{ opacity: 0, y: -4, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.96 }}
                    transition={{ duration: 0.16, ease: "easeOut" }}
                    role="tooltip"
                    className="absolute top-full left-1/2 -translate-x-1/2 mt-2 z-50 w-64 sm:w-72 px-3.5 py-2.5 rounded-xl bg-black/90 backdrop-blur-xl border border-amber-500/25 shadow-[0_12px_32px_rgba(0,0,0,0.65)] text-[11px] text-white/75 leading-relaxed text-center"
                  >
                    This profile is seeded from film credits and has not been claimed by the artist yet.
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Bottom Half: Centered Metrics & Actions Row */}
        {(!hideActions) && (
          <div className="w-full flex justify-center z-20">
            <div className="flex items-center justify-center gap-6 px-7 py-3 rounded-2xl bg-black/40 border border-white/10 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
              
              {/* Spirit Metric */}
              {!hideMetrics && spirit && (
                <div className="flex items-center gap-2.5" title="Spirit Points">
                  <SpiritIcon className="w-6 h-6 text-white/80" />
                  <span className="font-mono text-xl font-bold tracking-tighter text-white pt-0.5">
                    {spirit}
                  </span>
                </div>
              )}

              {(!hideMetrics && spirit) && <div className="w-px h-6 bg-white/15" />}

              {/* Favorite Action & Metric */}
              <div
                className="flex items-center gap-2.5"
                title={onFavoritesClick ? "Tap to favorite · Hold to view favorites" : "Favorites"}
              >
                <FavoriteButton
                  isFavorited={isFavorited}
                  onFavorite={onFavorite}
                  onLongPress={onFavoritesClick}
                  activeColor={theme.nameGradient[0]}
                  iconSize={24}
                  className="p-0"
                />
                <span className="font-mono text-xl font-bold tracking-tighter text-white pt-0.5">
                  {favoritesCount}
                </span>
              </div>

            </div>
          </div>
        )}
      </div>

      {/* Global Bottom Gradient */}
      {showGradient && (
        <div
          className="absolute bottom-0 left-0 w-full h-[30vh] md:h-[40vh] pointer-events-none z-10"
          style={{
            background: `linear-gradient(to bottom, transparent, #050505)`,
          }}
        />
      )}
    </div>
  );
}
