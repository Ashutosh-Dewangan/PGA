import { useState, useCallback, useMemo } from 'react';
import { AuthContext } from './contexts';
import { readStorage, writeStorage, STORAGE_KEYS } from '../utils/storage';

const DEFAULT_DEMO_USER = {
  id: 'demo-user-ashu',
  name: 'Ashu',
  email: 'ashu@pguidesa.demo',
  role: 'Demo Explorer',
  focusArea: 'Personal Clarity & Study Balance',
  bio: 'Building calm, steady daily momentum on PGA.',
  avatarColor: '#C8A8E9',
  isDemo: true,
  provider: 'demo-localstorage',
};

function getInitialUsersDb() {
  const existing = readStorage(STORAGE_KEYS.AUTH_USERS_DB, null);
  if (Array.isArray(existing) && existing.length > 0) return existing;
  const seeded = [{ ...DEFAULT_DEMO_USER, demoPass: 'demo1234' }];
  writeStorage(STORAGE_KEYS.AUTH_USERS_DB, seeded);
  return seeded;
}

function getInitialSessionUser() {
  const initialized = readStorage(STORAGE_KEYS.AUTH_INITIALIZED, false);
  if (!initialized) {
    // Preserve immediate access to the existing Dashboard on first load while keeping full Demo Auth flow active.
    writeStorage(STORAGE_KEYS.AUTH_INITIALIZED, true);
    writeStorage(STORAGE_KEYS.AUTH_USER, DEFAULT_DEMO_USER);
    getInitialUsersDb();
    return DEFAULT_DEMO_USER;
  }
  return readStorage(STORAGE_KEYS.AUTH_USER, null);
}

function sanitizeUser(record) {
  if (!record) return null;
  const copy = { ...record };
  delete copy.demoPass;
  return copy;
}

/**
 * AuthProvider (Prototype localStorage Demo Auth)
 * Designed with an adapter interface ready to swap for Supabase Auth in production.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(getInitialSessionUser);
  const [rememberMe, setRememberMe] = useState(() =>
    readStorage(STORAGE_KEYS.AUTH_REMEMBER, true)
  );

  const persistSession = useCallback((nextUser, shouldRemember = true) => {
    setUser(nextUser);
    setRememberMe(shouldRemember);
    writeStorage(STORAGE_KEYS.AUTH_INITIALIZED, true);
    writeStorage(STORAGE_KEYS.AUTH_REMEMBER, shouldRemember);
    writeStorage(STORAGE_KEYS.AUTH_USER, nextUser);
  }, []);

  const login = useCallback(
    ({ email, password, remember = true }) => {
      const normalizedEmail = email.trim().toLowerCase();
      const users = getInitialUsersDb();
      const found = users.find((u) => u.email.toLowerCase() === normalizedEmail);

      if (!found) {
        return {
          ok: false,
          error: 'No demo account found for that email. Try signing up or using the Demo Account button.',
        };
      }

      if (found.demoPass && found.demoPass !== password) {
        return {
          ok: false,
          error: 'Incorrect password for this demo account.',
        };
      }

      const safeUser = sanitizeUser(found);
      persistSession({ ...safeUser, provider: 'demo-localstorage' }, remember);
      return { ok: true, user: safeUser };
    },
    [persistSession]
  );

  const loginDemo = useCallback(() => {
    const users = getInitialUsersDb();
    const demoRecord = users.find((u) => u.id === DEFAULT_DEMO_USER.id) || DEFAULT_DEMO_USER;
    const safeUser = sanitizeUser(demoRecord);
    persistSession({ ...safeUser, isDemo: true, provider: 'demo-localstorage' }, true);
    return { ok: true, user: safeUser };
  }, [persistSession]);

  const signup = useCallback(
    ({ name, email, password }) => {
      const normalizedEmail = email.trim().toLowerCase();
      const users = getInitialUsersDb();
      if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        return {
          ok: false,
          error: 'A demo account with this email already exists. Please log in instead.',
        };
      }

      const newUser = {
        id: `demo-${Date.now()}`,
        name: name.trim(),
        email: normalizedEmail,
        role: 'Member (Demo)',
        focusArea: 'Well-being & Productivity',
        bio: 'Exploring PGA personal guidance tools.',
        avatarColor: '#E3AADD',
        isDemo: true,
        provider: 'demo-localstorage',
      };

      writeStorage(STORAGE_KEYS.AUTH_USERS_DB, [
        ...users,
        { ...newUser, demoPass: password },
      ]);
      persistSession(newUser, true);
      return { ok: true, user: newUser };
    },
    [persistSession]
  );

  const updateProfile = useCallback(
    (updates) => {
      setUser((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, ...updates };
        writeStorage(STORAGE_KEYS.AUTH_USER, updated);
        const users = getInitialUsersDb();
        const nextDb = users.map((u) =>
          u.id === prev.id ? { ...u, ...updates } : u
        );
        writeStorage(STORAGE_KEYS.AUTH_USERS_DB, nextDb);
        return updated;
      });
    },
    []
  );

  const logout = useCallback(() => {
    setUser(null);
    writeStorage(STORAGE_KEYS.AUTH_INITIALIZED, true);
    writeStorage(STORAGE_KEYS.AUTH_USER, null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      rememberMe,
      authMode: 'demo-localstorage',
      login,
      loginDemo,
      signup,
      updateProfile,
      logout,
    }),
    [user, rememberMe, login, loginDemo, signup, updateProfile, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
