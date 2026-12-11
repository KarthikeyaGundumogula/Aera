import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Clock, Share2, Settings, Upload, Plus } from 'lucide-react';
import { CinematicPageHeader } from '../../components/CinematicPageHeader';
import { CommandCenter, CommandItem } from '../../components/CommandCenter';
import { RecentReleasesSection } from '../shared/components/RecentReleasesSection';
import { FestivalSpotlightPlayer } from './components/FestivalSpotlightPlayer';
import { ArtistSpotlightGrid } from '../../components/ArtistSpotlightGrid';
import { TheatrePreviewSection } from '../theatre/components/TheatrePreviewSection';
import { UpdateFestivalModal } from './components/UpdateFestivalModal';
import { AddPanelistModal } from './components/AddPanelistModal';
import { OriginalArtist, ReleaseSectionWork, TheatreItem } from '../../types';
import { PosterImage } from '../../components/PosterImage';
import { apiFetch, getSafeApiErrorMessage, isAuthGuardBlocked, showToast } from '@/lib/api';
import { useAuth } from '../../context/AuthContext';
import type { SetMember } from '../sets/hooks/useSetMemberSearch';

export function FestivalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentArtist } = useAuth();

  const [localFestival, setLocalFestival] = useState<any>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [set, setSet] = useState<any>({ id: "set-1", title: "Set" });
  const [spotlightWorks, setSpotlightWorks] = useState<ReleaseSectionWork[]>([]);
  const [theatreWorks, setTheatreWorks] = useState<TheatreItem[]>([]);
  const [backendPanelists, setBackendPanelists] = useState<OriginalArtist[]>([]);
  const [addedPanelists, setAddedPanelists] = useState<OriginalArtist[]>([]);

  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isAddPanelistModalOpen, setIsAddPanelistModalOpen] = useState(false);

  // ─── Query 1: Festival Metadata + Panelist Spotlight Cards ────────────────
  useEffect(() => {
    if (!id) return;
    let isMounted = true;
    setIsLoading(true);
    setLoadError(null);

    apiFetch(`/festivals/${id}?panelist_limit=12`)
      .then(async (res) => {
        if (!isMounted) return;
        if (res.ok) {
          const json = await res.json();
          const data = json.data;
          setLocalFestival(data);
          if (data?.panelists && Array.isArray(data.panelists)) {
            setBackendPanelists(data.panelists);
          }
        } else {
          setLoadError(getSafeApiErrorMessage(res, "Failed to load festival details."));
        }
      })
      .catch(() => {
        if (isMounted) {
          setLoadError("Unable to reach server. Please try again.");
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  // ─── Query 2: Spotlight Works Feed ──────────────────────────────────────────
  useEffect(() => {
    if (!id) return;
    let isMounted = true;

    apiFetch(`/festivals/${id}/spotlight_works?limit=6`)
      .then(async (res) => {
        if (!isMounted) return;
        if (res.ok) {
          const json = await res.json();
          const items = json.data?.items ?? [];
          setSpotlightWorks(items);
        } else {
          showToast(getSafeApiErrorMessage(res, "Failed to load spotlight works"), "error");
        }
      })
      .catch(() => {
        if (isMounted) showToast("Network error loading spotlight works", "error");
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  // ─── Query 3: Theatre Works Feed ────────────────────────────────────────────
  useEffect(() => {
    if (!id) return;
    let isMounted = true;

    apiFetch(`/festivals/${id}/theatre_works?limit=8`)
      .then(async (res) => {
        if (!isMounted) return;
        if (res.ok) {
          const json = await res.json();
          const items = json.data?.items ?? [];
          const mapped: TheatreItem[] = items.map((w: any) => ({
            id: w.id,
            title: w.title || undefined,
            category: w.workType,
            thumbnail: w.thumbnail || undefined,
            image: w.thumbnail || undefined,
            srcId: w.srcId,
            platform: w.platform?.toLowerCase(),
          }));
          setTheatreWorks(mapped);
        } else {
          showToast(getSafeApiErrorMessage(res, "Failed to load festival works"), "error");
        }
      })
      .catch(() => {
        if (isMounted) showToast("Network error loading festival works", "error");
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  const participants = useMemo(() => {
    return [...addedPanelists, ...backendPanelists];
  }, [addedPanelists, backendPanelists]);

  const festivalRules: string[] = useMemo(() => {
    if (!localFestival?.rules) return [];
    if (Array.isArray(localFestival.rules)) return localFestival.rules;
    if (typeof localFestival.rules === 'string') {
      return localFestival.rules
        .split('\n')
        .map((r: string) => r.trim())
        .filter((r: string) => r.length > 0);
    }
    return [];
  }, [localFestival?.rules]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleShare = useCallback(() => {
    if (typeof window === "undefined") return;
    const shareUrl = window.location.href;
    if (navigator.share) {
      void navigator.share({
        title: `Framehouse — ${localFestival?.title || "Festival"}`,
        text: `Check out ${localFestival?.title || "this festival"} on Framehouse`,
        url: shareUrl,
      }).catch((e: any) => {
        if (e?.name !== "AbortError") {
          void navigator.clipboard?.writeText(shareUrl);
        }
      });
      return;
    }
    void navigator.clipboard?.writeText(shareUrl);
  }, [localFestival?.title]);

  if (!localFestival || !set) {
    if (isLoading) return null;
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-4 text-white px-6 text-center">
        <p className={`text-xs uppercase tracking-widest ${loadError ? "text-red-400" : "text-white/40"}`}>
          {loadError || "Festival not found"}
        </p>
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[10px] font-black uppercase tracking-widest cursor-pointer"
        >
          Go Back
        </button>
      </div>
    );
  }

  const endMs = localFestival?.endDate ? new Date(localFestival.endDate).getTime() : NaN;
  const isEnded =
    localFestival?.status === 'CONCLUDED' ||
    (!Number.isNaN(endMs) && endMs < Date.now());
  const isUpcoming = !isEnded && localFestival?.status === 'UPCOMING';
  const isLive = !isEnded && !isUpcoming && localFestival?.status === 'LIVE';
  const isOrganizer = Boolean(
    currentArtist?.id &&
      localFestival?.organizerId &&
      String(currentArtist.id) === String(localFestival.organizerId)
  );
  const isPanelist = Boolean(
    currentArtist?.id &&
      participants.some((p) => String(p.id) === String(currentArtist.id))
  );

  const handleUpdateFestival = async (updates: {
    title: string;
    description: string;
    rules: string[];
    startDate: string;
    endDate: string;
  }): Promise<boolean> => {
    if (!id || isEnded) return false;
    try {
      const res = await apiFetch(`/festivals/${id}/update`, {
        method: 'POST',
        body: JSON.stringify({
          name: updates.title.trim() || null,
          description: updates.description.trim() || null,
          rules: updates.rules.length > 0 ? updates.rules.join('\n') : null,
          start_date: updates.startDate || null,
          end_date: updates.endDate || null,
        }),
      });
      if (!res.ok) {
        if (!isAuthGuardBlocked(res)) {
          showToast(getSafeApiErrorMessage(res, "Failed to update festival"), "error");
        }
        return false;
      }

      setLocalFestival((prev: any) => (prev ? { ...prev, ...updates } : prev));
      showToast("Festival updated", "success");
      return true;
    } catch {
      showToast("Network error while updating festival", "error");
      return false;
    }
  };

  const handleAddPanelist = async (member: SetMember): Promise<boolean> => {
    if (!id || isEnded) return false;
    try {
      const res = await apiFetch(`/festivals/${id}/panelists/update`, {
        method: 'POST',
        body: JSON.stringify({
          insert: true,
          artist_id: member.profileId,
        }),
      });
      if (!res.ok) {
        if (!isAuthGuardBlocked(res)) {
          showToast(getSafeApiErrorMessage(res, "Failed to add panelist"), "error");
        }
        return false;
      }

      const added: OriginalArtist = {
        id: member.profileId,
        name: member.name,
        image: member.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}`,
        spirit: 0,
        works: 0,
      };
      setAddedPanelists((prev) =>
        prev.some((p) => String(p.id) === String(member.profileId)) ? prev : [added, ...prev]
      );
      setLocalFestival((prev: any) =>
        prev
          ? {
              ...prev,
              panelistsTotal:
                typeof prev.panelistsTotal === 'number' ? prev.panelistsTotal + 1 : prev.panelistsTotal,
            }
          : prev
      );
      showToast(`${member.name} added as panelist`, "success");
      return true;
    } catch {
      showToast("Network error while adding panelist", "error");
      return false;
    }
  };

  const festivalCommands: CommandItem[] = [
    { 
      label: 'Update Festival', 
      icon: <Settings className="w-4 h-4" />, 
      action: () => setIsUpdateModalOpen(true),
      description: 'Curation & Rules (Organizer)',
      visible: isOrganizer && !isEnded,
    },
    { 
      label: 'Panelist Upload', 
      icon: <Upload className="w-4 h-4 text-yellow-400" />, 
      action: () => navigate(`/works/new?festivalId=${id}&role=panelist`),
      description: 'Submit Official Entry',
      visible: isPanelist && !isEnded,
    },
    { 
      label: 'Member Upload', 
      icon: <Upload className="w-4 h-4" />, 
      action: () => navigate(`/works/new?festivalId=${id}&role=member`),
      description: 'Submit Community Work',
      visible: !isEnded,
    },
    { 
      label: 'Add Panelist', 
      icon: <Plus className="w-4 h-4" />, 
      action: () => setIsAddPanelistModalOpen(true),
      description: 'Invite Creator (Organizer)',
      visible: isOrganizer && !isEnded,
    },
    { 
      label: 'Share', 
      icon: <Share2 className="w-4 h-4" />, 
      action: handleShare,
      description: 'Copy festival link',
      visible: true,
    },
  ];

  return (
    <div className="min-h-screen bg-surface-deep text-white pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] md:pb-16">
      <CinematicPageHeader
        title={localFestival.title}
        onBack={() => navigate(-1)}
        onTitleClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        rightActions={<CommandCenter contextTitle="Festival Actions" items={festivalCommands} />}
      />

      {/* ─── Layer I: Atmos Header ────────────────────────────────────────── */}
      <section className="relative w-full h-[60vh] md:h-[75vh] flex flex-col justify-end">
        {/* Immersive Cover Image */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {localFestival.coverImage ? (
            <PosterImage 
              src={localFestival.coverImage} 
              alt={localFestival.title}
              info={localFestival.status}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover object-top opacity-60 mix-blend-screen"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#050505] to-transparent opacity-80" />
        </div>

        <div className="relative z-10 px-4 md:px-8 pb-4 pt-20">
          <div className="max-w-4xl">
            {/* Status & Set */}
            <div className="flex items-center gap-3 mb-6">
               {isLive ? (
                 <div className="flex items-center gap-1.5 px-2.5 py-1 bg-red-600 rounded-[3px]">
                   <span className="w-1.5 h-1.5 rounded-xl bg-white animate-pulse" />
                   <span className="text-[8px] font-black uppercase tracking-[0.25em] text-white">Live</span>
                 </div>
               ) : (
                 <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white/10 rounded-[3px]">
                   <span className="text-[8px] font-black uppercase tracking-[0.25em] text-white/50">
                     {isUpcoming ? 'Upcoming' : 'Ended'}
                   </span>
                 </div>
               )}
               <span className="text-[9px] font-black uppercase tracking-[0.3em] text-white/50">
                 {set.title}
               </span>
            </div>

            <h1 
              className="font-black text-white uppercase tracking-tight leading-[0.9] mb-6 drop-shadow-2xl"
              style={{ fontSize: 'clamp(2.5rem, 8vw, 6rem)' }}
            >
              {localFestival.title}
            </h1>

            <p className="text-xs md:text-sm text-white/50 leading-relaxed max-w-2xl mb-8">
              {localFestival.description}
            </p>

            <div className="flex items-center gap-6">
               <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-6 py-3 rounded-xl backdrop-blur-md shadow-2xl">
                 <Clock className="w-4 h-4 text-white/40" />
                 <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/60">
                   {new Date(localFestival.endDate).toLocaleDateString()}
                 </span>
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Festival Statements & Rules ───────────────────────────────────── */}
      {festivalRules.length > 0 && (
        <section className="px-4 md:px-8 pt-8 pb-4 max-w-6xl mx-auto w-full" aria-label="Festival Statements & Rules">
          <div className="bg-surface-deep/80 border border-white/[0.06] rounded-2xl p-6 md:p-8 backdrop-blur-md shadow-2xl">
            <div className="flex items-center gap-2 mb-4">
              <span className="w-2 h-2 rounded-full bg-amber-500/80" />
              <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40">
                Festival Statements & Rules
              </h2>
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {festivalRules.map((rule, i) => (
                <li key={i} className="flex items-start gap-3 bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                  <span className="font-mono text-xs font-bold text-amber-500/60 mt-0.5 flex-shrink-0">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="text-xs md:text-sm text-white/80 leading-relaxed font-sans font-medium">
                    {rule}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ─── Layer II: Panelist Spotlight ─────────────────────────────────── */}
      {spotlightWorks.length > 0 ? (
        <FestivalSpotlightPlayer works={spotlightWorks} feedItems={theatreWorks} />
      ) : (
        <RecentReleasesSection 
          title="Panelist Spotlight" 
          works={spotlightWorks}
          className="pt-4 pb-6"
        />
      )}

      {/* ─── Layer III: Panelists ─────────────────────────────────────────── */}
      <ArtistSpotlightGrid 
        title="Panelists"
        artists={participants}
        rows={2}
        variant="default"
        containerClassName="pt-4 pb-6"
      />

      {/* ─── Layer IV: Festival Theatre Preview ───────────────────────────── */}
      <TheatrePreviewSection
        title={`${localFestival.title} Theatre`}
        works={theatreWorks}
        enterUrl={`/festivals/${localFestival.id}/theatre`}
      />

      {/* Modals */}
      {isUpdateModalOpen && localFestival && !isEnded && (
        <UpdateFestivalModal
          isOpen={isUpdateModalOpen}
          festival={localFestival}
          onClose={() => setIsUpdateModalOpen(false)}
          onSave={handleUpdateFestival}
        />
      )}

      {isAddPanelistModalOpen && !isEnded && (
        <AddPanelistModal
          isOpen={isAddPanelistModalOpen}
          setId={localFestival?.setId}
          existingPanelistIds={participants.map((p) => String(p.id))}
          onClose={() => setIsAddPanelistModalOpen(false)}
          onAdd={handleAddPanelist}
        />
      )}
    </div>
  );
}
