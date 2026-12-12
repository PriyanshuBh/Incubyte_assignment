import { Link, useLocation } from 'react-router-dom';
import { CalendarDays, LogOut, Moon, ShieldCheck, Sun, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();

  const linkClass = (path: string) =>
    `inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm transition ${
      location.pathname === path
        ? 'skeuo-btn-primary font-medium'
        : 'font-medium text-[#D8D4CA] hover:bg-white/10 hover:text-white'
    }`;

  return (
    <header className="skeuo-leather-bar texture-grain sticky top-0 z-[100] border-b border-black/40">
      <div className="border-b border-dashed border-white/10">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 py-3">
          <Link to="/" className="group flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#003D9E] bg-gradient-to-b from-[#3B8BFF] via-[#0066FF] to-[#0048BA] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_2px_6px_rgba(0,0,0,0.4)] transition group-hover:scale-[1.03]">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">
                StagePass
              </span>
              <span className="ml-2 hidden text-xs font-medium tracking-wide text-[#B8B2A4] sm:inline">
                Box Office
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/25 p-1 shadow-[inset_0_2px_4px_rgba(0,0,0,0.45)]">
            <Link to="/" className={linkClass('/')}>
              <CalendarDays className="h-4 w-4" />
              Events
            </Link>
            <Link to="/bookings" className={linkClass('/bookings')}>
              <Ticket className="h-4 w-4" />
              My Bookings
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to cream mode' : 'Switch to dark mode'}
              title={isDark ? 'Cream Paper Mode' : 'Charcoal Dark Mode'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-gradient-to-b from-[#3E4046] to-[#28292E] px-3 py-1.5 text-xs font-semibold text-[#F4F1EA] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_2px_4px_rgba(0,0,0,0.3)] transition hover:from-[#494B52] hover:to-[#303238] active:translate-y-[1px]"
            >
              {isDark ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Cream</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-sky-300" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            <div className="hidden items-center gap-2 rounded-lg border border-white/15 bg-black/30 px-3 py-1.5 text-xs shadow-[inset_0_1px_3px_rgba(0,0,0,0.45)] sm:flex">
              <span className="font-medium text-[#F4F1EA]">{user?.name}</span>
              {isAdmin && (
                <span className="inline-flex items-center gap-1 rounded border border-[#D4A74A]/50 bg-gradient-to-b from-[#F5D68A] to-[#C8962E] px-2 py-0.5 text-[11px] font-bold text-[#1A1A1A] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]">
                  <ShieldCheck className="h-3 w-3" />
                  ADMIN
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-gradient-to-b from-[#3E4046] to-[#28292E] px-3 py-1.5 text-sm font-medium text-[#F4F1EA] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_2px_4px_rgba(0,0,0,0.3)] transition hover:from-[#494B52] hover:to-[#303238] active:translate-y-[1px]"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
