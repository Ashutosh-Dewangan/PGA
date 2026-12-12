import { useState, useRef, useEffect } from 'react';
import {
  Sun,
  Moon,
  Bell,
  Menu,
  LogOut,
  Settings,
  CheckCheck,
  Sparkles,
} from 'lucide-react';
import { useTheme, useAuth, useRouter, useAppData } from '../../hooks/useAppContexts';
import { getTimeGreeting } from '../../utils/dateUtils';
import BrandLogo from '../common/BrandLogo';

const PAGE_META = {
  '/dashboard': {
    eyebrow: 'YOUR PERSONAL SPACE',
    subtitle: "What's rolling today?",
  },
  '/planner': {
    eyebrow: 'AI DAILY PLANNER',
    subtitle: 'Arrange a humane, realistic schedule around tasks, goals, and breaks',
  },
  '/companion': {
    eyebrow: 'GUIDED CONVERSATIONS',
    subtitle: 'Reflect, organize thoughts, or plan calmly',
  },
  '/space': {
    eyebrow: 'PRIVATE SANCTUARY',
    subtitle: 'Journal freely, capture notes, and practice daily reflection',
  },
  '/goals': {
    eyebrow: 'PURPOSEFUL PROGRESS',
    subtitle: 'Set meaningful milestones and track steady momentum',
  },
  '/progress': {
    eyebrow: 'PERSONAL ANALYTICS',
    subtitle: 'Observe mood check-ins, goal trends, and daily habits',
  },
  '/insights': {
    eyebrow: 'WEEKLY PERSONAL INSIGHTS',
    subtitle: 'Review weekly wins, comparisons, and calm suggestions',
  },
  '/journeys': {
    eyebrow: 'GUIDED PERSONAL JOURNEYS',
    subtitle: 'Step-by-step daily programmes for habits, clarity, and reflection',
  },
  '/learn': {
    eyebrow: 'CURATED GUIDES',
    subtitle: 'Practical reading on well-being, focus, and personal growth',
  },
  '/break': {
    eyebrow: 'MINDFUL RESET',
    subtitle: 'Step back for guided breathing, focus timers, and grounding',
  },
  '/support': {
    eyebrow: 'CARE & HELPLINES',
    subtitle: 'Verified Indian support services and professional care pathways',
  },
  '/settings': {
    eyebrow: 'PREFERENCES & DATA',
    subtitle: 'Personalize appearance, reminders, and local prototype storage',
  },
};

