'use client';

import React, { useEffect, useState } from 'react';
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
  Search,
  Settings,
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
    <div className="min-h-screen bg-[#111111] text-[#F5F5F5] flex flex-col">
      {/* Inset Neon Volt-Lime Top Navigation Bar */}
      <header className="sticky top-3 sm:top-4 z-30 px-4 sm:px-8 pointer-events-none">
        <div className="max-w-[1440px] mx-auto bg-[#93FC04] text-[#111111] h-12 sm:h-14 px-5 sm:px-7 flex items-center justify-between gap-6 pointer-events-auto shadow-lg">
          {/* Left: Extra-Bold Brand Wordmark */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="font-hero-wide text-xl sm:text-[23px] font-black uppercase tracking-[-0.04em] leading-none text-[#111111]">
              CUTTRACK
            </span>
            {authMode === 'demo' && (
              <span className="text-[10px] font-bold uppercase tracking-widest px-1.5 py-0.5 bg-[#111111] text-[#93FC04]">
                DEMO
              </span>
            )}
          </Link>

          {/* Center: Clean Editorial Nav Links */}
          <nav className="hidden md:flex items-center gap-8">
            {TOP_NAV_ITEMS.map((item) => {
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'relative py-1 text-[13px] transition-opacity',
                    active
                      ? 'font-bold text-[#111111]'
                      : 'font-medium text-[#111111]/70 hover:text-[#111111]'
                  )}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="topNavActiveBar"
                      className="absolute -bottom-0.5 left-0 right-0 h-[2px] bg-[#111111]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Support CTA + Minimal Action Icons */}
          <div className="flex items-center gap-3 text-[#111111]">
            <a
              href={SUPPORT_PAYMENT_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="Buy Me a Coffee"
              className="inline-flex items-center gap-1.5 bg-[#111111] hover:bg-[#000000] text-[#93FC04] px-2.5 sm:px-3 py-1.5 rounded-sm text-[11px] font-bold uppercase tracking-wider transition shrink-0"
            >
              <Coffee className="h-3.5 w-3.5 stroke-[2.25]" />
              <span className="hidden sm:inline">Buy Me a Coffee</span>
            </a>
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
      <footer className="hidden md:block border-t border-[#222222] bg-[#111111]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-5 flex items-center justify-between text-xs text-[#777777]">
          <div className="flex items-center gap-4">
            <span className="font-bold uppercase tracking-[0.14em] text-[#949494]">
              CUTTRACK · Discipline Over Excuses
            </span>
            {activeUsers !== null && (
              <span className="text-[11px] text-[#7A7A7A]">
                · {activeUsers.toLocaleString()}+ active users
              </span>
            )}
          </div>
          <a
            href={SUPPORT_PAYMENT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-bold uppercase tracking-[0.12em] text-[#93FC04] hover:underline"
          >
            <Coffee className="h-3.5 w-3.5" />
            <span>Buy Me a Coffee</span>
          </a>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#141414]/95 backdrop-blur-sm border-t border-[#282828] px-2 py-2 flex items-center justify-around">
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
                active ? 'text-[#93FC04]' : 'text-[#8E8E8E]'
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
              className="pointer-events-auto rounded-sm bg-[#181818] border border-[#2C2C2C] shadow-2xl p-3.5 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                <Activity className="h-4 w-4 text-[#93FC04] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-[#F5F5F5]">
                    {t.title}
                  </div>
                  <div className="text-xs text-[#949494] mt-0.5">
                    {t.description}
                  </div>
                </div>
              </div>
              <button
                onClick={() => dismissToast(t.id)}
                className="text-[#949494] hover:text-[#F5F5F5] cursor-pointer"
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
