import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Clapperboard, Heart, Layers, MessageSquareQuote, Sparkles } from "lucide-react";
import { SectionHeader } from "../../../components/SectionHeader";
import { apiFetch, getSafeApiErrorMessage, showToast } from "@/lib/api";
import type { DailyMemberDto, DailySignalType } from "./dailiesData";
import { DailiesViewer } from "./DailiesViewer";

const PILL_META: Record<DailySignalType, { label: string; icon: typeof Heart }> = {
  favorited: { label: "FAV", icon: Heart },
  breakdown: { label: "FRAME", icon: Layers },
  thought: { label: "THOUGHT", icon: MessageSquareQuote },
  recommended: { label: "PICK", icon: Sparkles },
};

export function DailiesSection() {
  const [members, setMembers] = useState<DailyMemberDto[]>([]);
  const [seenIds, setSeenIds] = useState<Record<string, boolean>>({});
  const [activeState, setActiveState] = useState<{
    memberIndex: number;
    itemIndex: number;
  } | null>(null);

  useEffect(() => {
    let isMounted = true;
    apiFetch("/dailies")
      .then(async (res) => {
        if (!isMounted) return;
        if (res.ok) {
          const json = await res.json();
          setMembers(json.data ?? []);
        } else {
          showToast(getSafeApiErrorMessage(res, "Failed to load dailies"), "error");
        }
      })
      .catch(() => {
        if (isMounted) {
          showToast("Unable to load dailies. Check your connection.", "error");
        }
      });
    return () => {
      isMounted = false;
    };
  }, []);

  if (members.length === 0) return null;

  const openMemberDailies = (memberIndex: number) => {
    const member = members[memberIndex];
    if (member) {
      setSeenIds((prev) => ({ ...prev, [member.id]: true }));
    }
    setActiveState({ memberIndex, itemIndex: 0 });
  };

  const handleChangeMember = (memberIndex: number, itemIndex = 0) => {
    const member = members[memberIndex];
    if (member) {
      setSeenIds((prev) => ({ ...prev, [member.id]: true }));
    }
    setActiveState({ memberIndex, itemIndex });
  };

  return (
    <>
      <div className="px-6 md:px-12 mb-5">
        <SectionHeader
          icon={Clapperboard}
          title="Dailies"
          containerClassName="opacity-100"
          actionNode={
            <span className="text-[9px] font-mono uppercase tracking-[0.25em] text-white/30">
              Last 7 Days
            </span>
          }
        />
      </div>

      <div className="w-full overflow-x-auto px-6 md:px-12 py-1 no-scrollbar">
        <div className="mx-auto flex w-max items-start justify-center gap-5 sm:gap-6">
          {members.map((member, index) => {
            const isSeen = Boolean(seenIds[member.id]);
            const leadItem = member.items[0];
            const pill = leadItem ? PILL_META[leadItem.signalType] : PILL_META.favorited;
            const PillIcon = pill.icon;
            const hasAvatar = Boolean(member.profilePicture && member.profilePicture.trim());

            return (
              <motion.button
                key={member.id}
                onClick={() => openMemberDailies(index)}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                className="group flex flex-col items-center gap-2.5 flex-shrink-0 w-[76px] sm:w-20 cursor-pointer focus:outline-none"
              >
                <div
                  className={`relative h-16 w-16 sm:h-[68px] sm:w-[68px] rounded-2xl overflow-hidden border transition-all duration-300 ${
                    isSeen
                      ? "border-white/[0.06] bg-[#0e0d0c] opacity-60 group-hover:opacity-90"
                      : "border-white/[0.12] bg-[#141312] group-hover:border-white/25"
                  }`}
                >
                  {hasAvatar ? (
                    <img
                      src={member.profilePicture}
                      alt={member.stageName}
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="h-full w-full p-2 flex items-center justify-center bg-[#141312]">
                      <div className="h-full w-full rounded-xl border border-white/[0.06] bg-[#191816] flex items-center justify-center">
                        <span className="text-[11px] font-black tracking-tight select-none">
                          <span className="text-white/90">F</span>
                          <span className="text-white/35">H</span>
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-center gap-1.5 w-full">
                  <p
                    className={`text-[10px] font-black uppercase tracking-[0.12em] truncate max-w-full transition-colors ${
                      isSeen
                        ? "text-white/45 group-hover:text-white/75"
                        : "text-white/90 group-hover:text-white"
                    }`}
                  >
                    {member.stageName}
                  </p>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[8px] font-black uppercase tracking-[0.16em] transition-colors ${
                      isSeen
                        ? "bg-white/[0.03] border-white/[0.06] text-white/35"
                        : "bg-amber-500/[0.08] border-amber-500/20 text-amber-400/90"
                    }`}
                  >
                    <PillIcon className="w-2.5 h-2.5" />
                    {pill.label}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {activeState && (
          <DailiesViewer
            members={members}
            activeMemberIndex={activeState.memberIndex}
            activeItemIndex={activeState.itemIndex}
            onChangeMember={handleChangeMember}
            onChangeItem={(itemIndex) =>
              setActiveState((prev) => (prev ? { ...prev, itemIndex } : null))
            }
            onClose={() => setActiveState(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
