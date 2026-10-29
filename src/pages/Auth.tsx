import { useState } from 'react';
import { Navigate, useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Mail,
  Lock,
  User,
  Loader2,
  ArrowRight,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Play
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import supabase, { isSupabaseConfigured } from '../lib/supabase';

type AuthMode = 'login' | 'signup' | 'verify' | 'forgot';

export default function Auth() {
  const { user, signInWithDemo, signInWithGoogle } = useAuth();
  const [searchParams] = useSearchParams();

  const redirectUrl = searchParams.get('redirect') || '/dashboard';

  const [mode, setMode] = useState<AuthMode>(() => {
    const urlMode = searchParams.get('mode');
    if (urlMode === 'verify' || (typeof window !== 'undefined' && sessionStorage.getItem('careerboost-signup-token'))) {
      return 'verify';
    }
    if (urlMode === 'signup') return 'signup';
    if (urlMode === 'forgot') return 'forgot';
    return 'login';
  });

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(() => {
    return (typeof window !== 'undefined' && sessionStorage.getItem('careerboost-signup-email')) || '';
  });
  const [password, setPassword] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationToken, setVerificationToken] = useState(() => {
    return (typeof window !== 'undefined' && sessionStorage.getItem('careerboost-signup-token')) || '';
  });
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [message, setMessage] = useState(() => {
    const errorParam = searchParams.get('error_description') || searchParams.get('error');
    return errorParam ? decodeURIComponent(errorParam.replace(/\+/g, ' ')) : '';
  });
  const [messageType, setMessageType] = useState<'error' | 'success'>('error');

  if (user) {
    return <Navigate to={redirectUrl} replace />;
  }

  const apiRequest = async <T,>(url: string, payload: Record<string, unknown>) => {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = (await response.json().catch(() => ({}))) as T & {
      error?: string;
      message?: string;
    };

    if (!response.ok) {
      throw new Error(data.error || data.message || 'Authentication request failed');
    }

    return data;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setMessageType('error');

    try {
      if (mode === 'signup') {
        const cleanEmail = email.trim().toLowerCase();
        if (!cleanEmail || !cleanEmail.includes('@')) {
          throw new Error('Please enter a valid email address.');
        }
        if (!password || password.length < 6) {
          throw new Error('Password must be at least 6 characters long.');
        }

        if (isSupabaseConfigured) {
          const { data, error } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              data: {
                full_name: fullName.trim() || cleanEmail.split('@')[0],
              },
              emailRedirectTo: `${window.location.origin}/dashboard`,
            },
          });

          if (error) {
            throw error;
          }

          if (data.session) {
            setMessageType('success');
            setMessage('Account created successfully! Redirecting...');
            return;
          }

          setMessageType('success');
          setMessage(
            'Account registration submitted! A confirmation link has been sent to your email. Please click it to verify your account.'
          );
          return;
        } else {
          signInWithDemo(cleanEmail, fullName.trim() || cleanEmail.split('@')[0]);
          return;
        }
      }

      if (mode === 'login') {
        const cleanEmail = email.trim().toLowerCase();
        if (!cleanEmail) throw new Error('Please enter your email address.');
        if (!password) throw new Error('Please enter your password.');

        if (!isSupabaseConfigured) {
          signInWithDemo(cleanEmail, cleanEmail.split('@')[0]);
          return;
        }

        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) {
          throw error;
        }
        return;
      }

      if (mode === 'verify') {
        const cleanEmail = email.trim().toLowerCase();
        const cleanCode = verificationCode.trim();

        if (!cleanCode || cleanCode.length < 6) {
          throw new Error('Please enter the 6-digit verification code.');
        }

        const data = await apiRequest<{ token?: string; user?: unknown }>('/api/signup-verify', {
          token: verificationToken,
          code: cleanCode,
          email: cleanEmail,
        });

        if (data.token) {
          localStorage.setItem('careerboost-auth-token', data.token);
        }

        sessionStorage.removeItem('careerboost-signup-token');
        sessionStorage.removeItem('careerboost-signup-email');

        signInWithDemo(cleanEmail, cleanEmail.split('@')[0]);
        return;
      }

      if (mode === 'forgot') {
        const cleanEmail = email.trim().toLowerCase();
        if (!cleanEmail) throw new Error('Please enter your email address.');

        if (isSupabaseConfigured) {
          const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
            redirectTo: `${window.location.origin}/reset-password`,
          });
          if (error) throw error;
        } else {
          await apiRequest('/api/password-reset-request', { email: cleanEmail });
        }

        setMessageType('success');
        setMessage('Password reset instructions sent. Please check your inbox.');
      }
    } catch (err: unknown) {
      setMessageType('error');
      setMessage(err instanceof Error ? err.message : 'An authentication error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setLoading(true);
    setMessage('');
    setMessageType('error');

    try {
      const data = await apiRequest<{ verificationToken: string; devCode?: string }>('/api/signup-request', {
        email: email.trim(),
      });
      setVerificationToken(data.verificationToken);
      sessionStorage.setItem('careerboost-signup-token', data.verificationToken);
      sessionStorage.setItem('careerboost-signup-email', email.trim());
      setVerificationCode(data.devCode || '');
      setMessageType('success');
      setMessage(data.devCode ? `Dev Mode Code: ${data.devCode}` : 'A fresh verification code was sent.');
    } catch (err: unknown) {
      setMessageType('error');
      setMessage(err instanceof Error ? err.message : 'Failed to resend code');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setGoogleLoading(true);
    setMessage('');
    setMessageType('error');

    const callbackTarget = redirectUrl && redirectUrl !== '/dashboard'
      ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(redirectUrl)}`
      : `${window.location.origin}/auth/callback`;

    const { error } = await signInWithGoogle(callbackTarget);
    if (error) {
      setMessageType('error');
      setMessage(error.message);
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F5F0] text-[#20231F] p-4 relative selection:bg-[#DCE7D9] selection:text-[#173D35]">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md p-8 sm:p-10 rounded-md border border-[#E5E3DC] bg-white shadow-xs relative z-10"
      >
        {/* Brand header */}
        <div className="flex flex-col items-center text-center mb-8">
          <Link
            to="/"
            className="w-10 h-10 rounded-sm bg-[#173D35] flex items-center justify-center text-white mb-3"
          >
            <span className="font-serif font-bold text-base tracking-tighter">CB</span>
          </Link>
          <h1 className="text-2xl font-serif text-[#20231F]">
            CareerBoost AI
          </h1>
          <p className="text-xs text-[#6B726C] mt-1 max-w-xs leading-relaxed">
            {mode === 'login' && 'Sign in to access your saved roadmaps, ATS reports, and interview history.'}
            {mode === 'signup' && 'Create your persistent engineering career account.'}
            {mode === 'verify' && 'Verify your email address with the 6-digit security code.'}
            {mode === 'forgot' && 'Request a secure password reset link.'}
          </p>
        </div>

        {/* Tab switchers for Login vs Signup */}
        {(mode === 'login' || mode === 'signup') && (
          <div className="flex rounded-sm bg-[#F7F5F0] p-1 mb-6 border border-[#E5E3DC] text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setMessage('');
              }}
              className={`flex-1 py-2 rounded-sm transition-all ${
                mode === 'login'
                  ? 'bg-white text-[#173D35] font-semibold border border-[#E5E3DC] shadow-xs'
                  : 'text-[#6B726C] hover:text-[#20231F]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setMessage('');
              }}
              className={`flex-1 py-2 rounded-sm transition-all ${
                mode === 'signup'
                  ? 'bg-white text-[#173D35] font-semibold border border-[#E5E3DC] shadow-xs'
                  : 'text-[#6B726C] hover:text-[#20231F]'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {/* Feedback message */}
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

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-mono font-medium text-[#6B726C] uppercase tracking-wider mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] px-3.5 py-2 text-sm pl-10 outline-none text-[#20231F] focus:border-[#173D35] focus:bg-white transition-colors"
                />
                <User className="w-4 h-4 text-[#6B726C] absolute left-3.5 top-2.5" />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-mono font-medium text-[#6B726C] uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={mode === 'verify'}
                placeholder="alex.developer@company.com"
                className="w-full rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] px-3.5 py-2 text-sm pl-10 outline-none text-[#20231F] focus:border-[#173D35] focus:bg-white transition-colors disabled:opacity-60"
              />
              <Mail className="w-4 h-4 text-[#6B726C] absolute left-3.5 top-2.5" />
            </div>
          </div>

          {mode === 'verify' && (
            <div>
              <label className="block text-xs font-mono font-medium text-[#6B726C] uppercase tracking-wider mb-1.5">
                6-Digit Security Code
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] px-3.5 py-2 text-sm pl-10 outline-none text-[#20231F] font-mono tracking-widest focus:border-[#173D35] focus:bg-white transition-colors"
                />
                <KeyRound className="w-4 h-4 text-[#6B726C] absolute left-3.5 top-2.5" />
              </div>
              <div className="flex justify-end mt-1.5">
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={loading}
                  className="text-[11px] font-mono text-[#173D35] hover:underline"
                >
                  Resend verification code
                </button>
              </div>
            </div>
          )}

          {(mode === 'login' || mode === 'signup') && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-mono font-medium text-[#6B726C] uppercase tracking-wider">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setMessage('');
                    }}
                    className="text-[11px] font-mono text-[#173D35] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-sm border border-[#E5E3DC] bg-[#F7F5F0] px-3.5 py-2 text-sm pl-10 outline-none text-[#20231F] focus:border-[#173D35] focus:bg-white transition-colors"
                />
                <Lock className="w-4 h-4 text-[#6B726C] absolute left-3.5 top-2.5" />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-sm bg-[#173D35] text-white font-medium text-xs hover:bg-[#0F2923] transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                {mode === 'login' && 'Sign In to Workspace'}
                {mode === 'signup' && 'Create Account'}
                {mode === 'verify' && 'Verify & Enter'}
                {mode === 'forgot' && 'Send Reset Instructions'}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Alternative Auth Provider Divider */}
        {(mode === 'login' || mode === 'signup') && (
          <div className="mt-6 space-y-4">
            <div className="relative flex items-center justify-center">
              <div className="border-t border-[#E5E3DC] w-full" />
              <span className="bg-white px-3 text-[11px] font-mono text-[#6B726C] uppercase tracking-wider relative">
                Or Continue With
              </span>
            </div>

            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={googleLoading || loading}
              className="w-full py-2.5 rounded-sm border border-[#E5E3DC] bg-white text-xs font-medium text-[#20231F] hover:bg-[#F7F5F0] transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-60"
            >
              {googleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#173D35]" />
              ) : (
                <>
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Demo Fast Access Sandbox */}
        <div className="mt-6 pt-5 border-t border-[#E5E3DC] flex flex-col items-center">
          <button
            type="button"
            onClick={() => {
              signInWithDemo('alex.developer@careerboost.ai', 'Alex Developer');
            }}
            className="text-xs font-mono text-[#6B726C] hover:text-[#173D35] flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Play className="w-3 h-3 text-[#173D35] fill-[#173D35]" />
            Launch Instant Demo Sandbox (Bypass Login)
          </button>
        </div>

        {/* Return to Home / Reset Switchers */}
        <div className="mt-4 text-center">
          {mode === 'forgot' ? (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setMessage('');
              }}
              className="text-xs font-mono text-[#173D35] hover:underline"
            >
              ← Back to Sign In
            </button>
          ) : (
            <Link to="/" className="text-xs font-mono text-[#6B726C] hover:text-[#20231F] transition-colors">
              ← Return to Homepage
            </Link>
          )}
        </div>
      </motion.div>
    </div>
  );
}
