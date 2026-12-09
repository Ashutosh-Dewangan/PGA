import { useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { RouterProvider } from './context/RouterContext';
import { AppDataProvider } from './context/AppDataContext';
import { useAuth, useRouter, useTheme } from './hooks/useAppContexts';
import MainLayout from './components/layout/MainLayout';

import Dashboard from './pages/Dashboard';
import Companion from './pages/Companion';
import MySpace from './pages/MySpace';
import MyGoals from './pages/MyGoals';
import MyProgress from './pages/MyProgress';
import LearnGrow from './pages/LearnGrow';
import TakeBreak from './pages/TakeBreak';
import FindSupport from './pages/FindSupport';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Signup from './pages/Signup';

const PAGE_COMPONENTS = {
  '/dashboard': Dashboard,
  '/companion': Companion,
  '/space': MySpace,
  '/goals': MyGoals,
  '/progress': MyProgress,
  '/learn': LearnGrow,
  '/break': TakeBreak,
  '/support': FindSupport,
  '/settings': Settings,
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
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#C3C7F4] to-[#C8A8E9] text-white flex items-center justify-center animate-pulse">
          <Sparkles size={21} />
        </div>
        <div className="text-sm font-extrabold tracking-tight">
          Restoring your PGA space...
        </div>
      </div>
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

  if (authLoading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated || isPasswordRecovery) {
    return currentPath === '/signup' && !isPasswordRecovery ? <Signup /> : <Login />;
  }

  const ActivePage = PAGE_COMPONENTS[currentPath] || Dashboard;

  return (
    <MainLayout>
      <ActivePage />
    </MainLayout>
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
