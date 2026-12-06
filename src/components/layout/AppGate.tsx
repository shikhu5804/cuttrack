'use client';

import React from 'react';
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

  if (!ready || (authMode === 'firebase' && dataLoading && !state.profile)) {
    return (
      <div className="min-h-screen bg-[#000000] text-[#F5F5F5] flex flex-col items-center justify-center px-6 select-none">
        <div className="w-full max-w-xs flex flex-col items-center gap-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-2.5 w-2.5 bg-[#93FC04]" />
            <span className="font-hero-wide text-2xl font-black uppercase tracking-[-0.04em] text-[#FFFFFF]">
              CUTTRACK
            </span>
          </div>

          {/* Sleek horizontal kinetic loading rail */}
          <div className="relative h-[3px] w-full overflow-hidden bg-[#1A1A1A]">
            <div
              className="absolute inset-y-0 left-0 w-1/2 bg-[#93FC04]"
              style={{
                animation: 'cuttrackLoaderSlide 1.1s cubic-bezier(0.4, 0, 0.2, 1) infinite',
              }}
            />
          </div>

          <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#7A7A7A]">
            Loading Workspace
          </span>
        </div>

        <style>{`
          @keyframes cuttrackLoaderSlide {
            0% { transform: translateX(-110%); }
            100% { transform: translateX(220%); }
          }
        `}</style>
      </div>
    );
  }

  if (!authMode) {
    return <AuthScreen initialActiveUsers={initialActiveUsers} />;
  }

  if (!state.profile || !state.profile.onboardingCompleted) {
    return <OnboardingWizard />;
  }

  return <AppShell initialActiveUsers={initialActiveUsers}>{children}</AppShell>;
}
