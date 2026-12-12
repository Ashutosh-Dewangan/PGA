import { useState, useEffect, useCallback, useMemo } from 'react';
import { RouterContext } from './contexts';

const VALID_ROUTES = new Set([
  '/',
  '/dashboard',
  '/planner',
  '/companion',
  '/space',
  '/goals',
  '/progress',
  '/insights',
  '/journeys',
  '/learn',
  '/break',
  '/support',
  '/settings',
  '/login',
  '/signup',
]);

function normalizePath(rawPath) {
  if (!rawPath) return '/dashboard';
  const clean = rawPath.split('?')[0].replace(/\/+$/, '') || '/';
  if (clean === '/') return '/dashboard';
  return VALID_ROUTES.has(clean) ? clean : '/dashboard';
}

export function RouterProvider({ children }) {
  const [currentPath, setCurrentPath] = useState(() =>
    normalizePath(window.location.pathname)
  );
  const [routeState, setRouteState] = useState(null);

  useEffect(() => {
    const handlePopState = (event) => {
      setCurrentPath(normalizePath(window.location.pathname));
      setRouteState(event.state || null);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((to, state = null, { replace = false } = {}) => {
    const normalized = normalizePath(to);
    if (replace) {
      window.history.replaceState(state, '', normalized);
    } else {
      window.history.pushState(state, '', normalized);
    }
    setCurrentPath(normalized);
    setRouteState(state);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const value = useMemo(
    () => ({
      currentPath,
      routeState,
      navigate,
    }),
    [currentPath, routeState, navigate]
  );

  return (
    <RouterContext.Provider value={value}>{children}</RouterContext.Provider>
  );
}
