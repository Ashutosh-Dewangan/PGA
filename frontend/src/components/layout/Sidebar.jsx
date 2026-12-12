import { LogOut, ChevronRight, ChevronLeft, X } from 'lucide-react';
import { PRIMARY_NAV_ITEMS, BOTTOM_NAV_ITEMS } from './navItems';
import { useRouter, useAuth } from '../../hooks/useAppContexts';
import BrandLogo from '../common/BrandLogo';

export function Sidebar({
  expanded = false,
  onToggleExpand,
  mobileOpen = false,
  onCloseMobile,
}) {
  const { currentPath, navigate } = useRouter();
  const { logout } = useAuth();

  const handleNav = (path) => {
    navigate(path);
    if (onCloseMobile) onCloseMobile();
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
    if (onCloseMobile) onCloseMobile();
  };

  const renderNavButton = (item, showLabel) => {
    const Icon = item.icon;
    const isActive = currentPath === item.path;
    return (
      <button
        key={item.path}
        type="button"
        title={!showLabel ? item.label : undefined}
        aria-label={item.label}
        aria-current={isActive ? 'page' : undefined}
        onClick={() => handleNav(item.path)}
        className={`flex items-center gap-3 rounded-xl transition-all duration-200 border-0 ${
          showLabel ? 'w-full px-3 py-2.5 justify-start' : 'w-[42px] h-[42px] justify-center'
        } ${
          isActive
            ? 'bg-white/85 dark:bg-[#2B2338]/90 text-[#6B4894] dark:text-[#F4E7F8] shadow-sm font-bold'
            : 'bg-transparent text-[#58476E] dark:text-[#2D213D] hover:bg-white/55 dark:hover:bg-white/30 font-semibold'
        }`}
      >
        <Icon size={20} className="shrink-0" />
        {showLabel && <span className="text-xs truncate">{item.label}</span>}
      </button>
    );
  };

  return (
    <>
      {/* Desktop Sidebar — preserves the original gradient rail & compact aesthetic */}
      <aside
        aria-label="Primary Navigation"
        className={`hidden md:flex flex-col shrink-0 rounded-[18px] bg-gradient-to-b from-[#C3C7F4] to-[#C8A8E9] dark:from-[#4C426B] dark:to-[#63487C] py-5 transition-all duration-200 shadow-[0_5px_18px_rgba(91,65,112,0.09)] ${
          expanded ? 'w-[216px] px-3 items-stretch' : 'w-[66px] items-center'
        }`}
      >
        <div
          className={`flex items-center mb-5 ${
            expanded ? 'justify-between px-1.5' : 'flex-col gap-2'
          }`}
        >
          <button
            type="button"
            onClick={() => handleNav('/dashboard')}
            className="flex items-center gap-2.5 text-white bg-transparent border-0 p-1 rounded-xl hover:bg-white/15 transition"
            title="PGA (PGuidesA)"
            aria-label="PGA (PGuidesA)"
          >
            <div className="w-9 h-9 rounded-xl bg-white/85 dark:bg-[#2B2338]/90 p-1.5 flex items-center justify-center shrink-0 shadow-xs">
              <BrandLogo variant="icon" decorative className="w-full h-full" />
            </div>
            {expanded && (
              <div className="text-left leading-tight">
                <span className="block text-sm font-extrabold tracking-tight text-white">
                  PGA
                </span>
                <span className="block text-[10px] font-semibold text-white/85">
                  PGuidesA
                </span>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
            title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
            className="w-7 h-7 rounded-lg bg-white/25 hover:bg-white/45 text-white flex items-center justify-center transition"
          >
            {expanded ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
          </button>
        </div>

        <nav className={`flex flex-col gap-1.5 flex-1 overflow-y-auto pr-0.5 ${expanded ? 'w-full' : 'items-center'}`}>
          {PRIMARY_NAV_ITEMS.map((item) => renderNavButton(item, expanded))}
        </nav>

        <div
          className={`mt-auto pt-4 flex flex-col gap-2 ${
            expanded ? 'w-full border-t border-white/25' : 'items-center'
          }`}
        >
          {BOTTOM_NAV_ITEMS.map((item) => renderNavButton(item, expanded))}
          <button
            type="button"
            title={!expanded ? 'Logout' : undefined}
            aria-label="Logout"
            onClick={handleLogout}
            className={`flex items-center gap-3 rounded-xl transition-all duration-200 border-0 text-[#58476E] dark:text-[#F4E7F8] hover:bg-white/60 dark:hover:bg-white/15 font-semibold ${
              expanded ? 'w-full px-3 py-2.5 justify-start' : 'w-[42px] h-[42px] justify-center'
            }`}
          >
            <LogOut size={20} className="shrink-0" />
            {expanded && <span className="text-xs">Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-[#201B2B]/45 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-[260px] max-w-[82vw] h-full bg-gradient-to-b from-[#C3C7F4] via-[#C8A8E9] to-[#E3AADD] dark:from-[#372D4B] dark:to-[#4B3863] p-4 flex flex-col shadow-2xl">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-white/30">
              <div className="flex items-center gap-2.5 text-white">
                <div className="w-9 h-9 rounded-xl bg-white/85 dark:bg-[#2B2338]/90 p-1.5 flex items-center justify-center shrink-0 shadow-xs">
                  <BrandLogo variant="icon" decorative className="w-full h-full" />
                </div>
                <div>
                  <div className="text-sm font-extrabold">PGA</div>
                  <div className="text-[11px] text-white/85">PGuidesA Platform</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="w-8 h-8 rounded-xl bg-white/25 text-white flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>

            <nav className="flex flex-col gap-1.5 flex-1 overflow-y-auto">
              {PRIMARY_NAV_ITEMS.map((item) => renderNavButton(item, true))}
            </nav>

            <div className="pt-3 mt-3 border-t border-white/30 flex flex-col gap-1.5">
              {BOTTOM_NAV_ITEMS.map((item) => renderNavButton(item, true))}
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-[#58476E] dark:text-[#F4E7F8] hover:bg-white/55 transition"
              >
                <LogOut size={20} />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

export default Sidebar;
