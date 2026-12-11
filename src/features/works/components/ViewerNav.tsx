import React, { useState, useRef, useCallback } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Layers } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { WorkDetail, LinkedOriginal } from "../../../types";
import { LinkedOriginalsOverlay } from "../../shared/modals/LinkedOriginalsOverlay";
import { CinematicToast } from "../../shared/modals/CinematicToast";
import { ShareAction } from "../../../components/actions/ShareAction";
import { LobbyIcon } from "../../../components/icons/LobbyIcon";
import { apiFetch } from "@/lib/api";

interface ViewerNavProps {
  work: WorkDetail;
}

// Module-level in-memory cache across navigation sessions
const linkedOriginalsCache = new Map<string, LinkedOriginal[]>();

/**
 * ViewerNav — ultra-minimal floating chrome.
 * Back pill top-left · Share + Originals top-right.
 * No backgrounds on the bar itself — it floats over the atmosphere.
 */
export function ViewerNav({ work }: ViewerNavProps) {
  const navigate = useNavigate();
  const [showOriginalsOverlay, setShowOriginalsOverlay] = useState(false);
  const [isLobbyHovered, setIsLobbyHovered] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [activeOriginals, setActiveOriginals] = useState<LinkedOriginal[]>([]);
  const [isLoadingOriginals, setIsLoadingOriginals] = useState(false);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 2400); };

  const handleOpenOriginals = useCallback(() => {
    setShowOriginalsOverlay(true);
    const workKey = String(work.id);

    if (linkedOriginalsCache.has(workKey)) {
      setActiveOriginals(linkedOriginalsCache.get(workKey)!);
      return;
    }

    setIsLoadingOriginals(true);
    apiFetch(`/works/${work.id}/originals`)
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          const items: LinkedOriginal[] = json.data ?? [];
          linkedOriginalsCache.set(workKey, items);
          setActiveOriginals(items);
        } else {
          showToast("Failed to load linked originals");
        }
      })
      .catch((err) => {
        console.error("[ViewerNav] Failed to fetch linked originals:", err);
        showToast("Network error loading originals");
      })
      .finally(() => {
        setIsLoadingOriginals(false);
      });
  }, [work.id]);

  return (
    <>
      <div className="relative z-30 flex items-center justify-between px-4 pt-3 pb-2 sm:px-7 sm:pt-4 sm:pb-3 pointer-events-none">
        {/* Back */}
        <motion.button
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          onClick={() => navigate(-1)}
          aria-label="Back"
          className="pointer-events-auto flex items-center gap-1.5 min-h-[44px] h-9 sm:h-8 px-3 rounded-xl bg-black/55 backdrop-blur-md border border-white/8 text-white/50 hover:text-white hover:border-white/20 transition-all duration-200 active:scale-[0.95] touch-target-44 cursor-pointer"
          style={{ touchAction: "manipulation" }}
        >
          <ArrowLeft size={13} strokeWidth={2} />
          <span className="text-[8.5px] font-black uppercase tracking-[0.25em]">Back</span>
        </motion.button>

        {/* Right actions */}
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
          className="pointer-events-auto flex items-center gap-1.5"
        >
          <button
            onClick={() =>
              navigate(`/works/${work.id}/lobby`, {
                state: { workTitle: work.title },
              })
            }
            onMouseEnter={() => setIsLobbyHovered(true)}
            onMouseLeave={() => setIsLobbyHovered(false)}
            aria-label="Lobby"
            className="flex items-center gap-1.5 min-h-[44px] h-9 sm:h-8 px-3 rounded-xl bg-black/55 backdrop-blur-md border border-white/8 text-white/55 hover:text-amber-300 hover:border-amber-500/35 transition-all duration-200 active:scale-[0.95] touch-target-44 cursor-pointer"
            style={{ touchAction: "manipulation" }}
          >
            <LobbyIcon size={14} isHovered={isLobbyHovered} />
            <span className="text-[8.5px] font-black uppercase tracking-[0.22em] hidden sm:inline">Lobby</span>
          </button>
          <button
            onClick={handleOpenOriginals}
            aria-label="Originals"
            className="flex items-center gap-1.5 min-h-[44px] h-9 sm:h-8 px-3 rounded-xl bg-black/55 backdrop-blur-md border border-white/8 text-white/40 hover:text-white hover:border-white/20 transition-all duration-200 active:scale-[0.95] touch-target-44 cursor-pointer"
            style={{ touchAction: "manipulation" }}
          >
            <Layers size={12} strokeWidth={2} />
            <span className="text-[8.5px] font-black uppercase tracking-[0.22em] hidden sm:inline">Originals</span>
          </button>
          <ShareAction
            title={`${work.title || "Work"} on Aera`}
            text={`Check out ${work.title || "this work"} on Aera`}
            url={`${window.location.origin}/works/${work.id}`}
            variant="nav"
            onShareSuccess={() => showToast("LINK COPIED")}
          />
        </motion.div>
      </div>

      {/* LinkedOriginalsOverlay sits as a portal-like absolute layer */}
      {showOriginalsOverlay && (
        <div
          className="fixed inset-0 z-[180] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setShowOriginalsOverlay(false)}
        >
          <div onClick={e => e.stopPropagation()} className="w-full max-w-md">
            <LinkedOriginalsOverlay
              isOpen={showOriginalsOverlay}
              onClose={() => setShowOriginalsOverlay(false)}
              originals={activeOriginals}
              workId={work.id}
              isLoading={isLoadingOriginals}
              onShowToast={showToast}
            />
          </div>
        </div>
      )}

      <CinematicToast message={toast} />
    </>
  );
}
