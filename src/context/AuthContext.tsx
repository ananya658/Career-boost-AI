import React, { createContext, useContext, useEffect, useState } from 'react';
import supabase, { isSupabaseConfigured } from '../lib/supabase';
import { Session, User } from '@supabase/supabase-js';

type AuthContextType = {
  session: Session | null;
  user: User | null;
  token: string | null;
  loading: boolean;
  isConfigured: boolean;
  signOut: () => Promise<void>;
  signInWithDemo: (email?: string, name?: string) => void;
  signInWithGoogle: (redirectTo?: string) => Promise<{ error: Error | null }>;
};

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  token: null,
  loading: true,
  isConfigured: false,
  signOut: async () => {},
  signInWithDemo: () => {},
  signInWithGoogle: async () => ({ error: null }),
});

const DEMO_STORAGE_KEY = 'careerboost_active_demo_user';

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window !== 'undefined') {
      const storedDemo = localStorage.getItem(DEMO_STORAGE_KEY);
      if (storedDemo) {
        try {
          return JSON.parse(storedDemo) as User;
        } catch {
          localStorage.removeItem(DEMO_STORAGE_KEY);
        }
      }
    }
    return null;
  });
  const [loading, setLoading] = useState(() => {
    if (typeof window !== 'undefined') {
      const search = window.location.search;
      const hash = window.location.hash;
      const hasAuthParams =
        search.includes('code=') ||
        search.includes('error=') ||
        hash.includes('access_token=') ||
        hash.includes('error=');
      if (hasAuthParams) return true;
    }
    return isSupabaseConfigured;
  });

  useEffect(() => {
    if (isSupabaseConfigured) {
      let isMounted = true;
      const search = typeof window !== 'undefined' ? window.location.search : '';
      const hash = typeof window !== 'undefined' ? window.location.hash : '';
      const hasAuthParams =
        search.includes('code=') ||
        search.includes('error=') ||
        hash.includes('access_token=') ||
        hash.includes('error=');

      supabase.auth.getSession().then(({ data: { session } }) => {
        if (!isMounted) return;
        if (session) {
          setSession(session);
          setUser(session.user);
          localStorage.removeItem(DEMO_STORAGE_KEY);
          setLoading(false);
        } else if (!hasAuthParams) {
          setLoading(false);
        }
      }).catch(() => {
        if (!isMounted) return;
        if (!hasAuthParams) {
          setLoading(false);
        }
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!isMounted) return;
        if (session) {
          setSession(session);
          setUser(session.user);
          localStorage.removeItem(DEMO_STORAGE_KEY);
        } else if (!localStorage.getItem(DEMO_STORAGE_KEY)) {
          setSession(null);
          setUser(null);
        }
        setLoading(false);
      });

      let timeoutId: ReturnType<typeof setTimeout> | null = null;
      if (hasAuthParams) {
        timeoutId = setTimeout(() => {
          if (isMounted) setLoading(false);
        }, 7000);
      }

      return () => {
        isMounted = false;
        subscription.unsubscribe();
        if (timeoutId) clearTimeout(timeoutId);
      };
    }
  }, []);

  const signInWithDemo = (email = 'alex.developer@careerboost.ai', name = 'Alex Developer') => {
    const demoUser = {
      id: 'demo-user-1',
      app_metadata: { provider: 'demo' },
      user_metadata: { full_name: name, avatar_url: '' },
      aud: 'authenticated',
      confirmation_sent_at: '',
      recovery_sent_at: '',
      email_change_sent_at: '',
      new_email: '',
      invited_at: '',
      action_link: '',
      email,
      phone: '',
      created_at: new Date().toISOString(),
      confirmed_at: new Date().toISOString(),
      email_confirmed_at: new Date().toISOString(),
      phone_confirmed_at: '',
      last_sign_in_at: new Date().toISOString(),
      role: 'authenticated',
      updated_at: new Date().toISOString(),
      identities: [],
      is_anonymous: false,
    } as unknown as User;

    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
    setSession(null);
  };

  const signInWithGoogle = async (nextRoute?: string) => {
    if (!isSupabaseConfigured) {
      return {
        error: new Error(
          'Supabase is not configured. Please verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
        ),
      };
    }
    try {
      const origin = window.location.origin;
      const sanitizedNext =
        nextRoute && nextRoute.startsWith('/') && !nextRoute.startsWith('//') && nextRoute !== '/dashboard'
          ? nextRoute
          : '';
      const targetRedirect = sanitizedNext
        ? `${origin}/auth/callback?next=${encodeURIComponent(sanitizedNext)}`
        : `${origin}/auth/callback`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: targetRedirect,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });
      return { error };
    } catch (err) {
      return { error: err instanceof Error ? err : new Error('OAuth failed') };
    }
  };

  const signOut = async () => {
    localStorage.removeItem(DEMO_STORAGE_KEY);
    setUser(null);
    setSession(null);
    if (isSupabaseConfigured) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Safe fallback
      }
    }
  };

  const token = session?.access_token ?? (user ? 'demo-session-token-valid' : null);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        token,
        loading,
        isConfigured: isSupabaseConfigured,
        signOut,
        signInWithDemo,
        signInWithGoogle,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
