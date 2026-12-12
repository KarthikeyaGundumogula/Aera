import { useEffect, useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PosterImage } from "../../../components/PosterImage";
import { SurgeBars } from "../../../components/SurgeBars";
import { formatRelativeTime } from "@/utils/time";
import {
  getDailyTargetRoute,
  type DailyMemberDto,
  type DailySignalType,
} from "./dailiesData";

interface DailiesViewerProps {
  members: DailyMemberDto[];
  activeMemberIndex: number;
  activeItemIndex: number;
  onChangeMember: (memberIndex: number, itemIndex?: number) => void;
  onChangeItem: (itemIndex: number) => void;
  onClose: () => void;
}

const SIGNAL_META: Record<
  DailySignalType,
  {
    label: string;
    ctaLabel: string;
    dotClass: string;
    textClass: string;
  }
> = {
  favorited: {
    label: "FAVORITED",
    ctaLabel: "VIEW ORIGINAL",
    dotClass: "bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.7)]",
    textClass: "text-rose-300",
  },
  breakdown: {
    label: "BREAKDOWN",
    ctaLabel: "READ BREAKDOWN",
    dotClass: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]",
    textClass: "text-amber-300",
  },
  thought: {
    label: "THOUGHT",
    ctaLabel: "READ THOUGHT",
    dotClass: "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.7)]",
    textClass: "text-sky-300",
  },
  recommended: {
    label: "RECOMMENDED",
    ctaLabel: "VIEW RECOMMENDATION",
    dotClass: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]",
    textClass: "text-emerald-300",
  },
};

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function DailiesViewer({
  members,
  activeMemberIndex,
  activeItemIndex,
  onChangeMember,
  onChangeItem,
  onClose,
}: DailiesViewerProps) {
  const navigate = useNavigate();
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [navAxis, setNavAxis] = useState<{ axis: "x" | "y"; dir: 1 | -1 }>({
    axis: "y",
    dir: 1,
  });

  const member = members[activeMemberIndex];
  const item = member?.items[activeItemIndex];

  const handleNext = useCallback(() => {
    if (!member) return;
    if (activeItemIndex < member.items.length - 1) {
      setNavAxis({ axis: "y", dir: 1 });
      onChangeItem(activeItemIndex + 1);
    } else if (activeMemberIndex < members.length - 1) {
      setNavAxis({ axis: "x", dir: 1 });
      onChangeMember(activeMemberIndex + 1, 0);
    } else {
      onClose();
    }
  }, [
    member,
    activeItemIndex,
    activeMemberIndex,
    members.length,
    onChangeItem,
    onChangeMember,
    onClose,
  ]);

  const handlePrev = useCallback(() => {
    if (!member) return;
    if (activeItemIndex > 0) {
      setNavAxis({ axis: "y", dir: -1 });
      onChangeItem(activeItemIndex - 1);
    } else if (activeMemberIndex > 0) {
      const prevMember = members[activeMemberIndex - 1];
      setNavAxis({ axis: "x", dir: -1 });
      onChangeMember(activeMemberIndex - 1, Math.max(0, prevMember.items.length - 1));
    }
  }, [member, activeItemIndex, activeMemberIndex, members, onChangeItem, onChangeMember]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      }
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose, handleNext, handlePrev]);

  if (!member || !item) return null;

  const signal = SIGNAL_META[item.signalType];
  const hasAvatar = Boolean(member.profilePicture && member.profilePicture.trim());
  const hasScore =
    item.surgeScore !== null &&
    item.peakSnapshot !== null &&
    item.peakSnapshot > 0 &&
    item.surgeScore > 0;
  const pct = hasScore
    ? Math.round((item.surgeScore! / item.peakSnapshot!) * 100)
    : 0;
  const peakCrossed = hasScore && item.surgeScore! >= item.peakSnapshot!;

  const subtitleParts = [item.releaseYear, item.director].filter(Boolean);
  const targetRoute = getDailyTargetRoute(item);

  const slideInitial =
    navAxis.axis === "x"
      ? { opacity: 0, x: navAxis.dir * 24 }
      : { opacity: 0, y: navAxis.dir * 16 };
  const slideExit =
    navAxis.axis === "x"
      ? { opacity: 0, x: navAxis.dir * -24 }
      : { opacity: 0, y: navAxis.dir * -16 };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: EASE_OUT }}
      className="fixed inset-0 z-50 flex flex-col bg-black text-white h-[100dvh] w-full overflow-hidden select-none"
      onTouchStart={(e) => {
        const touch = e.touches[0];
        if (touch) {
          touchStart.current = { x: touch.clientX, y: touch.clientY };
        }
      }}
      onTouchEnd={(e) => {
        if (!touchStart.current) return;
        const touch = e.changedTouches[0];
        if (!touch) return;
        const dx = touch.clientX - touchStart.current.x;
        const dy = touch.clientY - touchStart.current.y;
        touchStart.current = null;

        if (Math.abs(dy) > Math.abs(dx)) {
          if (dy > 85) {
            onClose();
          } else if (dy < -45) {
            handleNext();
          }
        } else {
          if (dx < -45) handleNext();
          if (dx > 45) handlePrev();
        }
      }}
      role="region"
      aria-label={`${member.stageName} Dailies`}
    >
      <div className="mx-auto flex h-full w-full max-w-md flex-col justify-between px-5 pt-[max(0.875rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
        {/* ── 1. MINIMAL TOP BAR ── */}
        <header className="flex items-center justify-between gap-3 shrink-0 py-1 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={onClose}
              className="flex h-10 w-10 -ml-2 items-center justify-center rounded-full text-white/75 hover:text-white transition-colors cursor-pointer shrink-0"
              aria-label="Back to Hall"
            >
              <ArrowLeft className="w-5 h-5" />
            </motion.button>

            <div className="flex items-center gap-2.5 min-w-0">
              {hasAvatar ? (
                <img
                  src={member.profilePicture}
                  alt={member.stageName}
                  className="h-7 w-7 rounded-lg object-cover object-top border border-white/15 shrink-0"
                />
              ) : (
                <div className="h-7 w-7 rounded-lg border border-white/10 bg-[#161514] flex items-center justify-center shrink-0">
                  <span className="text-[9px] font-black tracking-tight">
                    <span className="text-white/90">F</span>
                    <span className="text-white/35">H</span>
                  </span>
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-black uppercase tracking-[0.14em] text-white/95 truncate">
                  {member.stageName}
                </p>
                <p className="text-[10px] font-mono text-white/40 truncate">
                  {formatRelativeTime(item.createdAt, true)}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className={`h-1.5 w-1.5 rounded-full ${signal.dotClass}`} />
            <span
              className={`text-[9px] font-black uppercase tracking-[0.22em] ${signal.textClass}`}
            >
              {signal.label}
            </span>
          </div>
        </header>

        {/* ── 2. CONTACT SHEET STAGE ── */}
        <div className="relative flex-1 flex items-center justify-center my-2 min-h-0">
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-64 w-48 rounded-full bg-amber-500/[0.08] blur-[80px]" />
          </div>

          <button
            onClick={handlePrev}
            aria-label="Previous Daily"
            className="absolute inset-y-0 left-0 w-[30%] z-10 cursor-pointer focus:outline-none"
          />
          <button
            onClick={handleNext}
            aria-label="Next Daily"
            className="absolute inset-y-0 right-8 left-[30%] z-10 cursor-pointer focus:outline-none"
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={`${member.id}-${item.id}`}
              initial={slideInitial}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={slideExit}
              transition={{ duration: 0.19, ease: EASE_OUT }}
              className="relative z-0 flex items-center justify-center w-full pr-4"
            >
              <motion.div
                initial={{ scale: 0.97 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.24, ease: EASE_OUT }}
                className="relative aspect-[2/3] h-[44dvh] max-h-[380px] min-h-[240px] rounded-2xl overflow-hidden border border-white/15 bg-[#0a0908] shadow-[0_24px_70px_rgba(0,0,0,0.95)]"
              >
                <PosterImage
                  src={item.posterUrl}
                  alt={item.originalTitle}
                  info={subtitleParts.join(" · ") || undefined}
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15" />
              </motion.div>
            </motion.div>
          </AnimatePresence>

          {/* Right-Edge Artistic Circle — Line — Circle Reel Rail */}
          <nav
            className="absolute right-0 inset-y-0 flex flex-col items-center justify-center z-20"
            aria-label="Dailies reel index"
          >
            {member.items.map((nodeItem, idx) => {
              const isActive = idx === activeItemIndex;
              const isPast = idx < activeItemIndex;

              return (
                <div key={`${nodeItem.signalType}-${nodeItem.id}`} className="flex flex-col items-center">
                  <button
                    onClick={() => {
                      setNavAxis({ axis: "y", dir: idx >= activeItemIndex ? 1 : -1 });
                      onChangeItem(idx);
                    }}
                    aria-label={`Daily ${idx + 1}: ${nodeItem.originalTitle}`}
                    className="relative flex items-center justify-center w-8 h-6 cursor-pointer focus:outline-none group"
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="dailies-active-reticle"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#F59E0B] bg-black shadow-[0_0_12px_rgba(245,158,11,0.45)]"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                      </motion.span>
                    ) : (
                      <span
                        className={`block h-2 w-2 rounded-full transition-all duration-200 ${
                          isPast
                            ? "bg-white/75 group-hover:bg-white"
                            : "border border-white/35 bg-black group-hover:border-white/70"
                        }`}
                      />
                    )}
                  </button>

                  {idx < member.items.length - 1 && (
                    <span
                      className={`block w-px h-5 rounded-full transition-colors duration-300 ${
                        isPast
                          ? "bg-gradient-to-b from-white/55 to-white/25"
                          : "bg-white/15"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* ── 3. ESSENTIAL PEEK FOOTER ── */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`meta-${member.id}-${item.id}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="shrink-0 flex flex-col gap-4 z-20"
          >
            <div className="flex items-end justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white leading-none truncate">
                  {item.originalTitle}
                </h1>
                {subtitleParts.length > 0 && (
                  <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-white/40 mt-1.5 truncate">
                    {subtitleParts.join(" · ")}
                  </p>
                )}
                {item.teaser && (
                  <p className="text-xs text-white/55 truncate mt-2">
                    “{item.teaser}”
                  </p>
                )}
              </div>

              {hasScore && (
                <div className="shrink-0 flex flex-col items-end">
                  <span
                    className="text-2xl font-black leading-none tracking-tighter tabular-nums"
                    style={{ color: "#EF4444" }}
                  >
                    {pct}%
                  </span>
                  <div className="mt-2">
                    <SurgeBars
                      score={item.surgeScore!}
                      highestScore={item.peakSnapshot!}
                      colorVariant="amber"
                      size="md"
                    />
                  </div>
                  {peakCrossed && (
                    <span
                      className="mt-1.5 text-[8px] font-black uppercase tracking-[0.18em] text-emerald-400"
                      style={{ textShadow: "0 0 8px rgba(52,211,153,0.5)" }}
                    >
                      ↑ Peak
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* ── 4. THUMB-ZONE PRIMARY CTA ── */}
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                onClose();
                navigate(targetRoute);
              }}
              className="w-full h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#F59E0B]/90 text-black text-xs font-black uppercase tracking-[0.22em] transition-colors cursor-pointer"
            >
              {signal.ctaLabel}
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
