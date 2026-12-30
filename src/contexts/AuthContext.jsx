import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { DONOR_ACCOUNT_TYPES, RECIPIENT_ACCOUNT_TYPES } from '../lib/constants';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

function mergeAuthUser(authUser, profile, privateData) {
  if (!authUser) return null;
  const meta = authUser.user_metadata || {};
  const appMeta = authUser.app_metadata || {};
  return {
    id: authUser.id,
    email: authUser.email || privateData?.email || '',
    username: profile?.username || meta.username || '',
    org_name: profile?.org_name ?? meta.org_name ?? '',
    account_type: profile?.account_type || meta.account_type || '',
    region: profile?.region ?? meta.region ?? '',
    avatar_url: profile?.avatar_url ?? meta.avatar_url ?? '',
    is_verified: Boolean(profile?.is_verified),
    transfers_completed: profile?.transfers_completed ?? 0,
    role: appMeta.role === 'admin' ? 'admin' : 'user',
    phone: privateData?.phone ?? meta.phone ?? '',
    institution_domain: privateData?.institution_domain ?? meta.institution_domain ?? '',
    tax_id: privateData?.tax_id ?? meta.tax_id ?? '',
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const hydrateSeqRef = useRef(0);
  const hydratedUserIdRef = useRef(null);
  const inFlightUserIdRef = useRef(null);
  const showToast = useToast();

  const hydrateUser = useCallback(async (authUser, { force = false } = {}) => {
    if (!authUser) {
      hydratedUserIdRef.current = null;
      inFlightUserIdRef.current = null;
      setUser(null);
      return null;
    }

    // Deduplicate concurrent/duplicate auth events (getSession + INITIAL_SESSION / SIGNED_IN / TOKEN_REFRESHED)
    if (!force && (hydratedUserIdRef.current === authUser.id || inFlightUserIdRef.current === authUser.id)) {
      return null;
    }

    const seq = ++hydrateSeqRef.current;
    inFlightUserIdRef.current = authUser.id;
    try {
      const [profileRes, privateRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
        supabase.from('profile_private').select('*').eq('user_id', authUser.id).maybeSingle(),
      ]);
      if (seq !== hydrateSeqRef.current) return null;
      hydratedUserIdRef.current = authUser.id;
      inFlightUserIdRef.current = null;
      const merged = mergeAuthUser(authUser, profileRes.data, privateRes.data);
      setUser(merged);
      return merged;
    } catch {
      if (seq !== hydrateSeqRef.current) return null;
      hydratedUserIdRef.current = authUser.id;
      inFlightUserIdRef.current = null;
      const fallback = mergeAuthUser(authUser, null, null);
      setUser(fallback);
      return fallback;
    }
  }, []);

  useEffect(() => {
    let active = true;

    // Clean up legacy localStorage keys left over from pre-SDK v1
    try {
      localStorage.removeItem('eq_token');
      localStorage.removeItem('eq_refresh_token');
      localStorage.removeItem('eq_user');
    } catch {
      // Ignore storage access restrictions
    }

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      if (data?.session?.user) {
        await hydrateUser(data.session.user);
      }
      if (active) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      if (event === 'SIGNED_OUT') {
        hydrateSeqRef.current += 1;
        hydratedUserIdRef.current = null;
        inFlightUserIdRef.current = null;
        setUser(null);
        setIsPasswordRecovery(false);
        setLoading(false);
        return;
      }
      // Token refresh keeps the exact same user profile — never re-fetch or churn user references
      if (event === 'TOKEN_REFRESHED') {
        return;
      }
      if (session?.user) {
        const shouldForce = event === 'USER_UPDATED';
        if (!shouldForce && (hydratedUserIdRef.current === session.user.id || inFlightUserIdRef.current === session.user.id)) {
          return;
        }
        // Defer profile query outside auth callback to avoid lock contention
        setTimeout(() => {
          if (active) {
            hydrateUser(session.user, { force: shouldForce }).finally(() => {
              if (active) setLoading(false);
            });
          }
        }, 0);
      } else if (event === 'INITIAL_SESSION') {
        setLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [hydrateUser]);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    if (data?.user) {
      return hydrateUser(data.user, { force: true });
    }
    return null;
  }, [hydrateUser]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    try {
      sessionStorage.clear();
    } catch {
      // Ignore
    }
    hydratedUserIdRef.current = null;
    inFlightUserIdRef.current = null;
    setUser(null);
    showToast('Signed out cleanly.', 'info');
  }, [showToast]);

  const value = useMemo(() => {
    const isAdmin = user?.role === 'admin';
    const isDonor = Boolean(user && DONOR_ACCOUNT_TYPES.includes(user.account_type));
    const isRecipient = Boolean(user && RECIPIENT_ACCOUNT_TYPES.includes(user.account_type));
    return {
      user,
      loading,
      isAdmin,
      isDonor,
      isRecipient,
      isPasswordRecovery,
      clearPasswordRecovery: () => setIsPasswordRecovery(false),
      refreshProfile,
      updateLocalUser: (patch) => setUser((prev) => (prev ? { ...prev, ...patch } : prev)),
      signOut,
    };
  }, [user, loading, isPasswordRecovery, refreshProfile, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
