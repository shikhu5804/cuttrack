'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'bg-[var(--surface)] border border-[var(--border-subtle)] rounded-sm p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)]',
        className
      )}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = 'default',
  className,
}: {
  children: React.ReactNode;
  variant?: 'default' | 'lime' | 'green' | 'warning' | 'danger' | 'info' | 'muted';
  className?: string;
}) {
  const styles: Record<string, string> = {
    default: 'bg-[var(--surface-muted)] text-[var(--foreground)] border-[var(--border-subtle)]',
    lime: 'bg-[var(--accent-tint)] text-[var(--accent-brand)] border-[var(--accent-border)]',
    green: 'bg-[var(--accent-tint)] text-[var(--accent-brand)] border-[var(--accent-border)]',
    warning: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    danger: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    info: 'bg-[var(--surface-muted)] text-[var(--foreground)] border-[var(--border-subtle)]',
    muted: 'bg-[var(--surface-muted)] text-[var(--muted-foreground)] border-[var(--border-subtle)]',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-sm border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider',
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const variants = {
    primary:
      'bg-[var(--accent-cta)] text-[var(--accent-cta-fg)] font-bold uppercase tracking-wider hover:bg-[var(--accent-cta-hover)] active:scale-[0.99]',
    secondary:
      'bg-[var(--surface)] text-[var(--foreground)] border border-[var(--border-strong)] font-semibold uppercase tracking-wider hover:border-[var(--accent-brand)] hover:bg-[var(--surface-muted)] active:scale-[0.99]',
    ghost:
      'text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] font-medium',
    danger:
      'bg-[var(--surface)] text-rose-600 dark:text-rose-400 border border-rose-500/30 hover:bg-rose-500/10 font-semibold',
  };
  const sizes = {
    sm: 'h-8 px-4 text-xs rounded-sm',
    md: 'h-10 px-5 text-xs rounded-sm',
    lg: 'h-12 px-7 text-sm rounded-sm',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 transition-all duration-150 disabled:opacity-40 disabled:pointer-events-none cursor-pointer',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full rounded-sm bg-[var(--surface)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--accent-brand)] transition',
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'w-full rounded-sm bg-[var(--surface)] border border-[var(--border-strong)] px-3.5 py-2.5 text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--accent-brand)] transition',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 10 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              'w-full rounded-sm border border-[var(--border-subtle)] bg-[var(--surface)] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden',
              maxWidth
            )}
          >
            <div className="flex items-start justify-between px-6 py-4 border-b border-[var(--border-subtle)]">
              <div>
                <h3 className="font-display text-2xl font-bold uppercase text-[var(--foreground)]">
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto text-[var(--foreground)]">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
