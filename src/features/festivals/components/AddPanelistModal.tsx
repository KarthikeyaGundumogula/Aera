import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, UserPlus, Search, Loader2 } from 'lucide-react';
import { ModalWrapper } from '../../shared/modals/ModalWrapper';
import { ProfileTile } from '../../../components/ProfileTile';
import { useSetMemberSearch, SetMember } from '../../sets/hooks/useSetMemberSearch';

interface AddPanelistModalProps {
  isOpen: boolean;
  setId?: string;
  existingPanelistIds?: string[];
  onClose: () => void;
  onAdd: (member: SetMember) => Promise<boolean>;
}

export function AddPanelistModal({
  isOpen,
  setId,
  existingPanelistIds = [],
  onClose,
  onAdd,
}: AddPanelistModalProps) {
  const [searchInput, setSearchInput] = useState('');
  const [selectedMember, setSelectedMember] = useState<SetMember | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { members: searchMembers, loading, error } = useSetMemberSearch(
    setId,
    searchInput,
    isOpen
  );

  useEffect(() => {
    if (!isOpen) {
      setSearchInput('');
      setSelectedMember(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  const availableMembers = useMemo(() => {
    const existingSet = new Set(existingPanelistIds.map(String));
    return searchMembers.filter((m) => !existingSet.has(String(m.profileId)));
  }, [searchMembers, existingPanelistIds]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember || isSubmitting) return;

    setIsSubmitting(true);
    const ok = await onAdd(selectedMember);
    setIsSubmitting(false);

    if (ok) {
      setSearchInput('');
      setSelectedMember(null);
      onClose();
    }
  };

  return (
    <ModalWrapper isOpen={isOpen} onClose={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="w-full max-w-md bg-surface-deep border border-white/10 rounded-3xl p-6 md:p-8 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-all z-10 cursor-pointer"
        >
          <X size={16} />
        </button>

        <h2 className="text-2xl font-black uppercase tracking-tight mb-6 pr-8 text-white">
          Add Panelist
        </h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 ml-1">
              Search Set Members
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (selectedMember) setSelectedMember(null);
                }}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 pr-10 text-sm font-medium text-white focus:border-white focus:ring-1 focus:ring-white/20 outline-none transition-all placeholder:text-white/20"
                placeholder="Type a set member's name or handle..."
                autoFocus
              />
              {loading ? (
                <Loader2 className="w-4 h-4 text-white/40 absolute right-4 top-1/2 -translate-y-1/2 animate-spin pointer-events-none" />
              ) : (
                <Search className="w-4 h-4 text-white/30 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
            </div>
          </div>

          {selectedMember ? (
            <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30">
              <div className="min-w-0 flex-1">
                <ProfileTile
                  id={selectedMember.profileId}
                  name={selectedMember.name}
                  handle={selectedMember.handle}
                  avatar={selectedMember.avatar}
                  role={selectedMember.role}
                />
              </div>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="p-2 rounded-xl text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                aria-label="Clear selection"
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={loading ? 'loading' : 'list'}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="max-h-56 overflow-y-auto no-scrollbar rounded-2xl border border-white/10 bg-white/[0.02] p-2 flex flex-col gap-1"
              >
                {!setId ? (
                  <p className="text-xs text-white/40 text-center py-6">
                    Set context unavailable.
                  </p>
                ) : error ? (
                  <p className="text-xs text-red-400 text-center py-6">{error}</p>
                ) : loading && availableMembers.length === 0 ? (
                  <p className="text-xs text-white/40 text-center py-6">
                    Searching set members...
                  </p>
                ) : availableMembers.length > 0 ? (
                  availableMembers.map((member) => (
                    <ProfileTile
                      key={member.profileId}
                      id={member.profileId}
                      name={member.name}
                      handle={member.handle}
                      avatar={member.avatar}
                      role={member.role}
                      actionIcon={<UserPlus size={14} />}
                      onClick={() => setSelectedMember(member)}
                    />
                  ))
                ) : (
                  <p className="text-xs text-white/40 text-center py-6">
                    {searchInput.trim()
                      ? 'No matching set members available.'
                      : 'No eligible set members found.'}
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          )}

          <div className="flex justify-end gap-3 mt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] text-white/40 hover:text-white bg-white/5 hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedMember || isSubmitting}
              className="px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] text-black bg-white hover:bg-white/90 shadow-[0_10px_30px_rgba(255,255,255,0.15)] transition-all flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
              {isSubmitting ? 'Adding...' : 'Add Panelist'}
            </button>
          </div>
        </form>
      </motion.div>
    </ModalWrapper>
  );
}
