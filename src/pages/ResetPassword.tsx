import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loader2, Lock, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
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
      setMessage('Password successfully updated! You can now sign in with your new credentials.');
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
    <div className="min-h-screen flex items-center justify-center bg-[#F7F5F0] text-[#20231F] p-4 relative selection:bg-[#DCE7D9] selection:text-[#173D35]">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md p-8 sm:p-10 rounded-md border border-[#E5E3DC] bg-white shadow-xs relative z-10"
      >
        <div className="flex flex-col items-center text-center mb-8">
          <Link
            to="/"
            className="w-10 h-10 rounded-sm bg-[#173D35] flex items-center justify-center text-white mb-3"
          >
            <span className="font-serif font-bold text-base tracking-tighter">CB</span>
          </Link>
          <h1 className="text-2xl font-serif text-[#20231F]">
            Set New Password
          </h1>
          <p className="text-xs text-[#6B726C] mt-1 max-w-xs leading-relaxed">
            Choose a secure password of at least 8 characters for your CareerBoost account.
          </p>
        </div>

        {message && (
          <div
            className={`p-3.5 rounded-sm mb-5 flex items-start gap-2.5 text-xs font-medium border ${
              messageType === 'success'
                ? 'bg-[#DCE7D9]/40 text-[#173D35] border-[#DCE7D9]'
                : 'bg-[#C96F50]/10 text-[#C96F50] border-[#C96F50]/20'
            }`}
          >
            {messageType === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#173D35] shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-[#C96F50] shrink-0 mt-0.5" />
            )}
            <span>{message}</span>
          </div>
        )}

        {!completed ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-mono font-medium text-[#6B726C] uppercase tracking-wider mb-1.5">
                New Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] px-3.5 py-2 text-sm pl-10 outline-none text-[#20231F] focus:border-[#173D35] focus:bg-white transition-colors"
                />
                <Lock className="w-4 h-4 text-[#6B726C] absolute left-3.5 top-2.5" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-[#6B726C] uppercase tracking-wider mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] px-3.5 py-2 text-sm pl-10 outline-none text-[#20231F] focus:border-[#173D35] focus:bg-white transition-colors"
                />
                <Lock className="w-4 h-4 text-[#6B726C] absolute left-3.5 top-2.5" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-sm bg-[#173D35] text-white font-medium text-xs hover:bg-[#0F2923] transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  Update Password
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <Link
              to="/auth"
              className="w-full py-2.5 rounded-sm bg-[#173D35] text-white font-medium text-xs hover:bg-[#0F2923] transition-all flex items-center justify-center gap-2 shadow-xs"
            >
              Sign In to Your Account
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        <div className="mt-6 text-center">
          <Link to="/auth" className="text-xs font-mono text-[#6B726C] hover:text-[#173D35] transition-colors">
            ← Return to Sign In
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
