import { useEffect } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { RouterProvider } from './context/RouterContext';
import { AppDataProvider } from './context/AppDataContext';
import { useAuth, useRouter } from './hooks/useAppContexts';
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

function AppRoutes() {
  const { isAuthenticated } = useAuth();
  const { currentPath, navigate } = useRouter();

  const isAuthPage = currentPath === '/login' || currentPath === '/signup';

  useEffect(() => {
    if (!isAuthenticated && !isAuthPage) {
      navigate('/login', null, { replace: true });
    } else if (isAuthenticated && isAuthPage) {
      navigate('/dashboard', null, { replace: true });
    }
  }, [isAuthenticated, isAuthPage, navigate]);

  if (!isAuthenticated) {
    return currentPath === '/signup' ? <Signup /> : <Login />;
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
