import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { ensureUserProfile, fetchUserProfile } from '@/lib/supabaseDb';
import { queryClientInstance } from '@/lib/query-client';

const AuthContext = createContext();

function mergeUserAndProfile(authUser, profile) {
  if (!authUser) return null;
  return {
    id: authUser.id,
    email: profile?.email || authUser.email || '',
    full_name:
      profile?.full_name ||
      authUser.user_metadata?.full_name ||
      authUser.email?.split('@')[0] ||
      'Weaver',
    role: profile?.role || 'user',
    is_pro: profile?.is_pro === true,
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

    try {
      const userProfile = await ensureUserProfile(authUser);
      setProfile(userProfile);
      setUser(mergeUserAndProfile(authUser, userProfile));
      setIsAuthenticated(true);
      setAuthError(null);
      return userProfile;
    } catch (err) {
      console.error('Failed to load profile:', err);
      const fallbackProfile = {
        id: authUser.id,
        email: authUser.email || '',
        full_name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Weaver',
        role: 'user',
        is_pro: false,
      };
      setProfile(fallbackProfile);
      setUser(mergeUserAndProfile(authUser, fallbackProfile));
      setIsAuthenticated(true);
      return fallbackProfile;
    } finally {
      setIsLoadingAuth(false);
      setAuthChecked(true);
    }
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
    } catch (err) {
      console.error('Auth session check failed:', err);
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
      setUser((prev) => (prev ? { ...prev, ...latest, is_pro: latest.is_pro === true } : prev));
    }
    return latest;
  }, [user?.id]);

  useEffect(() => {
    checkUserAuth();
    if (!isSupabaseConfigured || !supabase) return undefined;

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      loadSessionUser(session);
    });
    return () => {
      subscription?.subscription?.unsubscribe();
    };
  }, [checkUserAuth, loadSessionUser]);

  const logout = async () => {
    setUser(null);
    setProfile(null);
    setIsAuthenticated(false);
    queryClientInstance.clear();
    if (supabase) {
      await supabase.auth.signOut();
    }
  };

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
        isPro: user?.is_pro === true,
        isAuthenticated,
        isLoadingAuth,
        isLoadingPublicSettings,
        authError,
        authChecked,
        isConfigured: isSupabaseConfigured,
        logout,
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
