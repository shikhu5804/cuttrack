'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Lock, Mail, Play, UserCheck } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Button, Input } from '@/components/ui/primitives';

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

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
      redirectToDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#000000] text-[#F5F5F5] flex flex-col justify-between overflow-hidden">
      {/* Full-bleed B&W Editorial Athletic Backdrop + Contrast Vignette */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/auth-hero-bg.jpg"
          alt="Athlete preparing for heavy barbell deadlift"
          className="h-full w-full object-cover object-center opacity-95"
          style={{
            transform: 'translateX(14%) scaleX(-1) scale(1.06)',
            filter: 'grayscale(100%) contrast(1.16) brightness(1.06)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.68) 28%, rgba(0,0,0,0.08) 48%, rgba(0,0,0,0.45) 75%, rgba(0,0,0,0.82) 100%), linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.05) 48%, rgba(0,0,0,0.82) 100%)',
          }}
        />
      </div>

      {/* Inset Volt-Lime Top Bar */}
      <header className="relative z-10 px-4 sm:px-8 pt-4 sm:pt-6">
        <div className="max-w-[1440px] mx-auto bg-[#93FC04] text-[#111111] h-12 sm:h-14 px-5 sm:px-7 flex items-center justify-between">
          <span className="font-hero-wide text-xl sm:text-[23px] font-black uppercase tracking-[-0.04em] leading-none">
            CUTTRACK
          </span>
          <div className="hidden sm:flex items-center gap-7 text-[13px] font-medium text-[#111111]/80">
            <span>Global Nutrition</span>
            <span>Strength &amp; Split</span>
            <span>Run Pace</span>
            <span>Weight Trend</span>
          </div>
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#111111]">
            {isFirebaseConfigured ? 'Cloud Sync' : 'Local-First'}
          </span>
        </div>
      </header>

      {/* Editorial Split Over Cinematic Athletic Backdrop */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end py-10 sm:py-16">
        {/* Bottom-Left: Oversized Neon Volt-Lime Condensed Headline */}
        <div className="lg:col-span-5 space-y-6">
          <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#93FC04]">
            PERFORMANCE · NUTRITION · DISCIPLINE
          </div>

          <h1 className="font-display text-5xl sm:text-7xl lg:text-[78px] font-bold uppercase leading-[0.88] text-[#93FC04]">
            AS WE TRAIN,
            <br />
            WE BECOME.
          </h1>

          <p className="text-sm sm:text-base text-[#D4D4D4] max-w-md leading-relaxed">
            Training isn&apos;t about being the best on day one — it&apos;s about
            showing up daily. Track global meals, macros, gym sets, and pace without
            clutter.
          </p>

          <div className="grid grid-cols-3 gap-6 pt-5 border-t border-white/15 max-w-md">
            <div>
              <div className="font-display text-3xl font-bold text-[#F5F5F5]">
                138+
              </div>
              <div className="text-xs text-[#9E9E9E] mt-0.5">Global foods</div>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-[#F5F5F5]">
                {activeUsers !== null ? `${activeUsers.toLocaleString()}+` : '200,000+'}
              </div>
              <div className="text-xs text-[#9E9E9E] mt-0.5">Active users</div>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-[#93FC04]">
                100%
              </div>
              <div className="text-xs text-[#9E9E9E] mt-0.5">Free &amp; local</div>
            </div>
          </div>
        </div>

        {/* Bottom-Right: Clean Sharp Matte Dark Auth Panel */}
        <div className="lg:col-span-4 lg:col-start-9">
          <div className="rounded-sm border border-[#2C2C2C] bg-[#141414]/95 backdrop-blur-md p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="font-display text-3xl font-bold uppercase text-[#F5F5F5]">
                YOUR BODY. YOUR <span className="text-[#93FC04]">RULES.</span>
              </h2>
              <p className="text-xs text-[#949494] mt-1">
                Sign in to sync your logs or launch the workspace immediately.
              </p>
            </div>

            {isFirebaseConfigured ? (
              <>
                <div className="flex border-b border-[#282828]">
                  <button
                    type="button"
                    onClick={() => setMode('signin')}
                    className={`flex-1 pb-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition cursor-pointer ${
                      mode === 'signin'
                        ? 'border-[#93FC04] text-[#93FC04]'
                        : 'border-transparent text-[#949494]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('signup')}
                    className={`flex-1 pb-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition cursor-pointer ${
                      mode === 'signup'
                        ? 'border-[#93FC04] text-[#93FC04]'
                        : 'border-transparent text-[#949494]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="h-4 w-4 text-[#777777] absolute left-3.5 top-3" />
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
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#949494] mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="h-4 w-4 text-[#777777] absolute left-3.5 top-3" />
                      <Input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="pl-10"
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="rounded-sm bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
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
                  onClick={handleGoogle}
                  disabled={loading}
                >
                  Continue with Google
                </Button>
              </>
            ) : (
              <Button
                type="button"
                className="w-full"
                size="lg"
                onClick={() => {
                  continueLocally();
                  redirectToDashboard();
                }}
              >
                <UserCheck className="h-4 w-4" />
                Start Personal Setup
              </Button>
            )}

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-[#282828]" />
              </div>
              <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
                <span className="bg-[#141414] px-3 text-[#777777]">or</span>
              </div>
            </div>

            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="w-full"
              onClick={() => {
                enterDemoMode();
                redirectToDashboard();
              }}
            >
              <Play className="h-4 w-4 text-[#93FC04]" />
              Explore Demo Workspace
            </Button>
          </div>
        </div>
      </div>

      <div className="relative z-10 max-w-[1260px] w-full mx-auto px-4 sm:px-8 pb-6 text-[11px] uppercase tracking-[0.16em] text-[#8E8E8E] flex items-center justify-between border-t border-white/10 pt-4">
        <span>CUTTRACK</span>
        <span>Consistency over excuses.</span>
      </div>
    </div>
  );
}
