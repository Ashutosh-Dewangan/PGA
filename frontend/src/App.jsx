import { Suspense, lazy, useEffect } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { RouterProvider } from './context/RouterContext';
import { AppDataProvider } from './context/AppDataContext';
import { useAuth, useRouter, useTheme } from './hooks/useAppContexts';
import BrandLogo from './components/common/BrandLogo';

const MainLayout = lazy(() => import('./components/layout/MainLayout'));

const Dashboard = lazy(() => import('./pages/Dashboard'));
const DailyPlanner = lazy(() => import('./pages/DailyPlanner'));
const Companion = lazy(() => import('./pages/Companion'));
const MySpace = lazy(() => import('./pages/MySpace'));
const MyGoals = lazy(() => import('./pages/MyGoals'));
const MyProgress = lazy(() => import('./pages/MyProgress'));
const WeeklyInsights = lazy(() => import('./pages/WeeklyInsights'));
const GuidedJourneys = lazy(() => import('./pages/GuidedJourneys'));
const LearnGrow = lazy(() => import('./pages/LearnGrow'));
const TakeBreak = lazy(() => import('./pages/TakeBreak'));
const FindSupport = lazy(() => import('./pages/FindSupport'));
const Settings = lazy(() => import('./pages/Settings'));
const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));

const PAGE_COMPONENTS = {
  '/dashboard': Dashboard,
  '/planner': DailyPlanner,
  '/companion': Companion,
  '/space': MySpace,
  '/goals': MyGoals,
  '/progress': MyProgress,
  '/insights': WeeklyInsights,
  '/journeys': GuidedJourneys,
  '/learn': LearnGrow,
  '/break': TakeBreak,
  '/support': FindSupport,
  '/settings': Settings,
};

const ROUTE_TITLES = {
  '/login': 'Sign In — PGA (PGuidesA)',
  '/signup': 'Create Account — PGA (PGuidesA)',
  '/dashboard': 'Dashboard — PGA (PGuidesA)',
  '/planner': 'Daily Planner — PGA (PGuidesA)',
  '/companion': 'AI Companion — PGA (PGuidesA)',
  '/space': 'My Space — PGA (PGuidesA)',
  '/goals': 'My Goals — PGA (PGuidesA)',
  '/progress': 'My Progress & Mood Analytics — PGA (PGuidesA)',
  '/insights': 'Weekly Personal Insights — PGA (PGuidesA)',
  '/journeys': 'Guided Personal Journeys — PGA (PGuidesA)',
  '/learn': 'Learn & Grow — PGA (PGuidesA)',
  '/break': 'Take a Break — PGA (PGuidesA)',
  '/support': 'Find Support — PGA (PGuidesA)',
  '/settings': 'Settings & Profile — PGA (PGuidesA)',
};

function AuthLoadingScreen() {
  const { dark } = useTheme();

  return (
    <div
      className={`${
        dark
          ? 'dark bg-[#201B2B] text-[#F4E7F8]'
          : 'bg-gradient-to-br from-[#F4E7F8] via-[#F2DDDC] to-[#C3C7F4] text-[#483957]'
      } min-h-screen flex items-center justify-center p-6`}
    >
      <div className="rounded-3xl bg-white/85 dark:bg-[#2B2338]/95 border border-white/80 dark:border-[#C8A8E9]/20 shadow-[0_12px_32px_rgba(91,65,112,0.1)] px-8 py-7 flex flex-col items-center gap-3 backdrop-blur-md">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#F4E7F8] to-[#F2DDDC] dark:bg-[#201B2B]/90 dark:from-[#362B47] dark:to-[#2B2338] flex items-center justify-center p-2.5 shadow-xs animate-pulse">
          <BrandLogo variant="icon" decorative className="w-full h-full" />
        </div>
        <div className="text-sm font-extrabold tracking-tight">
          Restoring your PGA space...
        </div>
      </div>
    </div>
  );
}

function PageLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl bg-white/75 dark:bg-[#30273D]/90 border border-[#C8A8E9]/25 p-8 flex items-center justify-center gap-3 text-xs font-bold text-[#6E5C7E] dark:text-[#C3B3CD] min-h-[260px]"
    >
      <BrandLogo variant="icon" decorative className="w-5 h-5 animate-pulse" />
      <span>Loading view...</span>
    </div>
  );
}

function AppRoutes() {
  const { isAuthenticated, authLoading, isPasswordRecovery } = useAuth();
  const { currentPath, navigate } = useRouter();

  const isAuthPage = currentPath === '/login' || currentPath === '/signup';

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated && !isAuthPage) {
      navigate('/login', null, { replace: true });
    } else if (isAuthenticated && isAuthPage && !isPasswordRecovery) {
      navigate('/dashboard', null, { replace: true });
    }
  }, [authLoading, isAuthenticated, isAuthPage, isPasswordRecovery, navigate]);

  useEffect(() => {
    if (!isAuthenticated || isPasswordRecovery) {
      const authPath =
        currentPath === '/signup' && !isPasswordRecovery ? '/signup' : '/login';
      document.title = ROUTE_TITLES[authPath];
      return;
    }

    document.title =
      ROUTE_TITLES[currentPath] || 'PGA (PGuidesA) — Personal Guidance Platform';
  }, [currentPath, isAuthenticated, isPasswordRecovery]);

  if (authLoading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated || isPasswordRecovery) {
    return (
      <Suspense fallback={<AuthLoadingScreen />}>
        {currentPath === '/signup' && !isPasswordRecovery ? <Signup /> : <Login />}
      </Suspense>
    );
  }

  const ActivePage = PAGE_COMPONENTS[currentPath] || Dashboard;

  return (
    <Suspense fallback={<AuthLoadingScreen />}>
      <MainLayout>
        <Suspense fallback={<PageLoadingFallback />}>
          <ActivePage />
        </Suspense>
      </MainLayout>
    </Suspense>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RouterProvider>
          <AppDataProvider>
            <AppRoutes />
          </AppDataProvider>
        </RouterProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