export function Navbar({ onOpenMobileMenu }) {
  const { dark, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const { currentPath, navigate } = useRouter();
  const {
  notifications: notificationData,
  markNotificationRead,
  markAllNotificationsRead,
} = useAppData();

const notifications = Array.isArray(notificationData)
  ? notificationData
  : [];

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const firstName = user?.name?.split(' ')[0] || 'Member';
  const initials = (user?.name || 'M')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const pageMeta = PAGE_META[currentPath] || PAGE_META['/dashboard'];

  const pageTitle =
    currentPath === '/dashboard'
      ? `${getTimeGreeting()}, ${firstName}!`
      : {
          '/planner': 'Daily Planner',
          '/companion': 'AI Companion',
          '/space': 'My Space',
          '/goals': 'My Goals',
          '/progress': 'My Progress',
          '/insights': 'Weekly Insights',
          '/journeys': 'Guided Journeys',
          '/learn': 'Learn & Grow',
          '/break': 'Take a Break',
          '/support': 'Find Support',
          '/settings': 'Settings',
        }[currentPath] || 'PGA Workspace';

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <header className="topbar flex-wrap gap-3">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="md:hidden mt-1 p-2 rounded-xl bg-white/80 dark:bg-[#30273D]/90 border border-[#C8A8E9]/30 text-[#483957] dark:text-[#F4E7F8] shadow-xs"
        >
          <Menu size={20} />
        </button>

        <div className="md:hidden mt-1 w-9 h-9 rounded-xl bg-white/85 dark:bg-[#30273D]/95 border border-[#C8A8E9]/30 p-1.5 flex items-center justify-center shrink-0 shadow-xs">
          <BrandLogo variant="icon" decorative className="w-full h-full" />
        </div>

        <div>
          <span className="eyebrow block">{pageMeta.eyebrow}</span>
          <h1 className="font-extrabold">{pageTitle}</h1>
          <p className="m-0">{pageMeta.subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 ml-auto">
        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
            className="theme-button relative flex items-center justify-center hover:scale-[1.02] transition"
          >
            <Bell size={19} aria-hidden="true" />
            <span className="sr-only">
              {unreadCount > 0
                ? `Notifications (${unreadCount} unread)`
                : 'Notifications'}
            </span>
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#E3AADD] text-[#3A274B] text-[10px] font-extrabold flex items-center justify-center shadow-xs"
              >
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[88vw] rounded-2xl bg-white/95 dark:bg-[#2B2338] border border-[#C8A8E9]/30 shadow-xl p-3.5 z-40">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#C8A8E9]/20">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#69577E] dark:text-[#C3B3CD]">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#76569A] dark:text-[#E3AADD] hover:underline bg-transparent border-0"
                  >
                    <CheckCheck size={13} /> Mark all read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <p className="text-xs text-[#8E7E98] dark:text-[#C3B3CD] py-4 text-center m-0">
                  You are all caught up!
                </p>
              ) : (
                <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setNotifOpen(false);
                        if (n.route) navigate(n.route);
                      }}
                      className={`text-left p-2.5 rounded-xl border transition ${
                        n.read
                          ? 'bg-transparent border-transparent opacity-75 hover:bg-[#F4E7F8]/60 dark:hover:bg-[#3A2F4B]'
                          : 'bg-[#F4E7F8]/80 dark:bg-[#3A2F4B]/80 border-[#C8A8E9]/30 hover:brightness-98'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#483957] dark:text-[#F4E7F8]">
                          {n.title}
                        </span>
                        {!n.read && (
                          <span className="w-2 h-2 rounded-full bg-[#C8A8E9] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#7D6C8C] dark:text-[#C3B3CD] mt-0.5 mb-1">
                        {n.description}
                      </p>
                      <span className="text-[10px] text-[#947CA7]">{n.time}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          type="button"
          className="theme-button flex items-center justify-center hover:scale-[1.02] transition"
          onClick={toggleTheme}
          aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {dark ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        {/* User Profile */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-xl border border-[#C8A8E9]/30 bg-white/80 dark:bg-[#30273D]/90 text-[#483957] dark:text-[#F4E7F8] hover:bg-white dark:hover:bg-[#3A2F4B] transition"
          >
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold text-[#3A274B]"
              style={{
                background:
                  user?.avatarColor || 'linear-gradient(135deg, #E3AADD, #C3C7F4)',
              }}
            >
              {initials}
            </span>
            <span className="hidden sm:inline text-xs font-bold">{firstName}</span>
            <span className="sr-only">User profile menu</span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white/95 dark:bg-[#2B2338] border border-[#C8A8E9]/30 shadow-xl p-3 z-40">
              <div className="flex items-center gap-3 pb-3 mb-2 border-b border-[#C8A8E9]/20">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-extrabold text-[#3A274B] shrink-0"
                  style={{
                    background:
                      user?.avatarColor || 'linear-gradient(135deg, #E3AADD, #C3C7F4)',
                  }}
                >
                  {initials}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold truncate text-[#483957] dark:text-[#F4E7F8]">
                    {user?.name || 'Member'}
                  </div>
                  <div className="text-[11px] text-[#8E7E98] dark:text-[#C3B3CD] truncate">
                    {user?.email || ''}
                  </div>
                  <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-[#F4E7F8] dark:bg-[#3D314F] text-[10px] font-bold text-[#76569A] dark:text-[#E3AADD]">
                    <Sparkles size={10} />{' '}
                    {user?.emailConfirmed ? 'Verified Account' : 'PGA Account'}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/settings');
                  }}
                  className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-[#483957] dark:text-[#F4E7F8] hover:bg-[#F4E7F8] dark:hover:bg-[#3A2F4B] transition text-left"
                >
                  <Settings size={15} /> Profile & Settings
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-[#9B3B3B] dark:text-[#F6BCBA] hover:bg-[#F2DDDC]/60 dark:hover:bg-[#493241] transition text-left"
                >
                  <LogOut size={15} /> Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
