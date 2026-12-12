import { useEffect } from "react";
import { motion } from "motion/react";
import { Clock, Eye, ArrowUpRight, X, Loader2 } from "lucide-react";
import { PosterImage } from "@/components/PosterImage";

interface LedgerStatusModalProps {
  title: string;
  coverImage?: string;
  releaseYear?: string;
  isBusy: boolean;
  busyChoice: "WANT_TO_WATCH" | "WATCHED" | null;
  onSelect: (status: "WANT_TO_WATCH" | "WATCHED") => void;
  onClose: () => void;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function LedgerStatusModal({
  title,
  coverImage,
  releaseYear,
  isBusy,
  busyChoice,
  onSelect,
  onClose,
}: LedgerStatusModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isBusy) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isBusy, onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16, ease: EASE_OUT }}
      onClick={() => !isBusy && onClose()}
      className="fixed inset-0 z-[150] flex items-start justify-end bg-black/75 backdrop-blur-sm pt-16 sm:pt-20 px-4 sm:px-6"
      role="dialog"
      aria-modal="true"
      aria-label="Log to Ledger"
    >
      <motion.div
        initial={{ opacity: 0, y: -8, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -6, scale: 0.95 }}
        transition={{ duration: 0.2, ease: EASE_OUT }}
        style={{ transformOrigin: "top right" }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[336px] rounded-tl-2xl rounded-bl-2xl rounded-br-2xl rounded-tr-sm border border-white/15 bg-[#070605] p-4 shadow-[0_28px_90px_rgba(0,0,0,0.95)] overflow-hidden"
      >
        {/* Subtle top-right amber filament accent */}
        <div className="pointer-events-none absolute -top-12 -right-12 h-28 w-28 rounded-full bg-amber-500/15 blur-2xl" />

        {/* Film-Gate Header Strip */}
        <div className="relative flex items-center justify-between gap-3 pb-3.5 mb-3.5 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-10 w-7 rounded-md overflow-hidden border border-white/15 bg-[#12100e] shrink-0">
              <PosterImage
                src={coverImage}
                alt={title}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                <span className="text-[8px] font-mono uppercase tracking-[0.28em] text-white/45">
                  Ledger Cue
                </span>
              </div>
              <h3 className="text-xs font-black uppercase tracking-tight text-white truncate mt-0.5">
                {title}
                {releaseYear ? (
                  <span className="text-white/35 font-mono text-[10px] ml-1.5">
                    {releaseYear}
                  </span>
                ) : null}
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isBusy}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-white/50 hover:text-white hover:bg-white/10 disabled:opacity-30 transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Dual-Chamber Film-Frame Selector */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Chamber 01: Plan to Watch */}
          <motion.button
            whileTap={{ scale: 0.96 }}
            disabled={isBusy}
            onClick={() => onSelect("WANT_TO_WATCH")}
            className="group relative flex flex-col justify-between min-h-[128px] p-3.5 rounded-xl border border-white/10 bg-[#0d0c0b] hover:border-white/30 hover:bg-[#13110f] text-left transition-all disabled:opacity-50 cursor-pointer overflow-hidden"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-[9px] font-mono text-white/30 tracking-widest">
                01
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-white/70 group-hover:text-white transition-colors">
                {isBusy && busyChoice === "WANT_TO_WATCH" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Clock className="w-3.5 h-3.5" />
                )}
              </div>
            </div>

            <div className="mt-4">
              <p className="text-[11px] font-black uppercase tracking-[0.12em] text-white/90 leading-tight">
                Plan to
                <br />
                Watch
              </p>
              <div className="mt-2.5 pt-2 border-t border-dashed border-white/10 flex items-center justify-between">
                <span className="text-[8px] font-mono uppercase tracking-[0.2em] text-white/35 group-hover:text-white/60 transition-colors">
                  Queue
                </span>
                <ArrowUpRight className="w-3 h-3 text-white/25 group-hover:text-white/60 transition-colors" />
              </div>
            </div>
          </motion.button>

          {/* Chamber 02: Watched (Amber Darkroom) */}
          <motion.button
            whileTap={{ scale: 0.96 }}
            disabled={isBusy}
            onClick={() => onSelect("WATCHED")}
            className="group relative flex flex-col justify-between min-h-[128px] p-3.5 rounded-xl border border-amber-500/35 bg-gradient-to-b from-amber-500/[0.14] via-amber-500/[0.04] to-[#0b0907] hover:border-amber-400/60 hover:shadow-[0_0_26px_rgba(245,158,11,0.18)] text-left transition-all disabled:opacity-50 cursor-pointer overflow-hidden"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-[9px] font-mono text-amber-400/70 tracking-widest">
                02
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500 text-black shadow-[0_0_14px_rgba(245,158,11,0.35)]">
                {isBusy && busyChoice === "WATCHED" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
              </div>
            </div>

            {/* Mini Resonance Signal Motif */}
            <div className="my-2 flex items-end gap-[2.5px] opacity-55 group-hover:opacity-95 transition-opacity">
              {[5, 8, 11, 14, 17, 20].map((h, i) => (
                <span
                  key={i}
                  style={{ height: h }}
                  className={`w-[2.5px] rounded-full ${
                    i >= 4 ? "bg-amber-400" : "bg-amber-200/70"
                  }`}
                />
              ))}
            </div>

            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.12em] text-white leading-tight">
                Watched
              </p>
              <div className="mt-2 pt-2 border-t border-dashed border-amber-500/25 flex items-center justify-between">
                <span className="text-[8px] font-mono uppercase tracking-[0.18em] text-amber-300/85">
                  Score &amp; Log
                </span>
                <ArrowUpRight className="w-3 h-3 text-amber-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </div>
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
