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

function getProviderInfo(authUser) {
  const identityProviders = Array.isArray(authUser?.identities)
    ? authUser.identities.map((id) => String(id?.provider || '').toLowerCase()).filter(Boolean)
    : [];
  const metaProviders = Array.isArray(authUser?.app_metadata?.providers)
    ? authUser.app_metadata.providers.map((p) => String(p || '').toLowerCase()).filter(Boolean)
    : [];
  const primaryProvider = authUser?.app_metadata?.provider
    ? [String(authUser.app_metadata.provider).toLowerCase()]
    : [];
  const providers = Array.from(new Set([...identityProviders, ...metaProviders, ...primaryProvider]));
  return {
    providers,
    hasPasswordIdentity: providers.includes('email'),
    hasGoogleIdentity: providers.includes('google'),
  };
}

function mergeUserAndProfile(authUser, profile) {
  if (!authUser) return null;
  const fallbackName =
    authUser.user_metadata?.full_name ||
    authUser.user_metadata?.name ||
    authUser.email?.split('@')[0] ||
    'Weaver';
  const { providers, hasPasswordIdentity, hasGoogleIdentity } = getProviderInfo(authUser);
  // Always trust the verified Supabase Auth email over any stale profile column copy.
  const verifiedEmail = authUser.email || profile?.email || '';
  return {
    id: authUser.id,
    email: verifiedEmail,
    new_email: authUser.new_email || '',
    full_name: profile?.full_name || fallbackName,
    role: profile?.role || 'user',
    providers,
    hasPasswordIdentity,
    hasGoogleIdentity,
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
    setUser((prev) => {
      const merged = mergeUserAndProfile(authUser, prev?.id === authUser.id ? { ...immediateProfile, full_name: prev.full_name, role: prev.role } : immediateProfile);
      return merged;
    });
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
      // unless we're on a route displaying its own callback error/notice message.
      if (
        typeof window !== 'undefined' &&
        !window.location.pathname.endsWith('/login') &&
        !window.location.pathname.endsWith('/reset-password') &&
        !window.location.pathname.endsWith('/email-change')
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
      setUser((prev) =>
        prev
          ? {
              ...prev,
              full_name: latest.full_name || prev.full_name,
              role: latest.role || prev.role,
              email: prev.email || latest.email || '',
            }
          : prev
      );
    }
    return latest;
  }, [user?.id]);

  // Fetches the authoritative live user record from Supabase Auth (picks up
  // confirmed email changes, cleared/pending new_email, and provider identities).
  const refreshAuthUser = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return null;
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data?.user) return null;
      const authUser = data.user;
      let latestProfile = null;
      try {
        latestProfile = await fetchUserProfile(authUser.id);
        if (latestProfile) setProfile(latestProfile);
      } catch {
        latestProfile = null;
      }
      const merged = mergeUserAndProfile(authUser, latestProfile);
      setUser((prev) => {
        if (!prev || prev.id !== authUser.id) return merged;
        return {
          ...merged,
          full_name: latestProfile?.full_name || prev.full_name || merged.full_name,
        };
      });
      setIsAuthenticated(true);
      return merged;
    } catch {
      return null;
    }
  }, []);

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
    const base = (import.meta.env?.BASE_URL || '/').replace(/\/$/, '');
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
        refreshAuthUser,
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
