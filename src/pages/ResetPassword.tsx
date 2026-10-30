import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loader2, Lock, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import supabase, { isSupabaseConfigured } from '../lib/supabase';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'error' | 'success'>('error');
  const [completed, setCompleted] = useState(false);
  const [isSupabaseRecovery, setIsSupabaseRecovery] = useState(false);

  useEffect(() => {
    if (isSupabaseConfigured) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          setIsSupabaseRecovery(true);
        }
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY' || Boolean(session)) {
          setIsSupabaseRecovery(true);
        }
      });

      return () => {
        subscription.unsubscribe();
      };
    }
  }, []);

  const tokenPresent = useMemo(() => Boolean(token) || isSupabaseRecovery, [token, isSupabaseRecovery]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setMessageType('error');

    try {
      if (!tokenPresent) {
        throw new Error('This password reset link is invalid, expired, or missing authentication tokens.');
      }

      if (password.length < 8) {
        throw new Error('Password must be at least 8 characters long.');
      }

      if (password !== confirmPassword) {
        throw new Error('Passwords do not match.');
      }

      if (isSupabaseRecovery && isSupabaseConfigured) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
      } else if (token) {
        const response = await fetch('/api/password-reset-complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, password }),
        });

        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
          message?: string;
        };

        if (!response.ok) {
          throw new Error(data.error || data.message || 'Unable to update password.');
        }
      }

      setCompleted(true);
      setMessageType('success');
      setMessage('Password successfully updated. You can now sign in with your new credentials.');
      setPassword('');
      setConfirmPassword('');
    } catch (err: unknown) {
      setMessageType('error');
      setMessage(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col justify-between selection:bg-secondary-container selection:text-primary">
      {/* Header */}
      <header className="w-full bg-surface/90 backdrop-blur-md border-b border-outline-variant/30">
        <div className="h-16 max-w-7xl mx-auto px-margin-mobile lg:px-margin flex items-center justify-between">
          <Link to="/" className="flex items-center gap-1.5 focus:outline-none">
            <span className="font-headline-sm text-headline-sm text-primary tracking-tight font-serif">
              CareerBoost AI
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-primary-container mt-1.5" />
          </Link>
          <Link
            to="/auth"
            className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Sign in
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center p-4 py-16">
        <div className="w-full max-w-md bg-surface-container-lowest rounded-xl p-8 lg:p-10 border border-outline-variant/30 shadow-sm relative overflow-hidden">
          {/* Subtle decorative glow */}
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary/5 rounded-full blur-2xl pointer-events-none" />

          {/* Subtitle */}
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-outline-variant/20">
            <span className="w-2 h-2 rounded-full bg-tertiary-container" />
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary font-semibold">
              Security Protocol
            </span>
          </div>

          <div className="mb-8">
            <h1 className="font-headline-lg text-headline-lg text-on-surface mb-2 font-serif">
              Restore secure access
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Set a strong, verified password to protect your career intelligence data.
            </p>
          </div>

          {message && (
            <div
              className={`mb-6 p-3.5 rounded-lg border text-xs flex items-start gap-2.5 ${
                messageType === 'success'
                  ? 'bg-secondary-container/50 border-secondary-container text-primary'
                  : 'bg-error-container/50 border-error-container text-on-error-container'
              }`}
            >
              {messageType === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-primary" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-error" />
              )}
              <div className="leading-relaxed flex-1">{message}</div>
            </div>
          )}

          {completed ? (
            <div className="space-y-4">
              <Link
                to="/auth"
                className="w-full bg-primary hover:bg-primary/90 text-on-primary font-label-md text-label-md py-3 px-4 rounded-lg transition-all shadow-xs flex items-center justify-center gap-2"
              >
                <span>Continue to Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block font-label-md text-label-md text-on-surface mb-1.5" htmlFor="new-password">
                  New Password
                </label>
                <input
                  id="new-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-surface-container-lowest border border-outline-variant/50 rounded-lg px-4 py-2.5 font-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
                />
              </div>

              <div>
                <label className="block font-label-md text-label-md text-on-surface mb-1.5" htmlFor="confirm-password">
                  Confirm Password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-surface-container-lowest border border-outline-variant/50 rounded-lg px-4 py-2.5 font-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary hover:bg-primary/90 text-on-primary font-label-md text-label-md py-3 px-4 rounded-lg transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <span>Update Password</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              <div className="pt-2 text-center">
                <Link
                  to="/auth"
                  className="text-xs text-primary font-medium hover:underline inline-flex items-center gap-1"
                >
                  ← Return to Sign In
                </Link>
              </div>
            </form>
          )}

          <div className="mt-8 pt-6 border-t border-outline-variant/20 text-center">
            <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-primary" />
              End-to-end encrypted enterprise authentication
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full bg-surface-container-low border-t border-outline-variant/30 py-4 text-center">
        <div className="font-body-sm text-body-sm text-on-surface-variant">
          © 2026 CareerBoost AI. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
