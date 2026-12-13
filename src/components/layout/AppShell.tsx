'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  CalendarDays,
  Coffee,
  Dumbbell,
  LayoutDashboard,
  Moon,
  Search,
  Settings,
  Sun,
  User,
  Utensils,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { cn } from '@/lib/utils';
import { SUPPORT_PAYMENT_URL } from '@/components/ui/BuyMeACoffeeSection';

export const TOP_NAV_ITEMS = [
  { href: '/', label: 'Today' },
  { href: '/food', label: 'Food' },
  { href: '/workout', label: 'Training' },
  { href: '/analytics', label: 'Progress' },
  { href: '/calendar', label: 'Calendar' },
];

export function AppShell({
  children,
  initialActiveUsers,
}: {
  children: React.ReactNode;
  initialActiveUsers?: number;
}) {
  const pathname = usePathname();
  const { authMode, syncError, clearSyncError, toasts, dismissToast } =
    useApp();
  const [activeUsers, setActiveUsers] = useState<number | null>(
    initialActiveUsers ?? null
  );
  const [scrolled, setScrolled] = useState(false);

  const theme = useSyncExternalStore<'light' | 'dark'>(
    (onStoreChange) => {
      window.addEventListener('cuttrack-theme-change', onStoreChange);
      window.addEventListener('storage', onStoreChange);
      return () => {
        window.removeEventListener('cuttrack-theme-change', onStoreChange);
        window.removeEventListener('storage', onStoreChange);
      };
    },
    () => (localStorage.getItem('cuttrack-theme') === 'dark' ? 'dark' : 'light'),
    () => 'light'
  );

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('cuttrack-theme', next);
    window.dispatchEvent(new Event('cuttrack-theme-change'));
  };

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  const isHome = pathname === '/';
  const isTransparentHeader = isHome && !scrolled;

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      try {
        const res = await fetch('/api/stats/users', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { count?: number };
        if (active && typeof data.count === 'number') {
          setActiveUsers(data.count);
        }
      } catch {
        // ignore
      }
    };
    if (activeUsers === null) {
      void loadStats();
    }
    const timer = setInterval(() => void loadStats(), 10 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [activeUsers]);

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/workout') {
      return pathname.startsWith('/workout') || pathname.startsWith('/running');
    }
    if (href === '/analytics') {
      return pathname.startsWith('/analytics') || pathname.startsWith('/weight');
    }
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col transition-colors duration-200">
      {/* Top Navigation Bar: transparent over home hero, theme-aware on scroll or inner pages */}
      <header
        className={cn(
          'z-30 px-4 sm:px-8 pointer-events-none transition-all duration-300',
          isHome
            ? 'fixed top-3 sm:top-4 left-0 right-0'
            : 'sticky top-3 sm:top-4'
        )}
      >
        <div
          className={cn(
            'max-w-[1440px] mx-auto h-12 sm:h-14 px-5 sm:px-7 flex items-center justify-between gap-6 pointer-events-auto transition-all duration-300',
            isTransparentHeader
              ? 'bg-transparent text-white shadow-none'
              : 'bg-[var(--surface)]/95 backdrop-blur-md text-[var(--foreground)] border border-[var(--border-subtle)] shadow-sm'
          )}
        >
          {/* Left: Extra-Bold Brand Wordmark */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span
              className={cn(
                'font-hero-wide text-xl sm:text-[23px] font-black uppercase tracking-[-0.04em] leading-none transition-colors duration-300',
                isTransparentHeader ? 'text-white' : 'text-[var(--foreground)]'
              )}
            >
              CUTTRACK
            </span>
            {authMode === 'demo' && (
              <span
                className="text-[10px] font-bold uppercase tracking-widest px-1.5 py-0.5 bg-[var(--accent-cta)] text-[var(--accent-cta-fg)]"
              >
                DEMO
              </span>
            )}
          </Link>

          {/* Center: Clean Display Nav Links */}
          <nav className="hidden md:flex items-center gap-6">
            {TOP_NAV_ITEMS.map((item) => {
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'relative py-1 text-[11px] uppercase tracking-[0.14em] transition-colors duration-300',
                    isTransparentHeader
                      ? active
                        ? 'font-semibold text-white'
                        : 'font-normal text-white/70 hover:text-white'
                      : active
                      ? 'font-bold text-[var(--accent-brand)]'
                      : 'font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                  )}
                >
                  {item.label}
                  {active && (
                    <span
                      className={cn(
                        'absolute -bottom-0.5 left-0 right-0 h-[2px]',
                        isTransparentHeader
                          ? 'bg-[#A3FF12]'
                          : 'bg-[var(--accent-brand)]'
                      )}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Support CTA + Theme Switch + Minimal Action Icons */}
          <div
            className={cn(
              'flex items-center gap-2.5 transition-colors duration-300',
              isTransparentHeader ? 'text-white' : 'text-[var(--foreground)]'
            )}
          >
            <a
              href={SUPPORT_PAYMENT_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="Buy Me a Coffee"
              className={cn(
                'inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.14em] transition-all shrink-0',
                isTransparentHeader
                  ? 'bg-transparent hover:bg-white/10 text-white border border-white/30 hover:border-white'
                  : 'bg-[var(--accent-cta)] hover:bg-[var(--accent-cta-hover)] text-[var(--accent-cta-fg)]'
              )}
            >
              <Coffee className="h-3.5 w-3.5 stroke-[2.25]" />
              <span className="hidden sm:inline">Buy Me a Coffee</span>
            </a>
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              aria-label={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              className="p-1.5 hover:opacity-65 transition cursor-pointer"
            >
              {theme === 'light' ? (
                <Moon className="h-[18px] w-[18px] stroke-[2]" />
              ) : (
                <Sun className="h-[18px] w-[18px] stroke-[2]" />
              )}
            </button>
            <Link
              href="/food"
              className="p-1.5 hover:opacity-65 transition"
              title="Search & Log Food"
              aria-label="Search Food"
            >
              <Search className="h-[18px] w-[18px] stroke-[2]" />
            </Link>
            <Link
              href="/calendar"
              className="p-1.5 hover:opacity-65 transition"
              title="Calendar Archive"
              aria-label="Calendar"
            >
              <CalendarDays className="h-[18px] w-[18px] stroke-[2]" />
            </Link>
            <Link
              href="/settings"
              className="p-1.5 hover:opacity-65 transition"
              title="Profile & Settings"
              aria-label="Profile & Settings"
            >
              <User className="h-[18px] w-[18px] stroke-[2]" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-8 pt-6 sm:pt-8 pb-28 md:pb-16">
        {syncError && (
          <div className="mb-4 rounded-sm border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-rose-300">
            <span>{syncError}</span>
            <button
              type="button"
              onClick={clearSyncError}
              className="text-rose-200 hover:text-white cursor-pointer"
              aria-label="Dismiss sync error"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
        >
          {children}
        </motion.div>
      </main>

      {/* Subtle Site Footer */}
      <footer className="hidden md:block border-t border-[var(--border-subtle)] bg-[var(--background)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-5 flex items-center justify-between text-xs text-[var(--muted-foreground)]">
          <div className="flex items-center gap-4">
            <span className="font-bold uppercase tracking-[0.14em] text-[var(--foreground)]">
              CUTTRACK · Discipline Over Excuses
            </span>
            {activeUsers !== null && (
              <span className="text-[11px] text-[var(--muted-foreground)]">
                · {activeUsers.toLocaleString()}+ active users
              </span>
            )}
          </div>
          <a
            href={SUPPORT_PAYMENT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-bold uppercase tracking-[0.12em] text-[var(--foreground)] hover:underline"
          >
            <Coffee className="h-3.5 w-3.5" />
            <span>Buy Me a Coffee</span>
          </a>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--surface)]/95 backdrop-blur-sm border-t border-[var(--border-subtle)] px-2 py-2 flex items-center justify-around">
        {[
          { href: '/', label: 'Today', icon: LayoutDashboard },
          { href: '/food', label: 'Food', icon: Utensils },
          { href: '/workout', label: 'Train', icon: Dumbbell },
          { href: '/analytics', label: 'Progress', icon: BarChart3 },
          { href: '/calendar', label: 'Calendar', icon: CalendarDays },
          { href: '/settings', label: 'Profile', icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-semibold tracking-wide transition',
                active ? 'text-[var(--accent-brand)]' : 'text-[var(--muted-foreground)]'
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Subtle Toast Notifications */}
      <div className="fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)] pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="pointer-events-auto rounded-sm bg-[var(--surface)] border border-[var(--border-subtle)] shadow-xl p-3.5 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                <Activity className="h-4 w-4 text-[var(--accent-brand)] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-[var(--foreground)]">
                    {t.title}
                  </div>
                  <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                    {t.description}
                  </div>
                </div>
              </div>
              <button
                onClick={() => dismissToast(t.id)}
                className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
