'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '@/context/AppContext';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard';
import { AppShell } from '@/components/layout/AppShell';

export function AppGate({
  children,
  initialActiveUsers,
}: {
  children: React.ReactNode;
  initialActiveUsers?: number;
}) {
  const { ready, dataLoading, authMode, state } = useApp();
  const [minHoldDone, setMinHoldDone] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('cuttrack-theme') === 'dark') {
      document.documentElement.classList.add('dark');
    }
    const timer = setTimeout(() => setMinHoldDone(true), 550);
    return () => clearTimeout(timer);
  }, []);

  const isLoading =
    !ready || (authMode === 'firebase' && dataLoading && !state.profile);
  const showPreloader = isLoading || !minHoldDone;

  return (
    <>
      {/* Main application content underneath so circular exit reveals it cleanly */}
      {!isLoading &&
        (!authMode ? (
          <AuthScreen initialActiveUsers={initialActiveUsers} />
        ) : !state.profile || !state.profile.onboardingCompleted ? (
          <OnboardingWizard />
        ) : (
          <AppShell initialActiveUsers={initialActiveUsers}>{children}</AppShell>
        ))}

      {/* Full-screen photo loader with circular iris-collapse transition to center */}
      <AnimatePresence>
        {showPreloader && (
          <motion.div
            key="cuttrack-preloader"
            initial={{ clipPath: 'circle(85% at 50% 50%)' }}
            animate={{ clipPath: 'circle(85% at 50% 50%)' }}
            exit={{ clipPath: 'circle(0% at 50% 50%)' }}
            transition={{ duration: 0.65, ease: [0.32, 0.72, 0, 1] }}
            className="fixed inset-0 z-[100] bg-[#0A0A0A] text-white flex flex-col items-center justify-center px-6 overflow-hidden select-none"
          >
            {/* Full-screen athletic backdrop with blackish editorial fade */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/loader-bg.jpg"
              alt=""
              className="absolute inset-0 h-full w-full object-cover object-center"
              style={{ filter: 'brightness(0.86) contrast(1.04)' }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#000000]/55 via-[#000000]/20 to-[#000000]/35"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, rgba(0,0,0,0.10) 0%, rgba(0,0,0,0.52) 92%)',
              }}
            />

            {/* Minimal floating editorial center lockup (no card/box) */}
            <div className="relative z-10 flex flex-col items-center gap-4">
              <span className="font-hero-wide text-2xl sm:text-3xl font-black uppercase tracking-[-0.04em] leading-none text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
                CUTTRACK
              </span>

              <div className="relative h-[1.5px] w-36 overflow-hidden rounded-full bg-white/25">
                <div
                  className="absolute inset-y-0 left-0 w-1/2 rounded-full bg-[#A3FF12]"
                  style={{
                    animation:
                      'cuttrackLoaderSlide 1.1s cubic-bezier(0.4, 0, 0.2, 1) infinite',
                  }}
                />
              </div>
            </div>

            <style>{`
              @keyframes cuttrackLoaderSlide {
                0% { transform: translateX(-110%); }
                100% { transform: translateX(220%); }
              }
              @keyframes cuttrackPulseRing {
                0% { transform: scale(1); opacity: 0.55; }
                100% { transform: scale(1.45); opacity: 0; }
              }
              @keyframes cuttrackDumbbellBreath {
                0%, 100% { transform: scale(1); }
                50% { transform: scale(1.08); }
              }
            `}</style>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
