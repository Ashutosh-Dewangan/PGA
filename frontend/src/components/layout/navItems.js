import {
  Home,
  MessageCircle,
  BookOpen,
  Target,
  TrendingUp,
  GraduationCap,
  Coffee,
  LifeBuoy,
  Settings,
  CalendarClock,
  BarChart3,
  Compass,
} from 'lucide-react';

export const PRIMARY_NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: Home },
  { path: '/planner', label: 'Daily Planner', icon: CalendarClock },
  { path: '/companion', label: 'AI Companion', icon: MessageCircle },
  { path: '/space', label: 'My Space', icon: BookOpen },
  { path: '/goals', label: 'My Goals', icon: Target },
  { path: '/progress', label: 'My Progress', icon: TrendingUp },
  { path: '/insights', label: 'Weekly Insights', icon: BarChart3 },
  { path: '/journeys', label: 'Journeys', icon: Compass },
  { path: '/learn', label: 'Learn & Grow', icon: GraduationCap },
  { path: '/break', label: 'Take a Break', icon: Coffee },
  { path: '/support', label: 'Find Support', icon: LifeBuoy },
];

export const BOTTOM_NAV_ITEMS = [
  { path: '/settings', label: 'Settings', icon: Settings },
];

export const ALL_NAV_ITEMS = [...PRIMARY_NAV_ITEMS, ...BOTTOM_NAV_ITEMS];
