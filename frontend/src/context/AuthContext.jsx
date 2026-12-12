import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { AuthContext } from './contexts';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { removeStorage, STORAGE_KEYS } from '../utils/storage';

function mapUserWithProfile(authUser, profile = null) {
  if (!authUser) return null;
  const metaName =
    authUser.user_metadata?.full_name ||
    authUser.user_metadata?.name ||
    authUser.email?.split('@')[0] ||
    'Member';

  return {
    id: authUser.id,
    email: profile?.email || authUser.email || '',
    name: profile?.full_name?.trim() || metaName,
    role: profile?.role || 'Member',
    focusArea: profile?.focus_area || 'Personal Clarity & Well-being',
    bio: profile?.bio || '',
    avatarColor: profile?.avatar_color || '#C8A8E9',
    avatarUrl:
      profile?.avatar_url ||
      authUser.user_metadata?.avatar_url ||
      authUser.user_metadata?.picture ||
      null,
    emailConfirmed: Boolean(authUser.email_confirmed_at),
    provider: 'supabase',
  };
}

function getAuthRedirectOrigin() {
  const configured = import.meta.env.VITE_AUTH_REDIRECT_URL;
  if (typeof configured === 'string' && configured.trim()) {
    return configured.trim().replace(/\/+$/, '');
  }
  return window.location.origin.replace(/\/+$/, '');
}

function formatAuthErrorMessage(error) {
  if (!error) return 'An unexpected authentication error occurred.';
  const msg = error.message || String(error);
  const lower = msg.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address before signing in. Check your inbox or resend the verification link.';
  }
  if (lower.includes('user already registered')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts. Please wait a moment before trying again.';
  }
  if (lower.includes('jwt expired') || lower.includes('refresh_token_not_found')) {
    return 'Your session has expired. Please sign in again.';
  }
  return msg;
}

function extractUrlAuthError() {
  try {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const searchParams = new URLSearchParams(window.location.search);
    const errDesc =
      hashParams.get('error_description') ||
      searchParams.get('error_description') ||
      hashParams.get('error') ||
      searchParams.get('error');

    if (errDesc) {
      window.history.replaceState(null, '', window.location.pathname);
      return decodeURIComponent(errDesc.replace(/\+/g, ' '));
    }
  } catch {
    // Ignore URL parsing errors
  }
  return '';
}

