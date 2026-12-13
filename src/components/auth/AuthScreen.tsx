'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, Coffee, Lock, Mail, Play, UserCheck } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Button, Input, Modal } from '@/components/ui/primitives';
import { SUPPORT_PAYMENT_URL } from '@/components/ui/BuyMeACoffeeSection';

export function AuthScreen({
  initialActiveUsers,
}: {
  initialActiveUsers?: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    isFirebaseConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    continueLocally,
    enterDemoMode,
  } = useApp();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeUsers, setActiveUsers] = useState<number | null>(
    initialActiveUsers ?? null
  );

  useEffect(() => {
    if (pathname !== '/') {
      router.replace('/');
    }
  }, [pathname, router]);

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
        // ignore network error
      }
    };
    void loadStats();
    const timer = setInterval(() => void loadStats(), 10 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const redirectToDashboard = () => {
    if (pathname !== '/') {
      router.replace('/');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isFirebaseConfigured) {
      continueLocally(email || undefined);
      redirectToDashboard();
      return;
    }
    setLoading(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(email, password);
      }
      setAuthModalOpen(false);
      redirectToDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      setAuthModalOpen(false);
      redirectToDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickStart = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isFirebaseConfigured) {
      continueLocally(email || undefined);
      redirectToDashboard();
      return;
    }
    setMode('signup');
    setAuthModalOpen(true);
  };

  const formattedUsers =
    activeUsers !== null ? `${activeUsers.toLocaleString()}+` : '200,000+';

  return (
    <div className="relative min-h-screen bg-[#0A0A0A] text-white flex flex-col justify-between overflow-hidden">
      {/* Full-bleed motion photograph matching main hero aesthetic */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/auth-hero-bg.jpg"
          alt=""
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#000000]/80 via-[#000000]/20 to-[#000000]/35" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#000000]/60 via-transparent to-[#000000]/55" />
      </div>

      {/* Transparent Top Header matching main hero navbar */}
      <header className="relative z-10 px-4 sm:px-8 pt-3 sm:pt-4">
        <div className="max-w-[1440px] mx-auto h-12 sm:h-14 px-5 sm:px-7 flex items-center justify-between gap-6">
          <span className="font-hero-wide text-xl sm:text-[23px] font-black uppercase tracking-[-0.04em] leading-none text-white">
            CUTTRACK
          </span>
          <div className="flex items-center gap-3 sm:gap-4 text-[11px] font-semibold uppercase tracking-[0.14em]">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#A3FF12]/35 bg-[#000000]/45 backdrop-blur-md px-3.5 py-1.5 text-white">
              <span className="h-2 w-2 rounded-full bg-[#A3FF12] animate-pulse" />
              <span className="font-bold text-[#A3FF12]">{formattedUsers}</span>
              <span className="hidden sm:inline text-white/90">Athletes</span>
            </span>
            <a
              href={SUPPORT_PAYMENT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] bg-transparent hover:bg-white/10 text-white border border-white/30 hover:border-white transition-all shrink-0"
            >
              <Coffee className="h-3.5 w-3.5 stroke-[2.25]" />
              <span className="hidden sm:inline">Buy Me a Coffee</span>
            </a>
          </div>
        </div>
      </header>

      {/* Hero Bottom Layout: Display Headline Left + Auth Entry Right */}
      <main className="relative z-10 mx-auto w-full max-w-[1440px] px-6 pb-8 pt-12 sm:px-10 sm:pb-12 lg:px-12 lg:pb-14 mt-auto">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8 lg:gap-12">
          {/* Bottom-Left: Oversized Geometric Display Headline */}
          <h1
            className="font-semibold uppercase text-white tracking-[-0.03em] select-none text-[42px] sm:text-[62px] lg:text-[78px] xl:text-[88px] leading-[0.93]"
            style={{
              fontFamily:
                '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif',
            }}
          >
            <span className="block">YOUR DISCIPLINE</span>
            <span className="block">TRACKED</span>
            <span className="block">EVERY DAY.</span>
          </h1>

          {/* Bottom-Right: Editorial Description + Clean Signup/Signin Controls */}
          <div className="w-full max-w-[380px] space-y-4 lg:pb-1.5">
            <p className="text-xs sm:text-[13px] leading-relaxed text-white/85">
              CUTTRACK combines precision macro tracking, strength splits, and
              daily movement into one focused system — built for athletes who
              show up every day.
            </p>

            <form
              onSubmit={handleQuickStart}
              className="flex items-stretch border border-white/25 bg-[#000000]/55 backdrop-blur-md focus-within:border-[#A3FF12] transition"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email..."
                className="flex-1 min-w-0 bg-transparent px-4 py-3 text-xs sm:text-sm text-white placeholder:text-white/55 focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 inline-flex items-center gap-2 bg-[#A3FF12] hover:bg-[#b4ff3d] text-[#111111] px-5 py-3 text-[11px] font-bold uppercase tracking-[0.14em] transition cursor-pointer"
              >
                <span>{isFirebaseConfigured ? 'Start Free' : 'Continue'}</span>
                <ArrowRight className="h-3.5 w-3.5 stroke-[2.5]" />
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
              {isFirebaseConfigured && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMode('signin');
                      setAuthModalOpen(true);
                    }}
                    className="text-white/85 hover:text-white transition cursor-pointer"
                  >
                    Sign In
                  </button>
                  <span className="text-white/30">·</span>
                  <button
                    type="button"
                    onClick={() => void handleGoogle()}
                    disabled={loading}
                    className="text-white/85 hover:text-white transition cursor-pointer"
                  >
                    Continue with Google
                  </button>
                  <span className="text-white/30">·</span>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  enterDemoMode();
                  redirectToDashboard();
                }}
                className="inline-flex items-center gap-1.5 text-[#A3FF12] hover:underline transition cursor-pointer"
              >
                <Play className="h-3 w-3" />
                <span>Demo Workspace</span>
              </button>
            </div>

            {error && !authModalOpen && (
              <div className="rounded-sm bg-rose-500/20 border border-rose-400/40 px-3.5 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Clean Email / Password Auth Modal */}
      <Modal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        title={mode === 'signin' ? 'Welcome Back' : 'Create Your Account'}
        subtitle="Sync your nutrition, training, steps, and progress across sessions."
        maxWidth="max-w-md"
      >
        {isFirebaseConfigured ? (
          <div className="space-y-4">
            <div className="flex border-b border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setMode('signin')}
                className={`flex-1 pb-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition cursor-pointer ${
                  mode === 'signin'
                    ? 'border-[#A3FF12] text-[var(--foreground)]'
                    : 'border-transparent text-[var(--muted-foreground)]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('signup')}
                className={`flex-1 pb-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition cursor-pointer ${
                  mode === 'signup'
                    ? 'border-[#A3FF12] text-[var(--foreground)]'
                    : 'border-transparent text-[var(--muted-foreground)]'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)] mb-1">
                  Email
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-[var(--muted-foreground)] absolute left-3.5 top-3" />
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="pl-10"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)] mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[var(--muted-foreground)] absolute left-3.5 top-3" />
                  <Input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="pl-10"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-sm bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-500">
                  {error}
                </div>
              )}

              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading
                  ? 'Authenticating...'
                  : mode === 'signin'
                  ? 'Sign In'
                  : 'Create Account'}
              </Button>
            </form>

            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="w-full"
              onClick={() => void handleGoogle()}
              disabled={loading}
            >
              Continue with Google
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            className="w-full"
            size="lg"
            onClick={() => {
              continueLocally(email || undefined);
              setAuthModalOpen(false);
              redirectToDashboard();
            }}
          >
            <UserCheck className="h-4 w-4" />
            Start Personal Setup
          </Button>
        )}
      </Modal>
    </div>
  );
}
