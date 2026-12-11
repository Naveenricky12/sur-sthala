import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useStudio } from '../../storage/studioStore';
import { Sidebar } from './Sidebar';
import { TopNavbar } from './TopNavbar';
import { GlobalAudioPlayer } from './GlobalAudioPlayer';

export const AppShell: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { trackToolVisit } = useStudio();

  useEffect(() => {
    trackToolVisit(location.pathname);
  }, [location.pathname, trackToolVisit]);

  return (
    <div className="min-h-screen flex bg-[var(--bg-primary)] text-[var(--text-primary)] studio-gradient-mesh">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <TopNavbar onOpenMobileMenu={() => setMobileOpen(true)} />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>

        <GlobalAudioPlayer />
      </div>
    </div>
  );
};
