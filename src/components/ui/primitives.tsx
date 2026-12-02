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
        'bg-[#181818] border border-[#282828] rounded-sm p-5 sm:p-6',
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
    default: 'bg-[#222222] text-[#F5F5F5] border-[#333333]',
    lime: 'bg-[#93FC04]/15 text-[#93FC04] border-[#93FC04]/40',
    green: 'bg-[#93FC04]/15 text-[#93FC04] border-[#93FC04]/40',
    warning: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    danger: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    info: 'bg-[#222222] text-[#F5F5F5] border-[#333333]',
    muted: 'bg-[#181818] text-[#949494] border-[#282828]',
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
      'bg-[#93FC04] text-[#111111] font-bold uppercase tracking-wider hover:opacity-90 active:scale-[0.99]',
    secondary:
      'bg-[#181818] text-[#F5F5F5] border border-[#333333] font-semibold uppercase tracking-wider hover:border-[#93FC04] hover:text-[#93FC04] active:scale-[0.99]',
    ghost:
      'text-[#949494] hover:bg-[#222222] hover:text-[#F5F5F5] font-medium',
    danger:
      'bg-[#181818] text-rose-400 border border-rose-500/30 hover:bg-rose-500/10 font-semibold',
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
        'w-full rounded-sm bg-[#161616] border border-[#2C2C2C] px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none focus:border-[#93FC04] transition',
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
        'w-full rounded-sm bg-[#161616] border border-[#2C2C2C] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:outline-none focus:border-[#93FC04] transition',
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 10 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              'w-full rounded-sm border border-[#2C2C2C] bg-[#141414] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden',
              maxWidth
            )}
          >
            <div className="flex items-start justify-between px-6 py-4 border-b border-[#282828]">
              <div>
                <h3 className="font-display text-2xl font-bold uppercase text-[#F5F5F5]">
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-xs text-[#949494] mt-0.5">{subtitle}</p>
                )}
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-sm text-[#949494] hover:text-[#93FC04] hover:bg-[#222222] transition cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
