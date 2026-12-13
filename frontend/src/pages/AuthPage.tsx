import { FormEvent, useState } from 'react';
import { Calendar, CheckCircle2, MapPin, Moon, ShieldCheck, Sun, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export function AuthPage() {
  const { login, register } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(name.trim(), email.trim(), password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="texture-grain relative flex min-h-[100dvh] items-center justify-center px-6 py-10">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to cream mode' : 'Switch to dark mode'}
        className="skeuo-btn-secondary fixed top-5 right-5 z-[100] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
      >
        {isDark ? (
          <>
            <Sun className="h-3.5 w-3.5 text-amber-400" />
            Cream Mode
          </>
        ) : (
          <>
            <Moon className="h-3.5 w-3.5 text-[#0052D1]" />
            Dark Mode
          </>
        )}
      </button>

      <div className="mx-auto grid w-full max-w-[1280px] grid-cols-1 items-center gap-10 lg:grid-cols-12">
        {/* Left: Editorial Box-Office Hero + Tactile Physical Ticket Preview */}
        <section className="animate-card-enter space-y-6 lg:col-span-6">
          <div className="skeuo-stamp inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold tracking-wider uppercase">
            <Ticket className="text-accent h-3.5 w-3.5" />
            StagePass Box Office
          </div>

          <h1 className="text-ink text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.1] font-bold tracking-tight">
            Reserve seats for live concerts, theatre, and summits.
          </h1>

          <p className="text-muted max-w-[60ch] text-base leading-relaxed">
            Browse upcoming shows, check live seat inventory, book verified passes in
            seconds, and manage your reservations from one tactile passbook.
          </p>

          {/* Physical Printed Ticket Stub Showcase */}
          <div className="skeuo-card texture-grain relative overflow-hidden p-5">
            <div className="border-seam flex flex-wrap items-center justify-between gap-2 border-b border-dashed pb-3">
              <span className="skeuo-stamp rounded px-2.5 py-0.5 font-mono text-xs font-semibold">
                CON-2027-01
              </span>
              <span className="text-accent inline-flex items-center gap-1.5 rounded bg-[#0066FF]/12 px-2.5 py-0.5 text-xs font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Live Seat Allocation
              </span>
            </div>
            <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="space-y-1.5">
                <p className="text-ink text-lg font-bold">
                  Midnight Symphony Live
                </p>
                <p className="text-muted inline-flex items-center gap-1.5 text-sm">
                  <MapPin className="text-accent h-4 w-4" />
                  Royal Albert Hall, Mumbai
                </p>
                <p className="text-muted flex items-center gap-1.5 text-sm">
                  <Calendar className="text-accent h-4 w-4" />
                  Instant digital pass with flexible pre-show cancellation
                </p>
              </div>
              <div className="skeuo-recessed rounded-lg px-4 py-2 text-right">
                <span className="text-muted block text-[11px] font-medium tracking-wider uppercase">
                  Pass Value
                </span>
                <span className="text-ink font-mono text-xl font-bold">
                  ₹1499.00
                </span>
              </div>
            </div>
          </div>

          <div className="text-muted flex flex-wrap items-center gap-4 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="text-accent h-4 w-4" />
              Atomic seat locking prevents overselling
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="text-accent h-4 w-4" />
              Cancel any time before doors open
            </span>
          </div>
        </section>

        {/* Right: Raised Cardstock Auth Form */}
        <section
          className="animate-card-enter lg:col-span-6 lg:pl-6"
          style={{ animationDelay: '120ms' }}
        >
          <div className="skeuo-card texture-grain mx-auto w-full max-w-md p-7">
            <div className="border-seam mb-6 flex items-center gap-3 border-b border-dashed pb-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#003D9E] bg-gradient-to-b from-[#3B8BFF] via-[#0066FF] to-[#0048BA] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_2px_6px_rgba(26,26,26,0.2)]">
                <Ticket className="h-6 w-6" />
              </div>
              <div>
                <p className="text-accent text-xs font-semibold tracking-widest uppercase">
                  Passbook Access
                </p>
                <h2 className="text-ink text-2xl font-bold">
                  {mode === 'login' ? 'Sign In' : 'Create your account'}
                </h2>
              </div>
            </div>

            <div
              className="skeuo-recessed mb-6 grid grid-cols-2 rounded-lg p-1"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`rounded-md py-2 text-sm transition ${
                  mode === 'login'
                    ? 'skeuo-btn-primary font-medium'
                    : 'text-muted hover:text-ink font-medium'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`rounded-md py-2 text-sm transition ${
                  mode === 'register'
                    ? 'skeuo-btn-primary font-medium'
                    : 'text-muted hover:text-ink font-medium'
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="skeuo-alert mb-4 rounded-lg px-4 py-3 text-sm font-medium"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="text-ink mb-1.5 block text-sm font-medium"
                  >
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Priyanshu Bharti"
                    className="skeuo-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="text-ink mb-1.5 block text-sm font-medium"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="skeuo-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="text-ink mb-1.5 block text-sm font-medium"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="skeuo-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="skeuo-btn-primary w-full py-2.5 text-sm"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In'
                    : 'Register'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
