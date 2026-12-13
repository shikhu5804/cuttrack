'use client';

import React from 'react';
import { ArrowUpRight, Coffee } from 'lucide-react';

export const SUPPORT_PAYMENT_URL = 'https://www.thankyouverymuch.co/shikharvrm';

export function BuyMeACoffeeSection() {
  return (
    <section className="border-t border-[var(--border-subtle)] pt-8">
      <div className="bg-[var(--surface-muted)] border border-[var(--border-subtle)] px-6 py-6 sm:px-8 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-xl">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent-brand)]">
            <Coffee className="h-3.5 w-3.5" />
            <span>Support CUTTRACK</span>
          </div>
          <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[var(--foreground)] leading-none">
            Enjoying CUTTRACK?{' '}
            <span className="text-[var(--accent-brand)]">Buy me a coffee.</span>
          </h3>
          <p className="text-xs sm:text-sm text-[var(--muted-foreground)] leading-relaxed">
            Built to stay fast, private, and free without ads or paywalls. If
            it helps your daily discipline, you can fuel future updates.
          </p>
        </div>

        <a
          href={SUPPORT_PAYMENT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 bg-[var(--accent-cta)] hover:bg-[var(--accent-cta-hover)] text-[var(--accent-cta-fg)] font-bold text-xs uppercase tracking-[0.12em] px-5 py-3 rounded-sm transition shrink-0"
        >
          <Coffee className="h-4 w-4 stroke-[2.25]" />
          <span>Buy Me a Coffee</span>
          <ArrowUpRight className="h-4 w-4 stroke-[2.25]" />
        </a>
      </div>
    </section>
  );
}

