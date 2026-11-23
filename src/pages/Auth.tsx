import { useState, useEffect } from 'react';
import { Navigate, useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  Loader2,
  Lock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Play
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import supabase, { isSupabaseConfigured } from '../lib/supabase';

type AuthMode = 'signin' | 'signup' | 'forgot' | 'verify';

export default function Auth() {
  const { user, signInWithDemo, signInWithGoogle } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const redirectUrl = searchParams.get('redirect') || '/dashboard';

  const [mode, setMode] = useState<AuthMode>(() => {
    const urlMode = searchParams.get('mode');
    if (urlMode === 'signup') return 'signup';
    if (urlMode === 'forgot') return 'forgot';
    if (urlMode === 'verify' || (typeof window !== 'undefined' && sessionStorage.getItem('careerboost-signup-token'))) {
      return 'verify';
    }
    return 'signin';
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

  // Sync mode changes with URL search params cleanly
  const switchMode = (newMode: AuthMode) => {
    setMode(newMode);
    setMessage('');
    const newParams = new URLSearchParams(searchParams);
    if (newMode === 'signin') {
      newParams.delete('mode');
    } else {
      newParams.set('mode', newMode);
    }
    setSearchParams(newParams, { replace: true });
  };

  if (user) {
    return <Navigate to={redirectUrl} replace />;
  }

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setMessage('');
    try {
      await signInWithGoogle(redirectUrl);
    } catch (err: unknown) {
      setMessageType('error');
      setMessage(err instanceof Error ? err.message : 'Google authentication failed');
      setGoogleLoading(false);
    }
  };

  const handleDemoSignIn = () => {
    signInWithDemo('alex.developer@careerboost.ai', 'Alex Developer');
    navigate(redirectUrl);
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
            },
          });

          if (error) throw error;

          if (data.session) {
            navigate(redirectUrl);
            return;
          }

          setMessageType('success');
          setMessage('Account created! Please check your inbox for a confirmation email, or sign in.');
          setMode('signin');
        } else {
          // Fallback if Supabase not configured in development
          signInWithDemo(cleanEmail, fullName.trim() || 'Software Engineer');
          navigate(redirectUrl);
        }
      } else if (mode === 'signin') {
        const cleanEmail = email.trim().toLowerCase();
        if (!cleanEmail || !cleanEmail.includes('@')) {
          throw new Error('Please enter a valid email address.');
        }

        if (isSupabaseConfigured) {
          const { error } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });

          if (error) throw error;
          navigate(redirectUrl);
        } else {
          signInWithDemo(cleanEmail, 'Software Engineer');
          navigate(redirectUrl);
        }
      } else if (mode === 'forgot') {
        const cleanEmail = email.trim().toLowerCase();
        if (!cleanEmail || !cleanEmail.includes('@')) {
          throw new Error('Please enter your account email.');
        }

        if (isSupabaseConfigured) {
          const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
            redirectTo: `${window.location.origin}/reset-password`,
          });
          if (error) throw error;
        }

        setMessageType('success');
        setMessage('Password reset instructions have been sent to your email.');
      } else if (mode === 'verify') {
        if (!verificationCode || verificationCode.length < 6) {
          throw new Error('Please enter the 6-digit verification code.');
        }
        if (isSupabaseConfigured) {
          const { error } = await supabase.auth.verifyOtp({
            email: email.trim().toLowerCase(),
            token: verificationCode.trim(),
            type: 'signup',
          });
          if (error) throw error;
          navigate(redirectUrl);
        }
      }
    } catch (err: unknown) {
      setMessageType('error');
      setMessage(err instanceof Error ? err.message : 'An unexpected authentication error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-surface font-body-md text-on-surface min-h-screen flex flex-col selection:bg-secondary-container selection:text-primary">
      {/* 1. Header (Stitch Specification) */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-surface/90 backdrop-blur-md border-b border-outline-variant/30">
        <div className="h-16 max-w-7xl mx-auto px-margin-mobile lg:px-margin flex items-center justify-between">
          <Link to="/" className="flex items-center gap-1.5 focus:outline-none">
            <span className="font-headline-sm text-headline-sm text-primary tracking-tight font-serif">
              CareerBoost AI
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-primary-container mt-1.5" />
          </Link>
          <div className="flex items-center gap-space-lg">
            <nav className="flex items-center gap-space-md">
              <Link
                to="/#features-index"
                className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors"
              >
                Features
              </Link>
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className={`font-label-md text-label-md transition-colors cursor-pointer ${
                  mode === 'signin' ? 'text-primary font-semibold' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Sign in
              </button>
            </nav>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className="bg-primary-container text-on-primary font-label-md text-label-md px-space-md py-space-sm rounded-lg hover:bg-primary transition-colors cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="w-full pt-16 bg-surface flex-1">
        <div className="flex flex-col w-full items-center justify-center min-h-[calc(100vh-4rem)] py-16 px-4">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-xl p-8 lg:p-10 border border-outline-variant/30 shadow-sm relative overflow-hidden">
            {/* Decorative subtle gradient backdrop */}
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary/5 rounded-full blur-2xl pointer-events-none" />

            {/* Mode Toggle Header */}
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-[#E5E3DC]/70 dark:border-[#2D3934]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#002720] dark:bg-[#77CBB5]" />
                <span className="text-[11px] font-bold text-[#616B66] dark:text-[#9BAAA3] uppercase tracking-wider">
                  {mode === 'signup'
                    ? 'Create Account'
                    : mode === 'forgot'
                    ? 'Password Reset'
                    : mode === 'verify'
                    ? 'Code Verification'
                    : 'Sign In'}
                </span>
              </div>

              {(mode === 'signin' || mode === 'signup') && (
                <div className="flex bg-[#F7F6F2] dark:bg-[#202925] p-1 rounded-xl border border-[#E5E3DC] dark:border-[#2D3934]">
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className={`px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                      mode === 'signin'
                        ? 'bg-white dark:bg-[#1A221F] text-[#002720] dark:text-white shadow-xs font-semibold'
                        : 'text-[#616B66] hover:text-[#002720]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className={`px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                      mode === 'signup'
                        ? 'bg-white dark:bg-[#1A221F] text-[#002720] dark:text-white shadow-xs font-semibold'
                        : 'text-[#616B66] hover:text-[#002720]'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>
              )}
            </div>

            {/* Heading & Subtext */}
            <div className="mb-8">
              <h1 className="font-serif text-2xl font-bold text-[#002720] dark:text-white mb-2">
                {mode === 'signup'
                  ? 'Create your free account'
                  : mode === 'forgot'
                  ? 'Reset your password'
                  : mode === 'verify'
                  ? 'Verify your email code'
                  : 'Welcome back to CareerBoost AI'}
              </h1>
              <p className="text-xs text-[#48534E] dark:text-[#9BAAA3] leading-relaxed">
                {mode === 'signup'
                  ? 'Get started with all 5 career tools in one place. No credit card required.'
                  : mode === 'forgot'
                  ? 'Enter your registered email and we will send you a password reset link.'
                  : mode === 'verify'
                  ? 'Enter the 6-digit confirmation code sent to your email.'
                  : 'Sign in to access your resumes, saved jobs, practice sessions, and roadmap.'}
              </p>
            </div>

            {/* Alert Message */}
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

            {/* Google OAuth (Shown on Sign In & Sign Up) */}
            {(mode === 'signin' || mode === 'signup') && (
              <>
                <div className="mb-6">
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={googleLoading || loading}
                    className="w-full flex items-center justify-center gap-3 bg-surface-container-lowest hover:bg-surface-container/50 text-on-surface border border-outline-variant/40 rounded-lg py-3 px-4 font-label-md text-label-md transition-all shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    {googleLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    ) : (
                      <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                        <path
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          fill="#4285F4"
                        />
                        <path
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          fill="#34A853"
                        />
                        <path
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                          fill="#FBBC05"
                        />
                        <path
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                          fill="#EA4335"
                        />
                      </svg>
                    )}
                    <span>Continue with Google</span>
                  </button>
                </div>

                {/* Divider */}
                <div className="relative flex items-center justify-center mb-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-outline-variant/30" />
                  </div>
                  <span className="relative px-3 bg-surface-container-lowest font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                    or continue with email
                  </span>
                </div>
              </>
            )}

            {/* Main Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Full Name (Sign Up only) */}
              {mode === 'signup' && (
                <div>
                  <label className="block font-label-md text-label-md text-on-surface mb-1.5" htmlFor="fullname">
                    Full Name
                  </label>
                  <input
                    id="fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Eleanor Vance"
                    className="w-full bg-surface-container-lowest border border-outline-variant/50 rounded-lg px-4 py-2.5 font-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
                  />
                </div>
              )}

              {/* Email Address */}
              {mode !== 'verify' && (
                <div>
                  <label className="block font-label-md text-label-md text-on-surface mb-1.5" htmlFor="email">
                    Work Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full bg-surface-container-lowest border border-outline-variant/50 rounded-lg px-4 py-2.5 font-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
                  />
                </div>
              )}

              {/* Password (Sign In & Sign Up only) */}
              {(mode === 'signin' || mode === 'signup') && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block font-label-md text-label-md text-on-surface" htmlFor="password">
                      Password
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="font-label-md text-label-md text-primary hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-surface-container-lowest border border-outline-variant/50 rounded-lg px-4 py-2.5 font-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
                  />
                </div>
              )}

              {/* Verification Code (Verify mode only) */}
              {mode === 'verify' && (
                <div>
                  <label className="block font-label-md text-label-md text-on-surface mb-1.5" htmlFor="verifyCode">
                    6-Digit Verification Code
                  </label>
                  <input
                    id="verifyCode"
                    type="text"
                    required
                    maxLength={6}
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    placeholder="123456"
                    className="w-full bg-surface-container-lowest border border-outline-variant/50 rounded-lg px-4 py-2.5 font-mono text-center tracking-widest text-lg text-on-surface focus:outline-none focus:border-primary transition-colors"
                  />
                </div>
              )}

              {/* Submit Button */}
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
                      <span>
                        {mode === 'signup'
                          ? 'Create Account'
                          : mode === 'forgot'
                          ? 'Send Password Reset Link'
                          : mode === 'verify'
                          ? 'Confirm & Continue'
                          : 'Sign In'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              {/* Alternative Actions for Forgot / Verify Modes */}
              {(mode === 'forgot' || mode === 'verify') && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="text-xs text-primary font-medium hover:underline cursor-pointer"
                  >
                    ← Return to Sign In
                  </button>
                </div>
              )}
            </form>

            {/* Quick Demo Shortcut */}
            <div className="mt-6 pt-4 border-t border-outline-variant/20 flex items-center justify-between">
              <span className="text-xs text-on-surface-variant font-body-sm">
                Want to test without signing up?
              </span>
              <button
                type="button"
                onClick={handleDemoSignIn}
                className="text-xs text-primary font-semibold hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Play className="w-3 h-3 text-tertiary-container fill-tertiary-container" />
                Try Instant Demo
              </button>
            </div>

            {/* Footer Security Notice */}
            <div className="mt-6 pt-4 border-t border-outline-variant/20 text-center">
              <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center justify-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-primary" />
                Your data is secure and private
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer (Stitch Specification) */}
      <footer className="w-full bg-surface-container-low border-t border-outline-variant/30 py-space-xl">
        <div className="max-w-7xl mx-auto px-margin-mobile lg:px-margin flex flex-col md:flex-row items-center justify-between gap-space-lg">
          <div className="flex items-center gap-1.5">
            <span className="font-headline-sm text-headline-sm text-primary tracking-tight font-serif">
              CareerBoost AI
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-primary-container mt-1.5" />
          </div>
          <nav className="flex flex-wrap items-center justify-center gap-space-lg">
            <Link to="/#features-index" className="font-label-md transition-colors text-on-surface-variant hover:text-on-surface">
              Features
            </Link>
            <Link to="/#methodology" className="font-label-md transition-colors text-on-surface-variant hover:text-on-surface">
              Methodology
            </Link>
            <Link to="/settings" className="font-label-md transition-colors text-on-surface-variant hover:text-on-surface">
              Privacy &amp; Security
            </Link>
            <a href="mailto:contact@careerboost.ai" className="font-label-md transition-colors text-on-surface-variant hover:text-on-surface">
              Contact
            </a>
          </nav>
          <div className="font-body-sm text-body-sm text-on-surface-variant">
            © 2026 CareerBoost AI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
