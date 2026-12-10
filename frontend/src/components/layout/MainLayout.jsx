import { useState } from 'react';
import { useTheme, useRouter, useAppData } from '../../hooks/useAppContexts';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import GlobalMusicPlayer from '../music/GlobalMusicPlayer';

export function MainLayout({ children }) {
  const { dark } = useTheme();
  const { currentPath } = useRouter();
  const { isMusicPlayerOpen } = useAppData();
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className={dark ? 'dashboard dark' : 'dashboard'}>
      <Sidebar
        expanded={sidebarExpanded}
        onToggleExpand={() => setSidebarExpanded((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <main
        className={`dashboard-main flex flex-col ${
          isMusicPlayerOpen ? 'pb-24' : ''
        }`}
      >
        <Navbar onOpenMobileMenu={() => setMobileOpen(true)} />
        <div key={currentPath} className="page-transition flex-1">
          {children}
        </div>
      </main>

      <GlobalMusicPlayer />
    </div>
  );
}

export default MainLayout;
