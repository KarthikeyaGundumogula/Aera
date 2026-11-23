import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search } from 'lucide-react';
import { motion } from 'motion/react';
import { Logo } from '../../components/Logo';
import { ProfileNav } from '../../components/ProfileNav';
import { MobileTopHeader } from '../navigation/MobileTopHeader';
import { GlobalSearch } from '../../components/search/GlobalSearch';
import { DesktopHeader } from '../navigation/DesktopHeader';
import { FestivalStage } from './components/FestivalStage';
import { SetsGrid } from './components/SetsGrid';
import { CreateSetModal } from './components/CreateSetModal';

/**
 * @fileoverview SetsPage — The /sets route displaying festival stage and set registry.
 *
 * @module features/sets/SetsPage
 *
 * @why Consolidates the festival stage (horizontal snap scroll) and the set registry
 *      (grid-based set list) into a single dark luxury editorial page. This mirrors
 *      the layout conventions of OriginalPage, providing a consistent visual hierarchy
 *      across the application's core domain areas.
 *
 * @how Renders two distinct zones: Zone A contains the FestivalStage component for
 *      horizontal navigation of featured sets, and Zone B contains the SetsGrid component
 *      for list browsing. A CreateSetModal is shown conditionally when the user triggers
 *      create-set flow from the grid header.
 *
 * @connections Consumes {@link FestivalStage}, {@link SetsGrid}, and {@link CreateSetModal}
 *      from ./components. Uses navigation hooks from react-router-dom and internal state
 *      for modal management.
 */
export function SetsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isCreateSetOpen, setIsCreateSetOpen] = useState(false);

  const getNavClassName = (active: boolean) =>
    `text-[11px] font-bold uppercase tracking-[0.2em] transition-colors ${active ? "text-white" : "text-white/60 hover:text-white"}`;

  return (
    <div className="min-h-screen bg-surface-deep overflow-y-auto no-scrollbar pt-16 md:pt-24">
      {/* Mobile Header */}
      <MobileTopHeader />

      {/* Sticky Theatre-Style Header (Desktop) */}
      <DesktopHeader />

      {/* Page body — padded below fixed header */}
      <div className="">
        {/* Zone A — Festival Stage */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className=""
        >
          <FestivalStage />
        </motion.div>

        {/* Zone B — Set Registry */}
        <SetsGrid onCreateSetClick={() => setIsCreateSetOpen(true)} />
      </div>

      <CreateSetModal
        isOpen={isCreateSetOpen}
        onClose={() => setIsCreateSetOpen(false)}
        onCreate={() => undefined}
      />
    </div>
  );
}
