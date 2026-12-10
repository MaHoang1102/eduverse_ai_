import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, LogIn, LogOut, Menu, UserPlus, X } from 'lucide-react';
import type { AppSection, UserProfile } from '../types.ts';
import { soundFx } from '../utils/sound.ts';
import { AvatarBadge } from './AvatarBadge.tsx';

interface NavbarProps {
  activeSection: AppSection;
  user: UserProfile;
  authenticated: boolean;
  onNavigate: (section: AppSection) => void;
  onOpenAuth: (tab: 'login' | 'register') => void;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{ id: AppSection; label: string }> = [
  { id: 'home', label: 'Trang chủ' },
  { id: 'lessons', label: 'Học tập' },
  { id: 'learned', label: 'Đã học' },
  { id: 'games', label: 'Trò chơi' },
  { id: 'ai-tutor', label: 'AI Gia sư' },
];

export function Navbar({
  activeSection,
  user,
  authenticated,
  onNavigate,
  onOpenAuth,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => {
            soundFx.click();
            onNavigate('home');
          }}
          className="font-display text-lg font-bold tracking-tight text-teal-800 whitespace-nowrap shrink-0 text-left"
        >
          EDUVERSE AI
        </button>

        <nav className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundFx.click();
                  onNavigate(item.id);
                }}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
                  isActive
                    ? 'text-teal-800 border-teal-700'
                    : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0 relative">
          {authenticated ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                <AvatarBadge avatarId={user.avatarId} size="sm" alt={user.displayName} />
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-bold text-slate-900 max-w-28 truncate">{user.displayName}</div>
                  <div className="text-[11px] text-teal-800 font-medium">{user.gradeLabel}</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-slate-200 shadow-lg p-2 z-40 space-y-1">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <div className="text-xs font-bold text-slate-900">{user.displayName}</div>
                    <div className="text-[11px] text-slate-500">
                      @{user.username} · {user.xp} XP
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onOpenAuth('login');
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2"
                  >
                    <LogIn className="w-3.5 h-3.5 text-teal-700" />
                    Chuyển tài khoản khác
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onOpenAuth('register');
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-teal-700" />
                    Lập tài khoản mới
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50 inline-flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 bg-teal-700 hover:bg-teal-800 text-white"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Đăng nhập / Đăng ký</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundFx.click();
              setMobileOpen((prev) => !prev);
            }}
            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label="Mở menu điều hướng"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 shadow-sm"
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundFx.click();
                  onNavigate(item.id);
                  setMobileOpen(false);
                }}
                className={`min-h-[44px] block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                  activeSection === item.id ? 'bg-teal-50 text-teal-800 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
