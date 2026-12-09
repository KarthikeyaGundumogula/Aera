import React, { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { X, Heart, Users, ChevronRight, AlertCircle, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ModalWrapper } from "../../shared/modals/ModalWrapper";
import { ArtistAvatar } from "../../../components/ArtistAvatar";
import { FHLoader } from "../../../components/FHLoader";
import { apiFetch } from "@/lib/api";

export interface FavoriteProfileItem {
  id: string;
  stageName: string;
  userName: string;
  profilePicture: string;
}

type FavoritesTab = "favorited_by" | "favorites";

interface FavoritesListModalProps {
  isOpen: boolean;
  onClose: () => void;
  profileId: string;
  profileName: string;
  initialTab?: FavoritesTab;
}

export const FavoritesListModal: React.FC<FavoritesListModalProps> = ({
  isOpen,
  onClose,
  profileId,
  profileName,
  initialTab = "favorited_by",
}) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<FavoritesTab>(initialTab);
  const [dataByTab, setDataByTab] = useState<Partial<Record<FavoritesTab, FavoriteProfileItem[]>>>({});
  const [loadingTab, setLoadingTab] = useState<FavoritesTab | null>(null);
  const [errorByTab, setErrorByTab] = useState<Partial<Record<FavoritesTab, string>>>({});

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setDataByTab({});
      setErrorByTab({});
    }
  }, [isOpen, profileId, initialTab]);

  const fetchTab = useCallback(
    async (tab: FavoritesTab) => {
      if (!profileId || !/^[0-9a-fA-F-]{36}$/.test(profileId)) return;

      setLoadingTab(tab);
      setErrorByTab((prev) => ({ ...prev, [tab]: undefined }));

      try {
        const endpoint =
          tab === "favorited_by"
            ? `/profiles/${profileId}/favorited_by`
            : `/profiles/${profileId}/favorites`;
        const res = await apiFetch(endpoint);

        if (!res.ok) {
          let message = `Failed to load (${res.status})`;
          try {
            const errJson = await res.json();
            message = errJson.error || errJson.message || message;
          } catch {
            // Keep HTTP status message
          }
          setErrorByTab((prev) => ({ ...prev, [tab]: message }));
          return;
        }

        const json = await res.json();
        const items: FavoriteProfileItem[] = Array.isArray(json.data) ? json.data : [];
        setDataByTab((prev) => ({ ...prev, [tab]: items }));
      } catch {
        setErrorByTab((prev) => ({
          ...prev,
          [tab]: "Unable to reach server. Please try again.",
        }));
      } finally {
        setLoadingTab((prev) => (prev === tab ? null : prev));
      }
    },
    [profileId],
  );

  useEffect(() => {
    if (!isOpen) return;
    if (dataByTab[activeTab] === undefined && loadingTab !== activeTab && !errorByTab[activeTab]) {
      fetchTab(activeTab);
    }
  }, [isOpen, activeTab, dataByTab, loadingTab, errorByTab, fetchTab]);

  if (!isOpen || typeof document === "undefined") return null;

  const currentItems = dataByTab[activeTab];
  const currentError = errorByTab[activeTab];
  const isLoading = loadingTab === activeTab;

  return createPortal(
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      zIndex="z-[250]"
      className="fixed inset-0 z-[250] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md"
    >
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[80vh] flex flex-col rounded-3xl bg-[#0e0e11]/95 border border-white/10 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.08] bg-white/[0.02] shrink-0">
          <div className="min-w-0">
            <h2 className="text-sm font-black uppercase tracking-wider text-white truncate">
              {profileName}
            </h2>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/40 mt-0.5">
              Favorites Network
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close favorites modal"
            className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-white/75 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X size={15} />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-2 bg-white/[0.02] border-b border-white/[0.06] shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("favorited_by")}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer ${
              activeTab === "favorited_by"
                ? "bg-white/12 text-white border border-white/15 shadow-sm"
                : "text-white/45 hover:text-white/80"
            }`}
          >
            <Users size={12} />
            <span>Favorited By</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("favorites")}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer ${
              activeTab === "favorites"
                ? "bg-white/12 text-white border border-white/15 shadow-sm"
                : "text-white/45 hover:text-white/80"
            }`}
          >
            <Heart size={12} />
            <span>Favorites</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2 min-h-[220px]">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <FHLoader label="Loading" />
            </div>
          ) : currentError ? (
            <div className="flex flex-col items-center justify-center text-center py-10 px-4 gap-3">
              <AlertCircle size={22} className="text-red-400/80" />
              <p className="text-xs text-white/70">{currentError}</p>
              <button
                type="button"
                onClick={() => fetchTab(activeTab)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-[10px] font-black uppercase tracking-widest text-white transition-colors cursor-pointer"
              >
                <RefreshCw size={11} />
                <span>Retry</span>
              </button>
            </div>
          ) : currentItems && currentItems.length > 0 ? (
            currentItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onClose();
                  navigate(`/profile/${item.userName}`);
                }}
                className="w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] hover:border-white/15 transition-all text-left group cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ArtistAvatar
                    src={item.profilePicture}
                    name={item.stageName}
                    className="w-10 h-10 rounded-xl object-cover object-top border border-white/10 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-black uppercase tracking-wider text-white group-hover:text-amber-300 transition-colors truncate">
                      {item.stageName}
                    </p>
                    <p className="text-[10px] font-mono text-white/45 truncate">
                      @{item.userName}
                    </p>
                  </div>
                </div>
                <ChevronRight
                  size={15}
                  className="text-white/30 group-hover:text-white/80 group-hover:translate-x-0.5 transition-all shrink-0"
                />
              </button>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center text-center py-12 px-4 gap-2">
              <p className="text-xs font-bold uppercase tracking-widest text-white/40">
                {activeTab === "favorited_by"
                  ? "No one has favorited this profile yet"
                  : "No favorite profiles yet"}
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </ModalWrapper>,
    document.body,
  );
};
