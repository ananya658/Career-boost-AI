import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import supabase, { isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Loader2, AlertCircle } from 'lucide-react';

export default function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const urlParams = new URLSearchParams(window.location.search);
    const errorParam = urlParams.get('error_description') || urlParams.get('error');
    if (errorParam) return decodeURIComponent(errorParam.replace(/\+/g, ' '));
    if (window.location.hash.includes('error=')) {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const hashError = hashParams.get('error_description') || hashParams.get('error');
      if (hashError) return decodeURIComponent(hashError.replace(/\+/g, ' '));
    }
    return null;
  });

  useEffect(() => {
    if (errorMessage) {
      const timer = setTimeout(() => {
        navigate(`/auth?error=${encodeURIComponent(errorMessage)}`, { replace: true });
      }, 2000);
      return () => clearTimeout(timer);
    }

    const rawNext = searchParams.get('next') || '/dashboard';
    const nextDestination = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard';

    if (user) {
      navigate(nextDestination, { replace: true });
      return;
    }

    if (!isSupabaseConfigured) {
      navigate('/dashboard', { replace: true });
      return;
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        navigate(nextDestination, { replace: true });
      }
    });

    void supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        setErrorMessage(error.message);
        setTimeout(() => {
          navigate(`/auth?error=${encodeURIComponent(error.message)}`, { replace: true });
        }, 2000);
      } else if (session) {
        navigate(nextDestination, { replace: true });
      }
    });

    const fallbackTimer = setTimeout(() => {
      void supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          navigate(nextDestination, { replace: true });
        } else {
          setErrorMessage('Authentication timed out. Redirecting to sign in...');
          setTimeout(() => {
            navigate('/auth?error=Authentication%20timed%20out.%20Please%20try%20signing%20in%20again.', {
              replace: true,
            });
          }, 1500);
        }
      });
    }, 6000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(fallbackTimer);
    };
  }, [navigate, searchParams, user, errorMessage]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface text-on-surface p-4 selection:bg-secondary-container selection:text-primary font-body-md">
      <div className="w-full max-w-sm p-8 rounded-xl border border-outline-variant/30 bg-surface-container-lowest shadow-sm flex flex-col items-center text-center gap-4">
        {errorMessage ? (
          <>
            <div className="w-10 h-10 rounded-xl bg-error-container/40 border border-error-container flex items-center justify-center text-error mb-1">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h2 className="font-headline-sm text-base font-serif text-primary">Sign-In Verification Failed</h2>
            <p className="font-body-sm text-xs text-on-surface-variant leading-relaxed">{errorMessage}</p>
            <p className="text-[11px] text-on-surface-variant font-mono animate-pulse">Redirecting back to login...</p>
          </>
        ) : (
          <>
            <div className="w-10 h-10 rounded-xl bg-primary-container flex items-center justify-center text-on-primary mb-1 shadow-xs">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
            <h2 className="font-headline-sm text-base font-serif text-primary">Completing Sign-In</h2>
            <p className="font-body-sm text-xs text-on-surface-variant leading-relaxed">
              Verifying your Google sign-in and opening your CareerBoost AI account...
            </p>
          </>
        )}
      </div>
    </div>
  );
}
