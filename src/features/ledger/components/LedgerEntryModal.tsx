import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate } from "react-router-dom";
import {
  X,
  Search,
  Film,
  Eye,
  Clock,
  BookPlus,
  ChevronLeft,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { PosterImage } from "@/components/PosterImage";
import { formatReleaseDate } from "@/utils/time";
import { useSearchQuery } from "@/lib/search";
import { apiFetch, showToast } from "@/lib/api";
import { findExistingLedgerEntry, recordLedgerEntry } from "@/lib/ledgerGuard";

// ─── Design Token ─────────────────────────────────────────────────────────────
const AMBER = "#D97706";
const AMBER_DIM = "rgba(217,119,6,0.10)";
const AMBER_GLOW = "rgba(217,119,6,0.28)";

interface LedgerEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

import type { Original } from "@/types/originals";

// ─── Grain overlay ────────────────────────────────────────────────────────────

function GrainOverlay() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-0 opacity-[0.03] mix-blend-overlay"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        backgroundRepeat: "repeat",
        backgroundSize: "128px 128px",
      }}
    />
  );
}

// ─── Originals search panel ───────────────────────────────────────────────────

function OriginalsSearch({
  existingIds,
  onSelect,
  onClose,
}: {
  existingIds: string[];
  onSelect: (o: Original) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const { results: liveResults, loading: isSearching } = useSearchQuery("originals", query);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 80);
  }, []);

  const results = useMemo(() => {
    const remoteMapped: Original[] = liveResults.originals
      .filter((h) => !existingIds.includes(h.id))
      .map((h) => ({
        id: h.id,
        title: h.title,
        description: "",
        coverImage: h.coverImg || "https://images.unsplash.com/photo-1536440136628-849c177e76a1",
        stats: { presence: 0, members: 0, releases: 0 },
        topArtists: [],
        works: [],
      }));

    return remoteMapped.slice(0, 8);
  }, [existingIds, liveResults.originals]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.05]">
        <Search className="w-3.5 h-3.5 text-white/20 flex-shrink-0" />
        <input
          ref={inputRef}
          type="text"
          placeholder="Search originals…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 bg-transparent text-base md:text-sm text-white/80 placeholder-white/20 outline-none font-light"
          autoComplete="off"
          spellCheck={false}
        />
        <button
          onClick={onClose}
          aria-label="Close search"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center p-1.5 rounded-xl text-white/20 hover:text-white/50 hover:bg-white/5 transition-colors focus:outline-none touch-target-44 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {!query.trim() && results.length > 0 && (
        <div className="px-5 pt-3 pb-1">
          <span className="text-[8px] font-black uppercase tracking-[0.35em] text-white/20">
            Trending on FrameHouse
          </span>
        </div>
      )}

      <div className="overflow-y-auto flex-1">
        {results.length > 0 ? (
          results.map((original) => (
            <button
              key={original.id}
              onClick={() => onSelect(original)}
              className="w-full flex items-center gap-4 px-5 py-3 hover:bg-white/[0.03] transition-colors text-left border-b border-white/[0.03] last:border-0 focus:outline-none"
            >
              <PosterImage
                loading="lazy"
                src={original.coverImage}
                alt={original.title}
                info={formatReleaseDate(original.releaseDate)}
                className="w-9 rounded-lg object-cover object-top opacity-70 flex-shrink-0"
              />
              <div className="flex-1 min-w-0">
                <span className="block text-xs font-light text-white/80 truncate">
                  {original.title}
                </span>
                {original.releaseDate && formatReleaseDate(original.releaseDate) && (
                  <span className="block text-[9px] text-white/25 mt-0.5 tracking-wider">
                    {formatReleaseDate(original.releaseDate)}
                  </span>
                )}
              </div>
              <Film className="w-3 h-3 text-white/10 flex-shrink-0" />
            </button>
          ))
        ) : (
          <div className="py-10 text-center">
            <p className="text-[10px] text-white/20 uppercase tracking-widest">
              No originals found
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Cinematic textarea ───────────────────────────────────────────────────────

function CinematicTextarea({
  id,
  label,
  placeholder,
  value,
  onChange,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label
          htmlFor={id}
          className="text-[9px] font-black uppercase tracking-[0.3em] text-white/25"
        >
          {label}
        </label>
        {value.length > 0 && (
          <span
            className={`text-[9px] font-mono tabular-nums ${
              value.length >= 10000 ? "text-amber-400 font-bold" : "text-white/20"
            }`}
          >
            {value.length >= 10000
              ? "Limit reached (10,000 / 10,000)"
              : `${value.length.toLocaleString()} / 10,000`}
          </span>
        )}
      </div>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={3}
        maxLength={10000}
        className="w-full bg-transparent text-white/80 placeholder-white/15 border-0 border-b border-white/10 focus:border-[#D97706]/40 py-2 text-sm font-light outline-none resize-none leading-relaxed transition-colors duration-300"
        autoComplete="off"
        spellCheck={false}
      />
    </div>
  );
}

// ─── Main modal ───────────────────────────────────────────────────────────────

export function LedgerEntryModal({ isOpen, onClose }: LedgerEntryModalProps) {
  const navigate = useNavigate();

  const [existingIds] = useState<string[]>([]);
  const [selectedOriginal, setSelectedOriginal] = useState<Original | null>(
    null,
  );
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [expectations, setExpectations] = useState("");
  const [isAdded, setIsAdded] = useState(false);

  // Reset everything on open
  useEffect(() => {
    if (isOpen) {
      setSelectedOriginal(null);
      setIsSearchOpen(false);
      setExpectations("");
      setIsAdded(false);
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

  // Esc
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isSearchOpen) setIsSearchOpen(false);
        else onClose();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, isSearchOpen, onClose]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // ── Submit (Pre-watch / Watchlist only) ─────────────────────────────────────

  const handleConfirm = useCallback(async () => {
    if (!selectedOriginal || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMsg(null);

    const isUuid = /^[0-9a-fA-F-]{36}$/.test(selectedOriginal.id);

    const payload = {
      original_id: isUuid ? selectedOriginal.id : undefined,
      status: "WANT_TO_WATCH",
      visibility: true,
      entry_type: "MOVIE",
      pre_thought: expectations.trim() || undefined,
      surge_score: null,
    };

    try {
      if (isUuid) {
        const existing = await findExistingLedgerEntry(selectedOriginal.id);
        if (existing) {
          setErrorMsg("Already in the Ledger");
          showToast("Already in the Ledger", "error");
          return;
        }
      }

      const res = await apiFetch("/library/new", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        if (isUuid && json?.data?.id) {
          recordLedgerEntry(selectedOriginal.id, json.data.id, "want_to_watch");
        }
        setIsAdded(true);
        window.dispatchEvent(new CustomEvent("ledgerUpdated"));
        window.dispatchEvent(new CustomEvent("libraryUpdated"));
        setTimeout(() => onClose(), 1300);
      } else {
        const errData = await res.json().catch(() => ({}));
        const raw = (errData?.error || errData?.message || "").toLowerCase();
        if (
          res.status === 409 ||
          res.status === 400 ||
          raw.includes("already") ||
          raw.includes("exist") ||
          raw.includes("identifier") ||
          raw.includes("duplicate") ||
          raw.includes("unique")
        ) {
          setErrorMsg("Already in the Ledger");
          showToast("Already in the Ledger", "error");
        } else {
          setErrorMsg(`Failed to log entry (HTTP ${res.status}). Verify profile login.`);
        }
      }
    } catch {
      setErrorMsg("Network error. Unable to log entry to server.");
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedOriginal, expectations, isSubmitting, onClose]);

  const handleGoToWatchedEditor = useCallback(async () => {
    if (!selectedOriginal) {
      setIsSearchOpen(true);
      return;
    }
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMsg(null);

    const isUuid = /^[0-9a-fA-F-]{36}$/.test(selectedOriginal.id);
    if (!isUuid) {
      setIsSubmitting(false);
      setErrorMsg("Invalid Original selected.");
      return;
    }

    try {
      const existing = await findExistingLedgerEntry(selectedOriginal.id);
      if (existing) {
        if (existing.status === "watched") {
          setErrorMsg("Already in the Ledger");
          showToast("Already in the Ledger", "error");
          return;
        }
        onClose();
        navigate(`/ledger/${existing.entryId}?edit=true&status=watched`);
        return;
      }

      const res = await apiFetch("/library/new", {
        method: "POST",
        body: JSON.stringify({
          original_id: selectedOriginal.id,
          status: "WANT_TO_WATCH",
          visibility: true,
          entry_type: "MOVIE",
          pre_thought: expectations.trim() || undefined,
          surge_score: null,
        }),
      });

      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        const entryId = json?.data?.id || selectedOriginal.id;
        recordLedgerEntry(selectedOriginal.id, entryId, "want_to_watch");
        window.dispatchEvent(new CustomEvent("ledgerUpdated"));
        window.dispatchEvent(new CustomEvent("libraryUpdated"));
        onClose();
        navigate(`/ledger/${entryId}?edit=true&status=watched`);
        return;
      }

      // If already in Ledger, locate the existing library entry and open its editor
      const listRes = await apiFetch("/library").catch(() => null);
      if (listRes?.ok) {
        const listJson = await listRes.json().catch(() => ({}));
        const items: any[] = Array.isArray(listJson?.data) ? listJson.data : [];
        const existing = items.find(
          (it) => String(it.id || it.originalId || it.original_id) === String(selectedOriginal.id),
        );
        const existingEntryId = existing?.libraryEntryId || existing?.library_entry_id;
        if (existingEntryId) {
          onClose();
          navigate(`/ledger/${existingEntryId}?edit=true&status=watched`);
          return;
        }
      }

      setErrorMsg(`Failed to open Ledger editor (HTTP ${res.status}).`);
    } catch {
      setErrorMsg("Network error. Unable to open Ledger editor.");
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedOriginal, expectations, isSubmitting, onClose, navigate]);

  const canSubmit = selectedOriginal !== null && !isSubmitting;
  const submitLabel = isSubmitting ? "Logging..." : "Log to Ledger";

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="lem-backdrop"
            className="fixed inset-0 z-[200] bg-black/75 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: "linear" }}
            onClick={onClose}
            aria-hidden
          />

          {/* Modal */}
          <motion.div
            key="lem-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Add to Ledger"
            className="fixed inset-0 z-[210] flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <motion.div
              className="relative w-full max-w-[540px] my-auto max-h-[calc(100dvh-2rem)] flex flex-col overflow-y-auto no-scrollbar rounded-2xl bg-[#060504] border border-white/[0.06] shadow-[0_40px_100px_rgba(0,0,0,0.9)]"
              initial={{
                scale: 0.96,
                y: 20,
                clipPath: "inset(6% 0% 6% 0% round 16px)",
              }}
              animate={{
                scale: 1,
                y: 0,
                clipPath: "inset(0% 0% 0% 0% round 16px)",
              }}
              exit={{
                scale: 0.95,
                y: 12,
                opacity: 0,
                clipPath: "inset(5% 0% 5% 0% round 16px)",
              }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
            >
              <GrainOverlay />

              {/* Ambient glow */}
              <div
                aria-hidden
                className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-56 h-56 rounded-xl opacity-[0.07]"
                style={{
                  background: `radial-gradient(circle, ${AMBER} 0%, transparent 70%)`,
                }}
              />

              {/* ── Search overlay ──────────────────────────────────── */}
              <AnimatePresence>
                {isSearchOpen && (
                  <motion.div
                    key="search-overlay"
                    className="absolute inset-0 z-10 bg-[#060504] rounded-2xl overflow-hidden"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  >
                    <GrainOverlay />
                    <OriginalsSearch
                      existingIds={existingIds}
                      onSelect={(o) => {
                        setSelectedOriginal(o);
                        setIsSearchOpen(false);
                      }}
                      onClose={() => setIsSearchOpen(false)}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ── Header ──────────────────────────────────────────── */}
              <div className="relative flex items-start justify-between px-6 pt-6 pb-0">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <BookPlus
                      className="w-3 h-3 opacity-60"
                      style={{ color: AMBER }}
                      strokeWidth={2}
                    />
                    <span
                      className="text-[9px] font-black uppercase tracking-[0.35em]"
                      style={{ color: `${AMBER}99` }}
                    >
                      Ledger
                    </span>
                  </div>
                  <h2 className="text-white text-lg font-light tracking-wide leading-tight">
                    Chronicle&nbsp;
                    <span className="font-semibold italic">the watch.</span>
                  </h2>
                  <p className="mt-1 text-[11px] text-white/30 leading-relaxed font-light">
                    Mark what you've seen or what you intend to.
                  </p>
                </div>
                <button
                  onClick={onClose}
                  aria-label="Close"
                  className="flex-shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center -mr-2 mt-0.5 p-1.5 rounded-xl text-white/20 hover:text-white/50 hover:bg-white/5 transition-colors focus-visible:outline-none touch-target-44 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* ── Scrollable body ─────────────────────────────────── */}
              <div
                className="relative overflow-y-auto"
                style={{ maxHeight: "calc(100dvh - 200px)" }}
              >
                <div className="px-4 sm:px-6 pt-6 pb-2 flex flex-row gap-4 sm:gap-6">
                  {/* ── LEFT COLUMN: Poster Selector ────────────────────── */}
                  <div className="w-[38%] sm:w-[35%] shrink-0 flex flex-col gap-3 mt-1">
                    <button
                      onClick={() => setIsSearchOpen(true)}
                      className="relative w-full rounded-xl overflow-hidden group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]/50 transition-all shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
                      style={{ aspectRatio: "2/3" }}
                    >
                      {selectedOriginal ? (
                        <>
                          <PosterImage
                            src={selectedOriginal.coverImage}
                            alt={selectedOriginal.title}
                            info={selectedOriginal.genre?.slice(0, 2).join(" • ")}
                            className="absolute inset-0 w-full h-full object-cover object-top transition-[filter] duration-500 group-hover:brightness-50"
                          />
                          <div className="absolute inset-0 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                            <Search className="w-5 h-5 text-white/80 mb-2" />
                            <span className="text-[8px] font-black uppercase tracking-[0.3em] text-white">
                              Change
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="absolute inset-0 border border-dashed border-white/20 bg-white/[0.02] group-hover:bg-white/[0.04] group-hover:border-white/30 transition-colors flex flex-col items-center justify-center gap-3">
                          <div className="w-10 h-10 rounded-xl border border-white/10 flex items-center justify-center bg-black/20 group-hover:scale-110 transition-transform duration-300">
                            <Film className="w-4 h-4 text-white/40 group-hover:text-white/60 transition-colors" />
                          </div>
                          <span className="text-[9px] font-black uppercase tracking-[0.2em] text-white/40 text-center px-3 group-hover:text-white/60 transition-colors">
                            Select
                            <br />
                            Original
                          </span>
                        </div>
                      )}
                    </button>

                    {/* Selected Original Info */}
                    <AnimatePresence>
                      {selectedOriginal && (
                        <motion.div
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="text-center px-1"
                        >
                          <h3 className="text-[12px] font-bold text-white/90 leading-tight line-clamp-2">
                            {selectedOriginal.title}
                          </h3>
                          <p className="text-[9px] font-black uppercase tracking-widest text-[#D97706]/70 mt-1">
                            {selectedOriginal.genre?.[0] || "Film"}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                {/* ── RIGHT COLUMN: Pre-Watch Form ───────────────────── */}
                <div className="flex-1 flex flex-col min-w-0 pr-2 sm:pr-0 gap-5">
                  {/* Status toggle */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30">
                      Status
                    </span>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        className="flex items-center justify-center gap-2 py-2.5 rounded-xl border text-[9px] font-black uppercase tracking-[0.1em] transition-all focus:outline-none"
                        style={{
                          borderColor: `${AMBER}44`,
                          backgroundColor: AMBER_DIM,
                          color: AMBER,
                        }}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        watchlist
                      </button>
                      <button
                        type="button"
                        onClick={handleGoToWatchedEditor}
                        disabled={isSubmitting}
                        className="flex items-center justify-center gap-2 py-2.5 rounded-xl border text-[9px] font-black uppercase tracking-[0.1em] transition-all focus:outline-none cursor-pointer hover:border-amber-500/40 hover:text-amber-400"
                        style={{
                          borderColor: "rgba(255,255,255,0.05)",
                          backgroundColor: "transparent",
                          color: "rgba(255,255,255,0.45)",
                        }}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Watched
                      </button>
                    </div>
                  </div>

                  {/* Pre-watch Expectations */}
                  <CinematicTextarea
                    id="lem-expectations"
                    label="Expectations"
                    placeholder="What draws you to this one?…"
                    value={expectations}
                    onChange={setExpectations}
                  />
                </div>
                </div>
              </div>

              {errorMsg && (
                <div className="mx-6 my-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Divider */}
              <div className="h-px mx-6 mt-2 bg-white/[0.04]" />

              {/* Submit row */}
              <div className="px-6 py-4 flex items-center justify-between gap-3">
                <button
                  onClick={onClose}
                  className="text-[9px] uppercase tracking-[0.25em] text-white/20 hover:text-white/40 transition-colors focus:outline-none"
                >
                  Cancel
                </button>

                <AnimatePresence mode="wait">
                  {isAdded ? (
                    <motion.div
                      key="confirmed"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center gap-1.5 text-xs font-semibold"
                      style={{ color: AMBER }}
                    >
                      <BookPlus className="w-3.5 h-3.5" strokeWidth={2} />
                      Logged
                    </motion.div>
                  ) : (
                    <motion.button
                      key="confirm-btn"
                      onClick={handleConfirm}
                      disabled={!canSubmit}
                      whileTap={{ scale: canSubmit ? 0.96 : 1 }}
                      className="px-5 py-2.5 rounded-lg text-[11px] font-black uppercase tracking-[0.2em] transition-all duration-300 focus-visible:outline-none"
                      style={
                        canSubmit
                          ? {
                              backgroundColor: AMBER,
                              color: "#0A0806",
                              boxShadow: `0 4px 20px ${AMBER_GLOW}`,
                            }
                          : {
                              backgroundColor: "rgba(255,255,255,0.04)",
                              color: "rgba(255,255,255,0.15)",
                              cursor: "not-allowed",
                            }
                      }
                    >
                      {submitLabel}
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
