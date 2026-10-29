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

    const nextDestination = searchParams.get('next') || '/dashboard';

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
    <div className="min-h-screen flex items-center justify-center bg-[#F7F5F0] text-[#20231F] p-4 selection:bg-[#DCE7D9] selection:text-[#173D35]">
      <div className="w-full max-w-sm p-8 rounded-md border border-[#E5E3DC] bg-white shadow-xs flex flex-col items-center text-center gap-4">
        {errorMessage ? (
          <>
            <div className="w-10 h-10 rounded-sm bg-[#C96F50]/10 border border-[#C96F50]/20 flex items-center justify-center text-[#C96F50] mb-1">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h2 className="text-base font-serif text-[#20231F]">Sign-In Verification Failed</h2>
            <p className="text-xs text-[#6B726C]">{errorMessage}</p>
            <p className="text-[11px] text-[#6B726C] font-mono animate-pulse">Redirecting back to login...</p>
          </>
        ) : (
          <>
            <div className="w-10 h-10 rounded-sm bg-[#173D35] flex items-center justify-center text-white mb-1">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
            <h2 className="text-base font-serif text-[#20231F]">Completing Authentication</h2>
            <p className="text-xs text-[#6B726C]">
              Verifying Google credentials and initializing your engineering session...
            </p>
            <div className="w-full bg-[#F7F5F0] h-1.5 rounded-full overflow-hidden mt-2 border border-[#E5E3DC]">
              <div className="bg-[#173D35] h-full w-2/3 animate-pulse rounded-full" />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
