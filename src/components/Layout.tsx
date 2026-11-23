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
  Moon,
  Sparkles,
  ChevronRight
} from 'lucide-react';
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
    { name: 'Resume Checker', path: '/resume', icon: FileText, badge: 'Popular' },
    { name: 'Job Matcher', path: '/jobs', icon: Crosshair },
    { name: 'Interview Practice', path: '/interview', icon: Mic },
    { name: 'Career Roadmap', path: '/roadmap', icon: Compass },
    { name: 'Portfolio Builder', path: '/portfolio', icon: Globe },
    { name: 'Profile & Settings', path: '/settings', icon: Settings },
  ];

  const displayName =
    (user?.user_metadata?.full_name as string) ||
    (user?.user_metadata?.name as string) ||
    (user?.email ? user.email.split('@')[0] : 'Career Seeker');
  const avatarUrl =
    (user?.user_metadata?.avatar_url as string) ||
    (user?.user_metadata?.picture as string) ||
    null;
  const userInitials = displayName.slice(0, 2).toUpperCase();

  return (
    <div className="flex h-screen bg-[#FBFBF9] dark:bg-[#121615] text-[#191C19] dark:text-[#EDF0EC] overflow-hidden selection:bg-[#DBE6D8] selection:text-[#002720] font-sans antialiased">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-[#E5E3DC] dark:border-[#27322E] bg-white dark:bg-[#18201D] z-20 shrink-0">
        {/* Brand Header */}
        <div className="p-5 pb-4 border-b border-[#E5E3DC]/70 dark:border-[#27322E]">
          <Link to="/dashboard" className="flex items-center gap-2 focus:outline-none group">
            <div className="w-8 h-8 rounded-lg bg-[#002720] dark:bg-[#20493F] text-white flex items-center justify-center font-serif text-lg font-bold shadow-xs">
              C
            </div>
            <div>
              <span className="font-serif font-bold text-lg text-[#002720] dark:text-[#E8F0EC] tracking-tight block leading-tight">
                CareerBoost AI
              </span>
              <span className="text-[11px] text-[#616B66] dark:text-[#9BAAA3] font-medium block">
                Career Platform
              </span>
            </div>
          </Link>
        </div>

        {/* User Progress Pill */}
        <div className="px-4 py-3 border-b border-[#E5E3DC]/70 dark:border-[#27322E]">
          <div className="p-3 rounded-xl bg-[#F7F6F2] dark:bg-[#202925] border border-[#E5E3DC]/80 dark:border-[#2D3934] space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-[#002720] dark:text-[#D5E4DC] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#C96F50]" />
                Level {level} Member
              </span>
              <span className="text-[#616B66] dark:text-[#9BAAA3] font-mono text-[11px] font-medium">
                {xp % 100}/100 XP
              </span>
            </div>
            <div className="h-1.5 bg-[#E5E3DC] dark:bg-[#2D3934] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#173D35] dark:bg-[#387667] rounded-full transition-all duration-500"
                style={{ width: `${Math.min(Math.max(xp % 100, 8), 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          <div className="px-3 pb-1 pt-1 text-[10px] font-bold uppercase tracking-wider text-[#79857E] dark:text-[#7C8F85]">
            Main Tools
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              location.pathname === item.path ||
              (item.path === '/dashboard' && location.pathname === '/');

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs transition-all ${
                  isActive
                    ? 'text-[#002720] dark:text-[#E8F0EC] bg-[#DBE6D8]/80 dark:bg-[#233830] font-semibold border border-[#173D35]/20 shadow-2xs'
                    : 'text-[#48534E] dark:text-[#9BAAA3] hover:text-[#002720] dark:hover:text-white hover:bg-[#F3F4EE] dark:hover:bg-[#202925] font-medium'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#002720] dark:text-[#9FE0CE]' : 'text-[#616B66] dark:text-[#84968D]'}`} />
                <span className="flex-1 truncate">{item.name}</span>
                {item.badge && !isActive && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#EBF3E8] dark:bg-[#223B30] text-[#173D35] dark:text-[#9FE0CE] font-semibold">
                    {item.badge}
                  </span>
                )}
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C96F50]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Card & Settings */}
        <div className="p-3 border-t border-[#E5E3DC]/70 dark:border-[#27322E] bg-white dark:bg-[#18201D] space-y-2">
          <div className="flex items-center justify-between gap-2 p-1.5 rounded-lg hover:bg-[#F3F4EE] dark:hover:bg-[#202925] transition-colors">
            <Link to="/settings" className="flex items-center gap-2.5 min-w-0 flex-1">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="w-8 h-8 rounded-lg object-cover border border-[#E5E3DC] shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-[#DBE6D8] dark:bg-[#284036] text-[#002720] dark:text-[#A7DFCE] flex items-center justify-center font-bold text-xs shrink-0 border border-[#E5E3DC]/60">
                  {userInitials}
                </div>
              )}
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold truncate text-[#191C19] dark:text-[#E8F0EC] leading-tight">
                  {displayName}
                </span>
                <span className="text-[10px] text-[#616B66] dark:text-[#9BAAA3] truncate">
                  {user?.email || 'Logged in'}
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setIsDark(!isDark)}
              title="Toggle theme"
              className="p-1.5 rounded-md text-[#616B66] hover:text-[#191C19] hover:bg-[#E5E3DC]/60 dark:hover:bg-[#2D3934] transition-colors shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-center gap-1.5 pt-1">
            <Link
              to="/"
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium text-[#616B66] dark:text-[#9BAAA3] hover:text-[#002720] dark:hover:text-white hover:bg-[#F3F4EE] dark:hover:bg-[#202925] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Public Site</span>
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium text-[#BA1A1A] hover:bg-[#FFDAD6]/40 transition-colors cursor-pointer"
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-white dark:bg-[#18201D] border-b border-[#E5E3DC] dark:border-[#27322E] flex items-center justify-between px-4 z-40">
        <Link to="/dashboard" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-[#002720] text-white flex items-center justify-center font-serif text-sm font-bold">
            C
          </div>
          <span className="font-serif font-bold text-base text-[#002720] dark:text-[#E8F0EC]">
            CareerBoost AI
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsDark(!isDark)}
            className="p-2 rounded-md text-[#616B66] hover:bg-[#F3F4EE]"
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 rounded-lg text-[#191C19] dark:text-white hover:bg-[#F3F4EE] dark:hover:bg-[#202925]"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="relative w-4/5 max-w-xs bg-white dark:bg-[#18201D] h-full flex flex-col z-10 shadow-xl">
            <div className="p-4 border-b border-[#E5E3DC] dark:border-[#27322E] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-[#002720] text-white flex items-center justify-center font-serif font-bold">
                  C
                </div>
                <span className="font-serif font-bold text-base text-[#002720] dark:text-white">
                  CareerBoost AI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1 rounded-md text-[#616B66]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 border-b border-[#E5E3DC] dark:border-[#27322E] bg-[#F7F6F2] dark:bg-[#202925]">
              <div className="flex justify-between items-center text-xs mb-1.5 font-medium">
                <span className="text-[#002720] dark:text-[#D5E4DC]">Level {level} Member</span>
                <span className="text-[#616B66] font-mono text-[11px]">{xp % 100}/100 XP</span>
              </div>
              <div className="h-1.5 bg-[#E5E3DC] dark:bg-[#2D3934] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#173D35] rounded-full"
                  style={{ width: `${Math.min(Math.max(xp % 100, 8), 100)}%` }}
                />
              </div>
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs ${
                      isActive
                        ? 'bg-[#DBE6D8] text-[#002720] font-semibold'
                        : 'text-[#48534E] hover:bg-[#F3F4EE]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="p-3 border-t border-[#E5E3DC] dark:border-[#27322E] space-y-2">
              <Link
                to="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium text-[#48534E] hover:bg-[#F3F4EE]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Visit Public Site</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  void signOut();
                }}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium text-[#BA1A1A] hover:bg-[#FFDAD6]/40"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main App Content Viewport */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto pt-14 md:pt-0 bg-[#FBFBF9] dark:bg-[#121615]">
        <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