async function fetchOrEnsureProfile(authUser) {
  if (!supabase || !authUser) return null;

  const { data: existing, error: fetchError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (!fetchError && existing) {
    return existing;
  }

  // Fallback if user was created before the DB trigger was installed
  const fallbackName =
    authUser.user_metadata?.full_name ||
    authUser.user_metadata?.name ||
    '';
  const fallbackAvatar =
    authUser.user_metadata?.avatar_url ||
    authUser.user_metadata?.picture ||
    null;

  const { data: created, error: upsertError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: authUser.id,
        full_name: fallbackName,
        email: authUser.email || null,
        avatar_url: fallbackAvatar,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .maybeSingle();

  if (upsertError) {
    console.warn('Could not sync user profile row:', upsertError.message);
    return null;
  }

  return created;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() =>
    Boolean(isSupabaseConfigured && supabase)
  );
  const [authNotice, setAuthNotice] = useState(() =>
    !isSupabaseConfigured || !supabase
      ? 'Supabase environment variables are missing. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
      : extractUrlAuthError()
  );
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  const hadActiveSessionRef = useRef(false);
  const manualLogoutRef = useRef(false);

  const syncSessionUser = useCallback(async (nextSession) => {
    setSession(nextSession);

    if (!nextSession?.user) {
      setUser(null);
      return;
    }

    hadActiveSessionRef.current = true;
    const profile = await fetchOrEnsureProfile(nextSession.user);
    setUser(mapUserWithProfile(nextSession.user, profile));
  }, []);

  useEffect(() => {
    // Clean up legacy prototype localStorage auth keys
    removeStorage(STORAGE_KEYS.AUTH_USER);
    removeStorage(STORAGE_KEYS.AUTH_USERS_DB);
    removeStorage(STORAGE_KEYS.AUTH_REMEMBER);
    removeStorage(STORAGE_KEYS.AUTH_INITIALIZED);

    if (!isSupabaseConfigured || !supabase) {
      return undefined;
    }

    let mounted = true;

    const initAuth = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!mounted) return;

        if (error) {
          setAuthNotice(formatAuthErrorMessage(error));
          await syncSessionUser(null);
        } else {
          await syncSessionUser(data?.session || null);
        }
      } catch (err) {
        if (mounted) {
          setAuthNotice(formatAuthErrorMessage(err));
          setUser(null);
          setSession(null);
        }
      } finally {
        if (mounted) setAuthLoading(false);
      }
    };

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!mounted) return;

      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      } else if (event === 'SIGNED_IN') {
        manualLogoutRef.current = false;
        setAuthNotice('');
      } else if (event === 'SIGNED_OUT') {
        setIsPasswordRecovery(false);
        if (hadActiveSessionRef.current && !manualLogoutRef.current) {
          setAuthNotice('Your session has expired. Please sign in again.');
        }
        hadActiveSessionRef.current = false;
        manualLogoutRef.current = false;
      }

      await syncSessionUser(nextSession);
      if (mounted) setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [syncSessionUser]);

  const clearAuthNotice = useCallback(() => {
    setAuthNotice('');
  }, []);

  const login = useCallback(async ({ email, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase client is not configured.' };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      const msg = formatAuthErrorMessage(error);
      const needsVerification = error.message
        ?.toLowerCase()
        .includes('email not confirmed');
      return { ok: false, error: msg, needsVerification };
    }

    setAuthNotice('');
    return { ok: true, session: data.session, user: data.user };
  }, []);

  const loginWithGoogle = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase client is not configured.' };
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: getAuthRedirectOrigin(),
      },
    });

    if (error) {
      return { ok: false, error: formatAuthErrorMessage(error) };
    }

    return { ok: true };
  }, []);

  const signup = useCallback(async ({ name, email, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase client is not configured.' };
    }

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        data: {
          full_name: trimmedName,
          name: trimmedName,
        },
        emailRedirectTo: `${getAuthRedirectOrigin()}/login`,
      },
    });

    if (error) {
      return { ok: false, error: formatAuthErrorMessage(error) };
    }

    // Supabase returns an empty identities array when an unconfirmed/existing email collides under obfuscation
    if (
      data?.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return {
        ok: false,
        error:
          'An account with this email may already exist. Please sign in or reset your password.',
      };
    }

    const requiresEmailVerification = Boolean(data?.user && !data?.session);
    return {
      ok: true,
      requiresEmailVerification,
      email: trimmedEmail,
      user: data?.user || null,
    };
  }, []);

  const resendVerificationEmail = useCallback(async (email) => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase client is not configured.' };
    }

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: {
        emailRedirectTo: `${getAuthRedirectOrigin()}/login`,
      },
    });

    if (error) {
      return { ok: false, error: formatAuthErrorMessage(error) };
    }

    return { ok: true };
  }, []);

  const sendPasswordReset = useCallback(async (email) => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase client is not configured.' };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${getAuthRedirectOrigin()}/login`,
    });

    if (error) {
      return { ok: false, error: formatAuthErrorMessage(error) };
    }

    return { ok: true };
  }, []);

  const updatePassword = useCallback(async (newPassword) => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase client is not configured.' };
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return { ok: false, error: formatAuthErrorMessage(error) };
    }

    setIsPasswordRecovery(false);
    return { ok: true };
  }, []);

  const updateProfile = useCallback(
    async (updates) => {
      if (!isSupabaseConfigured || !supabase || !session?.user) {
        return { ok: false, error: 'You must be signed in to update your profile.' };
      }

      const dbPayload = {};
      if (updates.name !== undefined) dbPayload.full_name = updates.name.trim();
      if (updates.focusArea !== undefined) dbPayload.focus_area = updates.focusArea.trim();
      if (updates.bio !== undefined) dbPayload.bio = updates.bio.trim();
      if (updates.avatarColor !== undefined) dbPayload.avatar_color = updates.avatarColor;

      const { data: updatedRow, error } = await supabase
        .from('profiles')
        .upsert(
          {
            id: session.user.id,
            email: session.user.email || null,
            ...dbPayload,
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();

      if (error) {
        return { ok: false, error: formatAuthErrorMessage(error) };
      }

      if (updates.name !== undefined) {
        await supabase.auth.updateUser({
          data: { full_name: updates.name.trim(), name: updates.name.trim() },
        });
      }

      setUser(mapUserWithProfile(session.user, updatedRow));
      return { ok: true, profile: updatedRow };
    },
    [session]
  );

  const logout = useCallback(async () => {
    manualLogoutRef.current = true;
    setIsPasswordRecovery(false);
    setAuthNotice('');

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.warn('Sign out error:', error.message);
      }
    }

    hadActiveSessionRef.current = false;
    setSession(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      session,
      accessToken: session?.access_token || null,
      isAuthenticated: Boolean(session?.user && user),
      authLoading,
      authNotice,
      isPasswordRecovery,
      authMode: 'supabase',
      clearAuthNotice,
      login,
      loginWithGoogle,
      signup,
      resendVerificationEmail,
      sendPasswordReset,
      updatePassword,
      updateProfile,
      logout,
    }),
    [
      user,
      session,
      authLoading,
      authNotice,
      isPasswordRecovery,
      clearAuthNotice,
      login,
      loginWithGoogle,
      signup,
      resendVerificationEmail,
      sendPasswordReset,
      updatePassword,
      updateProfile,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
