'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { HeroBannerConfig } from '@/types/cuttrack';

interface EditorialHeroBannerProps {
  heroConfig?: HeroBannerConfig;
  eyebrowLeft: string;
  eyebrowRight?: string;
  onCameraClick?: () => void;
  previewMode?: boolean;
}

export function EditorialHeroBanner({
  eyebrowLeft,
  eyebrowRight,
  previewMode = false,
}: EditorialHeroBannerProps) {
  return (
    <section
      className={`relative overflow-hidden bg-[#0A0A0A] ${
        previewMode
          ? 'w-full min-h-[280px] h-[340px]'
          : 'w-[100vw] relative left-1/2 -ml-[50vw] -mt-6 sm:-mt-8 min-h-[600px] h-[100vh] max-h-[960px]'
      }`}
    >
      {/* Full-screen runner motion photograph */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/hero-runner-motion.jpg"
        alt="Runner in motion"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Subtle atmospheric gradient for crisp text contrast */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#000000]/75 via-[#000000]/15 to-[#000000]/25"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#000000]/55 via-transparent to-[#000000]/45"
        aria-hidden="true"
      />

      {/* Editorial overlay content */}
      <div
        className={`relative z-10 mx-auto flex h-full w-full max-w-[1440px] flex-col justify-between ${
          previewMode
            ? 'p-5 sm:p-7'
            : 'px-6 pt-20 pb-8 sm:px-10 sm:pt-24 sm:pb-12 lg:px-12 lg:pb-14'
        }`}
      >
        {/* Minimal top metadata */}
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em] text-white/80">
          <span>{eyebrowLeft}</span>
          <span>{eyebrowRight || 'DAILY'}</span>
        </div>

        {/* Bottom row: Giant display headline left + editorial copy & CTA right */}
        <div className="mt-auto flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 lg:gap-10">
          <h1
            className={`font-semibold uppercase text-[#FFFFFF] tracking-[-0.03em] select-none ${
              previewMode
                ? 'text-[34px] sm:text-[44px] leading-[0.94]'
                : 'text-[44px] sm:text-[66px] lg:text-[82px] xl:text-[94px] leading-[0.93]'
            }`}
            style={{
              fontFamily:
                '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif',
            }}
          >
            <span className="block">UNLOCK</span>
            <span className="block">NEXT LEVEL</span>
            <span className="block">DISCIPLINE.</span>
          </h1>

          {!previewMode && (
            <div className="max-w-[330px] space-y-4 lg:pb-1.5">
              <p className="text-xs sm:text-[13px] leading-relaxed text-white/85">
                CUTTRACK combines precision macro tracking, strength splits, and
                daily movement into one focused system — built for athletes who
                show up every day.
              </p>
              <Link
                href="/food"
                className="inline-flex items-center justify-between gap-5 bg-[var(--accent-cta)] hover:bg-[var(--accent-cta-hover)] text-[var(--accent-cta-fg)] px-5 py-3 text-[11px] font-bold uppercase tracking-[0.14em] transition-colors"
              >
                <span>LOG TODAY&apos;S MEAL</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
