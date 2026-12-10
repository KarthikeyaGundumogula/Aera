import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { LedgerItem } from "@/types/ledger";

export interface LedgerCollectionWork {
  id: string;
  title: string;
  category?: string;
  coverImage?: string;
  type?: string;
  authorName?: string;
  thumbnailUrl?: string;
  platform?: string;
  srcId?: string;
}

export type LedgerTaggedWork = LedgerCollectionWork;

import { WallPostCard } from "../features/profile/components/WallPostCard";
import { WallPost } from "../types/wall";
import { TheatreItem } from "../types/theatre";
import { apiFetch, getSafeApiErrorMessage, showToast } from "../lib/api";

export interface CollectionWorksModalProps {
  isOpen: boolean;
  onClose: () => void;
  entry?: LedgerItem;
  originalName?: string;
  taggedWorks?: LedgerCollectionWork[];
  libraryEntryId?: string;
}

export function CollectionWorksModal({
  isOpen,
  onClose,
  entry,
  originalName,
  taggedWorks: initialTaggedWorks,
  libraryEntryId,
}: CollectionWorksModalProps) {
  const navigate = useNavigate();
  const [remoteWorks, setRemoteWorks] = React.useState<any[]>([]);

  React.useEffect(() => {
    if (!isOpen || !libraryEntryId) return;
    let isMounted = true;
    apiFetch(`/library/${libraryEntryId}/tagged_works`)
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          const data = json.data ?? [];
          if (isMounted) {
            setRemoteWorks(data);
          }
        } else if (isMounted) {
          showToast(getSafeApiErrorMessage(res, "Failed to load collection works"), "error");
        }
      })
      .catch(() => {
        if (isMounted) {
          showToast("Network error while loading collection works", "error");
        }
      });
    return () => {
      isMounted = false;
    };
  }, [isOpen, libraryEntryId]);

  if (!isOpen) return null;

  const title = entry?.originalName || originalName || "Original";
  const worksList =
    remoteWorks.length > 0
      ? remoteWorks.map((w) => ({
          id: w.id,
          type: (w.category || "Edit").toLowerCase() === "script" ? "script" : (w.category || "Edit").toLowerCase() === "poster" ? "poster" : "hype_cut",
          category: w.category || "Edit",
          thumbnailUrl: w.image || (w.images && w.images.length > 0 ? w.images[0] : "/posters/og.jpeg"),
          authorName: w.artist || "Artist",
          platform: w.platform || "YouTube",
          srcId: w.srcId || w.id,
        }))
      : entry?.taggedWorks && entry.taggedWorks.length > 0
      ? entry.taggedWorks
      : initialTaggedWorks && initialTaggedWorks.length > 0
      ? initialTaggedWorks
      : [];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-xl bg-[#09090b] border border-white/15 rounded-3xl p-5 sm:p-6 space-y-5 overflow-hidden shadow-2xl max-h-[85vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-white">
                  Collection Works
                </h3>
                <p className="text-[10px] font-mono text-amber-400/80">
                  {title} • {worksList.length} Works Linked
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors cursor-pointer touch-target-44"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Works Feed (Wall Post Cards Design) */}
          <div className="space-y-4 overflow-y-auto no-scrollbar pr-1 flex-1">
            {worksList.map((work: any) => {
              const mockPost: WallPost = {
                id: `post-tw-${work.id}`,
                artistId: "fh-001",
                artistName: work.authorName,
                artistImage: work.thumbnailUrl,
                type: "FRAME",
                text: `Collection ${work.type === "hype_cut" ? "Hype Cut Edit" : "Fan Poster"} for ${title}`,
                framedWorkId: work.srcId || work.id,
                pinnedWorkId: work.srcId || work.id,
                postedAt: "Collection Work",
              };

              const resolvedWork: TheatreItem = {
                id: work.srcId || work.id,
                title: `${title} — ${work.type === "hype_cut" ? "Hype Cut" : "Poster"}`,
                image: work.thumbnailUrl,
                category: work.type === "hype_cut" ? "Edit" : "Poster",
                artist: work.authorName,
              };

              return (
                <div key={work.id} className="rounded-2xl border border-white/10 overflow-hidden bg-white/[0.02]">
                  <WallPostCard
                    post={mockPost}
                    resolvedWork={resolvedWork}
                    onClick={() => {
                      onClose();
                      navigate(work.srcId ? `/works/${work.srcId}` : `/works`);
                    }}
                  />
                </div>
              );
            })}

            {worksList.length === 0 && (
              <div className="py-12 text-center text-white/40 space-y-2">
                <p className="text-xs uppercase tracking-wider">No works linked yet</p>
                <p className="text-[10px]">Be the first artist to publish a work for this original title.</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

// Backward compatibility aliases
export const TaggedWorksModal = CollectionWorksModal;
export type TaggedWorksModalProps = CollectionWorksModalProps;
