import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { ensureUserProfile, fetchUserProfile } from '@/lib/supabaseDb';
import { queryClientInstance } from '@/lib/query-client';
import { stripAuthUrlParams } from '@/lib/authReturnTo';

const AuthContext = createContext();

// Clear per-user cached draft/companion entries while keeping appearance preferences.
export function clearUserLocalCaches() {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      if (
        key.startsWith('pfw:') ||
        key.startsWith('pfw_warp_repeat_step_') ||
        key.startsWith('pfw_weft_repeat_step_')
      ) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
    window.sessionStorage.removeItem('pfw:oauth-return-to');
  } catch {
    // Ignore storage access errors
  }
}

function mergeUserAndProfile(authUser, profile) {
  if (!authUser) return null;
  const fallbackName =
    authUser.user_metadata?.full_name ||
    authUser.user_metadata?.name ||
    authUser.email?.split('@')[0] ||
    'Weaver';
  return {
    id: authUser.id,
    email: profile?.email || authUser.email || '',
    full_name: profile?.full_name || fallbackName,
    role: profile?.role || 'user',
  };
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingPublicSettings] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const loadSessionUser = useCallback(async (session) => {
    const authUser = session?.user ?? null;
    if (!authUser) {
      setUser(null);
      setProfile(null);
      setIsAuthenticated(false);
      setIsLoadingAuth(false);
      setAuthChecked(true);
      return null;
    }

    const immediateProfile = {
      id: authUser.id,
      email: authUser.email || '',
      full_name:
        authUser.user_metadata?.full_name ||
        authUser.user_metadata?.name ||
        authUser.email?.split('@')[0] ||
        'Weaver',
      role: 'user',
    };
    setProfile((prev) => (prev?.id === authUser.id ? prev : immediateProfile));
    setUser((prev) =>
      prev?.id === authUser.id ? prev : mergeUserAndProfile(authUser, immediateProfile)
    );
    setIsAuthenticated(true);
    setAuthError(null);
    setIsLoadingAuth(false);
    setAuthChecked(true);

    ensureUserProfile(authUser)
      .then((userProfile) => {
        if (!userProfile) return;
        setProfile(userProfile);
        setUser(mergeUserAndProfile(authUser, userProfile));
      })
      .catch(() => {
        // Keep the session active; avoid logging raw profile or token payloads.
      });

    return immediateProfile;
  }, []);

  const checkUserAuth = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setUser(null);
      setProfile(null);
      setIsAuthenticated(false);
      setIsLoadingAuth(false);
      setAuthChecked(true);
      return;
    }
    try {
      setIsLoadingAuth(true);
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      await loadSessionUser(data.session);
      // Remove any OAuth/PKCE callback params only after Supabase has read them,
      // unless we're on a route displaying its own callback error message.
      if (
        typeof window !== 'undefined' &&
        !window.location.pathname.endsWith('/login') &&
        !window.location.pathname.endsWith('/reset-password')
      ) {
        stripAuthUrlParams();
      }
    } catch {
      setUser(null);
      setProfile(null);
      setIsAuthenticated(false);
      setIsLoadingAuth(false);
      setAuthChecked(true);
    }
  }, [loadSessionUser]);

  const refreshProfile = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || !user?.id) return null;
    const latest = await fetchUserProfile(user.id);
    if (latest) {
      setProfile(latest);
      setUser((prev) => (prev ? { ...prev, ...latest } : prev));
    }
    return latest;
  }, [user?.id]);

  useEffect(() => {
    checkUserAuth();
    if (!isSupabaseConfigured || !supabase) return undefined;

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        queryClientInstance.clear();
        clearUserLocalCaches();
      }
      loadSessionUser(session);
    });
    return () => {
      subscription?.subscription?.unsubscribe();
    };
  }, [checkUserAuth, loadSessionUser]);

  const clearLocalAuthState = useCallback(() => {
    setUser(null);
    setProfile(null);
    setIsAuthenticated(false);
    queryClientInstance.clear();
    clearUserLocalCaches();
  }, []);

  const logout = useCallback(async ({ scope = 'global' } = {}) => {
    clearLocalAuthState();
    if (supabase) {
      try {
        await supabase.auth.signOut({ scope });
      } catch {
        // Fallback to clearing local browser session if remote revocation fails.
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      }
    }
  }, [clearLocalAuthState]);

  const navigateToLogin = () => {
    const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
    const loginPath = `${base}/login`;
    if (typeof window !== 'undefined' && window.location.pathname !== loginPath) {
      window.location.assign(loginPath);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAuthenticated,
        isLoadingAuth,
        isLoadingPublicSettings,
        authError,
        authChecked,
        isConfigured: isSupabaseConfigured,
        logout,
        clearLocalAuthState,
        navigateToLogin,
        checkUserAuth,
        checkAppState: checkUserAuth,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
