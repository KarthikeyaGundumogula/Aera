import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { X, Send, Star, BookPlus, LogIn } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { TheatreItem } from "../types";
import { useAuth } from "@/context/AuthContext";

import { apiFetch, getSafeApiErrorMessage } from "@/lib/api";
import { resolveMediaUrl } from "@/utils/media";

interface QuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: TheatreItem;
  renderTop?: React.ReactNode;
  onQuoteSubmit?: (quoteText: string, item: TheatreItem) => Promise<boolean | void>;
}

const AMBER_GLOW = "rgba(217,119,6,0.30)";

export function QuoteModal({ isOpen, onClose, item, renderTop, onQuoteSubmit }: QuoteModalProps) {
  const { currentArtist } = useAuth();
  const navigate = useNavigate();
  const [quoteText, setQuoteText] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [peakFlash, setPeakFlash] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setQuoteText("");
      setSubmitted(false);
      setPeakFlash(false);
      setErrorMessage(null);
    }
  }, [isOpen]);

  // iOS scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const saved = window.scrollY;
    document.body.style.position = "fixed";
    document.body.style.top = `-${saved}px`;
    document.body.style.width = "100%";
    return () => {
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.width = "";
      window.scrollTo(0, saved);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  const canSubmit = quoteText.trim().length > 0 && quoteText.trim().length <= 500;

  const handleSubmit = async () => {
    const cleanQuote = quoteText.trim();
    if (!cleanQuote) return;

    setErrorMessage(null);

    if (onQuoteSubmit) {
      try {
        const ok = await onQuoteSubmit(cleanQuote, item);
        if (ok === false) {
          setErrorMessage("Failed to post quote. Please try again.");
          return;
        }
        setSubmitted(true);
        setPeakFlash(true);
        setTimeout(() => onClose(), 1000);
      } catch {
        setErrorMessage("Failed to post quote. Please try again.");
      }
    } else {
      const isUuid = typeof item.id === "string" && /^[0-9a-fA-F-]{36}$/.test(item.id);
      const payload: Record<string, unknown> = {
        text_line: cleanQuote,
      };

      const recId = (item as any).recommendationId || (item.category === "RECOMMENDATION" ? item.id : undefined);
      const ogId = (item as any).originalId || (item.category === "ORIGINAL" ? item.id : undefined);
      const workId = (item as any).workId || (!recId && !ogId && isUuid ? item.id : undefined);

      if (recId) {
        payload.recommendation_id = recId;
      } else if (ogId) {
        payload.original_id = ogId;
      } else if (workId) {
        payload.work_id = workId;
      }

      try {
        const res = await apiFetch("/artists/new/wall_post", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          setSubmitted(true);
          setPeakFlash(true);
          setTimeout(() => onClose(), 1000);
        } else {
          setErrorMessage(getSafeApiErrorMessage(res, "Failed to post quote. Please try again."));
        }
      } catch {
        setErrorMessage("Network error. Please check your connection.");
      }
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="quote-modal-backdrop"
            className="fixed inset-0 z-[200] bg-black/75 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: "linear" }}
            onClick={onClose}
            aria-hidden
          />

          {/* Peak flash on submit */}
          <AnimatePresence>
            {peakFlash && (
              <motion.div
                key="peak-flash"
                className="fixed inset-0 z-[220] pointer-events-none"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.15, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7, ease: "linear" }}
                style={{
                  background: `radial-gradient(ellipse 80% 50% at 50% 50%, ${AMBER_GLOW}, transparent 70%)`,
                }}
                aria-hidden
              />
            )}
          </AnimatePresence>

          {/* Modal wrapper */}
          <motion.div
            key="quote-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Quote Work"
            className="fixed inset-0 z-[210] flex items-center justify-center px-4 md:px-0"
            onClick={(e) => {
              if (e.target === e.currentTarget) onClose();
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {/* External Close Button */}
            <button
              onClick={onClose}
              aria-label="Close"
              className="absolute top-6 right-6 sm:top-8 sm:right-8 z-50 min-w-[44px] min-h-[44px] flex items-center justify-center p-2 rounded-xl bg-black/20 backdrop-blur-md border border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <motion.div
              className="relative w-full max-w-[500px] overflow-hidden rounded-2xl bg-[#060504] border border-white/[0.06] shadow-[0_40px_100px_rgba(0,0,0,0.9)] max-h-[90vh] flex flex-col"
              initial={{ y: 20, scale: 0.95 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 10, scale: 0.95 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="flex-1 overflow-y-auto no-scrollbar">
                {renderTop ? (
                  <div className="w-full bg-[#0a0a0a] border-b border-white/[0.04]">
                    {renderTop}
                  </div>
                ) : (
                  <>
                    {/* Media Preview (Top) */}
                    <div className="relative w-full aspect-video overflow-hidden bg-[#0a0a0a]">
                      {item.image ? (
                    <img
                      src={resolveMediaUrl(item.image, "w500")}
                      alt={item.title ?? "Quoted work"}
                      className="w-full h-full object-cover object-top"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full bg-white/5 flex items-center justify-center">
                      <span className="text-[10px] font-black uppercase tracking-widest text-white/20">
                        {item.category === "Recommendation" ? "Recommendation" : "Work"}
                      </span>
                    </div>
                  )}

                  <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/90 via-black/30 to-transparent pointer-events-none" />

                  {item.title && (
                    <div className="absolute bottom-3 left-4 right-4 z-10 flex items-center gap-2">
                      <span className="text-xs font-black uppercase tracking-[0.15em] text-white truncate block drop-shadow-md">
                        {item.title}
                      </span>
                      {item.category === "Recommendation" && (
                        <span className="px-1.5 py-0.5 rounded bg-[#B45309]/20 border border-[#B45309]/30 text-[#B45309] text-[8px] font-black uppercase tracking-widest ml-2">
                          REC
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Creator Banner (Middle) */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.04] bg-[#0A0A0A]">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-bold overflow-hidden shrink-0">
                      {item.artistAvatar ? (
                        <img src={resolveMediaUrl(item.artistAvatar, "w185")} alt={item.artist || "Artist"} className="w-full h-full object-cover" />
                      ) : (
                        item.artist?.slice(0, 2).toUpperCase() || "UN"
                      )}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-white/90">
                        {item.artist || "Unknown Artist"}
                      </span>
                      <span className="text-[9px] font-black uppercase tracking-[0.15em] text-white/30">
                        {item.category === "Recommendation" ? "Recommender" : "Original Artist"}
                      </span>
                    </div>
                  </div>
                  
                  {/* Mock Action Buttons */}
                  <div className="flex items-center gap-1">
                    {item.category === "Recommendation" ? (
                      <div className="px-2.5 py-1.5 rounded-lg border border-[#B45309]/30 bg-[#B45309]/10 flex items-center gap-1.5 text-[#B45309] pointer-events-none">
                        <span className="text-[9px] font-bold uppercase tracking-widest">Boost</span>
                      </div>
                    ) : (
                      <div className="px-2.5 py-1.5 rounded-lg border border-white/10 flex items-center gap-1.5 text-white/40 pointer-events-none">
                        <Star size={12} />
                        <span className="text-[9px] font-bold">Star</span>
                      </div>
                    )}
                    <div className="px-2.5 py-1.5 rounded-lg border border-white/10 flex items-center justify-center text-white/40 pointer-events-none">
                      <BookPlus size={12} />
                    </div>
                    <div className="px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 flex items-center justify-center text-white/80 font-bold text-[9px] tracking-widest uppercase pointer-events-none">
                      View
                    </div>
                  </div>
                </div>
                </>
                )}

                {/* Quote Input (Bottom) */}
                <div className="p-5 pb-6">
                  {!currentArtist ? (
                    <div className="flex flex-col items-center justify-center py-6 gap-3 text-center">
                      <p className="text-xs text-white/60">
                        Sign in to frame this work and share your thoughts.
                      </p>
                      <button
                        onClick={() => {
                          onClose();
                          navigate("/profile/login");
                        }}
                        className="flex items-center gap-2 h-9 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-[10px] uppercase tracking-widest transition-transform active:scale-95 cursor-pointer shadow-[0_0_20px_rgba(217,119,6,0.3)]"
                      >
                        <LogIn size={13} strokeWidth={2.5} />
                        <span>Sign In</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex">
                      {/* Orange Vertical Bar */}
                      <div className="w-[3px] bg-[#B45309] rounded-full shrink-0 mr-4" />
                      
                      <div className="flex flex-col flex-1 gap-2">
                        <span className="text-[9px] font-black uppercase tracking-[0.2em] text-white/40 mb-1">
                          Quoted by You
                        </span>
                        
                        <textarea
                          autoFocus
                          placeholder="Add a thought..."
                          value={quoteText}
                          onChange={(e) => setQuoteText(e.target.value)}
                          onKeyDown={(e) => {
                            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                              e.preventDefault();
                              handleSubmit();
                            }
                          }}
                          maxLength={500}
                          className="w-full min-h-[80px] bg-transparent text-[15px] italic text-white/90 placeholder:text-white/20 resize-none focus:outline-none leading-relaxed"
                        />

                        {errorMessage && (
                          <p className="text-[11px] font-medium text-red-400 bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-lg">
                            {errorMessage}
                          </p>
                        )}
                        
                        <div className="flex justify-between items-center mt-2 gap-4">
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-mono tabular-nums ${quoteText.length >= 500 ? "text-amber-400 font-bold" : "text-white/20"}`}>
                              {quoteText.length >= 500 ? "Limit reached (500 / 500)" : `${quoteText.length} / 500`}
                            </span>
                            <span className="text-[9px] text-white/30 hidden sm:inline">
                              • ⌘/Ctrl+Enter to post
                            </span>
                          </div>
                          
                          <button
                            onClick={handleSubmit}
                            disabled={!canSubmit || submitted}
                            className={`
                              relative overflow-hidden flex items-center gap-2 h-9 px-5 rounded-lg font-black text-[10px] uppercase tracking-widest transition-all duration-300
                              ${
                                canSubmit && !submitted
                                  ? "bg-[#B45309] text-white shadow-[0_0_20px_rgba(180,83,9,0.3)] hover:scale-[1.02] active:scale-95"
                                  : "bg-white/5 text-white/30 cursor-not-allowed"
                              }
                            `}
                          >
                            <AnimatePresence mode="wait">
                              {submitted ? (
                                <motion.span
                                  key="submitted"
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  className="flex items-center gap-2"
                                >
                                  Quoted
                                </motion.span>
                              ) : (
                                <motion.span
                                  key="default"
                                  initial={{ opacity: 0, y: -10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: 10 }}
                                  className="flex items-center gap-2"
                                >
                                  <Send size={12} />
                                  <span>Post</span>
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
