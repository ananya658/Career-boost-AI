import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  FileText,
  Mic,
  Crosshair,
  Globe,
  LogOut,
  Menu,
  X,
  Compass,
  Settings,
  ExternalLink,
  Sun,
  Moon
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { getUserStats } from '../lib/database';

export default function Layout({ children }: { children: React.ReactNode }) {
  const { signOut, user } = useAuth();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });
  const [level, setLevel] = useState(1);
  const [xp, setXp] = useState(0);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  useEffect(() => {
    if (user?.id) {
      void getUserStats(user.id).then((stats) => {
        if (stats) {
          setLevel(stats.level || 1);
          setXp(stats.xp || 0);
        }
      });
    }
  }, [user?.id, location.pathname]);

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Job Matcher', path: '/jobs', icon: Crosshair },
    { name: 'Interview Simulator', path: '/interview', icon: Mic },
    { name: 'Resume Analyzer', path: '/resume', icon: FileText },
    { name: 'Portfolio Builder', path: '/portfolio', icon: Globe },
    { name: 'Career Roadmap', path: '/roadmap', icon: Compass },
    { name: 'Profile & Settings', path: '/settings', icon: Settings },
  ];

  const displayName =
    (user?.user_metadata?.full_name as string) ||
    (user?.user_metadata?.name as string) ||
    (user?.email ? user.email.split('@')[0] : 'Engineer');
  const avatarUrl =
    (user?.user_metadata?.avatar_url as string) ||
    (user?.user_metadata?.picture as string) ||
    null;
  const userInitials = displayName.slice(0, 2).toUpperCase();

  return (
    <div className="flex h-screen bg-surface text-on-surface overflow-hidden selection:bg-secondary-container selection:text-primary font-body-md">
      {/* Desktop Sidebar (Stitch Studio Workspace Specification) */}
      <aside className="hidden md:flex flex-col w-64 border-r border-outline-variant/30 bg-surface-container-lowest z-20 shrink-0">
        {/* Brand */}
        <div className="p-5 pb-4 border-b border-outline-variant/20">
          <Link to="/dashboard" className="flex items-center gap-1.5 focus:outline-none">
            <span className="font-headline-sm text-headline-sm text-primary tracking-tight font-serif">
              CareerBoost AI
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-primary-container mt-1.5" />
          </Link>
          <div className="mt-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            <span className="font-label-sm text-[10px] uppercase tracking-wider text-secondary font-semibold">
              Studio Workspace
            </span>
          </div>
        </div>

        {/* Level & Progression Pill */}
        <div className="px-4 py-3 border-b border-outline-variant/20">
          <div className="p-2.5 rounded-lg bg-surface-container-low border border-outline-variant/20 space-y-1.5">
            <div className="flex justify-between items-center text-[11px] font-sans">
              <span className="font-semibold text-primary tracking-tight">Level {level} Track</span>
              <span className="text-on-surface-variant font-mono text-[10px]">{xp % 100}/100 XP</span>
            </div>
            <div className="h-1 bg-outline-variant/30 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary-container rounded-full transition-all duration-500"
                style={{ width: `${Math.min(Math.max(xp % 100, 6), 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              location.pathname === item.path ||
              (item.path === '/dashboard' && location.pathname === '/');

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-colors ${
                  isActive
                    ? 'text-primary bg-secondary-container font-semibold border border-primary/20 shadow-2xs'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low font-medium'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-primary' : 'text-on-surface-variant'}`} />
                <span className="font-sans">{item.name}</span>
                {isActive && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-none rotate-45 bg-on-tertiary-container" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Card & Controls Footer */}
        <div className="p-3 border-t border-outline-variant/20 bg-surface-container-lowest space-y-2">
          <div className="flex items-center justify-between gap-2 p-1.5 rounded-lg hover:bg-surface-container-low transition-colors">
            <Link to="/settings" className="flex items-center gap-2.5 min-w-0 flex-1">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="w-7 h-7 rounded-md object-cover border border-outline-variant/40 shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-md bg-secondary-container text-primary flex items-center justify-center font-sans font-semibold text-[11px] shrink-0 border border-outline-variant/30">
                  {userInitials}
                </div>
              )}
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold truncate text-on-surface leading-tight font-sans">
                  {displayName}
                </span>
                <span className="text-[10px] text-on-surface-variant truncate font-mono">
                  {user?.email}
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setIsDark(!isDark)}
              title="Toggle theme"
              className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-500" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="flex items-center gap-1">
            <Link
              to="/"
              className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-medium text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Public Home</span>
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-medium text-on-surface-variant hover:text-error hover:bg-error-container/30 transition-colors cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative bg-surface">
        {/* Mobile Top Header */}
        <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-outline-variant/30 bg-surface-container-lowest z-30">
          <Link to="/dashboard" className="flex items-center gap-1.5">
            <span className="font-headline-sm text-sm text-primary tracking-tight font-serif">
              CareerBoost AI
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-primary-container mt-1" />
          </Link>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsDark(!isDark)}
              className="p-1.5 rounded text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-1.5 rounded text-on-surface hover:bg-surface-container cursor-pointer"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="absolute top-[49px] left-0 right-0 bottom-0 bg-surface z-50 p-4 md:hidden overflow-y-auto flex flex-col border-b border-outline-variant/30"
            >
              <div className="mb-3 p-3 rounded-lg bg-surface-container-lowest border border-outline-variant/30 text-xs flex items-center justify-between">
                <span className="font-semibold text-primary">Level {level} Track</span>
                <span className="text-on-surface-variant font-mono">{xp} XP</span>
              </div>

              <nav className="space-y-1 flex-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    location.pathname === item.path ||
                    (item.path === '/dashboard' && location.pathname === '/');
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-secondary-container text-primary font-semibold border border-primary/20'
                          : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>

              <div className="pt-3 border-t border-outline-variant/30 mt-3 space-y-2">
                <Link
                  to="/"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 text-xs text-on-surface-variant hover:text-on-surface py-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> View Public Landing Page
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-surface-container text-on-surface-variant text-xs font-semibold hover:text-error hover:bg-error-container/30 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
