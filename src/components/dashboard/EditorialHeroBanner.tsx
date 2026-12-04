'use client';

import React from 'react';
import { Camera } from 'lucide-react';
import { DEFAULT_HERO_BANNER } from '@/lib/hero-presets';
import type { HeroBannerConfig } from '@/types/cuttrack';

interface EditorialHeroBannerProps {
  heroConfig?: HeroBannerConfig;
  eyebrowLeft: string;
  eyebrowRight?: string;
  onCameraClick?: () => void;
  previewMode?: boolean;
}

/**
 * Computes Nike-poster line styling using real HTML typography:
 *  - Alternates wider heavy Archivo Black and towering narrow condensed Anton
 *  - Alternates vivid neon lime (#93FC04) and pure white (#FFFFFF) so 3-line
 *    slogans highlight first & last lines in lime and the middle in white.
 */
function getPosterLineStyle(
  index: number,
  totalLines: number,
  lineText: string,
  previewMode: boolean
): { className: string; color: string } {
  const charCount = Math.max(4, lineText.length);
  const color = index % 2 === 1 ? '#FFFFFF' : '#93FC04';

  // Use Anton for towering condensed hero lines (e.g. "ONLY WORK.", "BUILT BY", "THE WORK")
  // and Archivo Black for wider heavy block lines (e.g. "THERE ARE", "NO SHORTCUTS.", "STRONGER")
  const useCondensed =
    totalLines === 3 ? index === 2 : index === 2 || (totalLines <= 2 && index === 1);

  if (previewMode) {
    if (useCondensed) {
      return {
        color,
        className:
          'font-hero-condensed uppercase block leading-[0.82] tracking-[-0.02em] text-[clamp(2.4rem,6vw,4.4rem)]',
      };
    }
    const isShort = charCount <= 9;
    return {
      color,
      className: `font-hero-wide uppercase block leading-[0.86] tracking-[-0.03em] ${
        isShort
          ? 'text-[clamp(1.9rem,4.5vw,3.1rem)]'
          : 'text-[clamp(1.35rem,3.1vw,2.2rem)]'
      }`,
    };
  }

  if (useCondensed) {
    // Tall, narrow, towering Anton line
    const sizeClass =
      charCount <= 9
        ? 'text-[clamp(3.6rem,11.5vw,7.4rem)] lg:text-[clamp(4.6rem,7.2vw,7.5rem)]'
        : 'text-[clamp(3rem,9.5vw,6.1rem)] lg:text-[clamp(3.9rem,6vw,6.3rem)]';
    return {
      color,
      className: `font-hero-condensed uppercase block leading-[0.82] tracking-[-0.02em] ${sizeClass}`,
    };
  }

  // Wide, heavy Archivo Black line
  const wideSizeClass =
    index === 0 && charCount <= 10
      ? 'text-[clamp(2.8rem,9vw,5.4rem)] lg:text-[clamp(3.4rem,5.2vw,5.4rem)]'
      : charCount <= 10
      ? 'text-[clamp(2.2rem,7vw,4.2rem)] lg:text-[clamp(2.7rem,4.2vw,4.3rem)]'
      : 'text-[clamp(1.75rem,5.6vw,3.5rem)] lg:text-[clamp(2.15rem,3.4vw,3.6rem)]';

  return {
    color,
    className: `font-hero-wide uppercase block leading-[0.88] tracking-[-0.035em] ${wideSizeClass}`,
  };
}

export function EditorialHeroBanner({
  heroConfig,
  eyebrowLeft,
  eyebrowRight,
  onCameraClick,
  previewMode = false,
}: EditorialHeroBannerProps) {
  const active = heroConfig || DEFAULT_HERO_BANNER;
  const lines = active.headline
    .split('\n')
    .map((l) => l.trim().toUpperCase())
    .filter(Boolean);
  const displayLines =
    lines.length > 0
      ? lines
      : ['STRONGER', 'EVERY DAY.', 'BUILT BY', 'DISCIPLINE.'];

  const posX = active.objectPositionX ?? 50;
  const posY = active.objectPositionY ?? 22;
  const zoom = active.zoom ?? 1;
  // Combine object-position with subtle CSS pan + edge-safe scale so horizontal
  // adjustments visibly shift portrait framing even when image width matches container.
  const panX = ((50 - posX) / 50) * 14;
  const effectiveZoom = Number(
    Math.max(zoom, 1 + (Math.abs(50 - posX) / 50) * 0.28).toFixed(3)
  );

  return (
    <section className="relative bg-[#000000] p-2 sm:p-3 border border-[#1E1E1E]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 sm:gap-3 items-stretch bg-[#000000]">
        {/* RIGHT SIDE ON DESKTOP / TOP ON MOBILE: Crisp Full-Bleed B&W Photograph */}
        <div
          className={`group/hero relative order-1 lg:order-2 lg:col-span-6 overflow-hidden bg-[#111111] ${
            previewMode
              ? 'min-h-[220px] sm:min-h-[260px] lg:min-h-[310px]'
              : 'min-h-[320px] sm:min-h-[420px] lg:min-h-[520px]'
          }`}
        >
          {active.imageUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={active.imageUrl}
                alt="Personalized athlete hero"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-150"
                style={{
                  objectPosition: `${posX}% ${posY}%`,
                  transform: `translateX(${panX}%) scale(${effectiveZoom})`,
                  transformOrigin: `${posX}% ${posY}%`,
                  filter: 'grayscale(100%) contrast(1.28) brightness(0.94)',
                }}
              />
            </>
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src="/hero-default-athlete.jpg"
              alt="Default athlete hero"
              className="absolute inset-0 h-full w-full object-cover"
              style={{
                objectPosition: '50% 18%',
                filter: 'grayscale(100%) contrast(1.22) brightness(0.92)',
              }}
            />
          )}

          {/* Subtle bottom-right camera button visible on hover/focus */}
          {!previewMode && onCameraClick && (
            <div className="absolute bottom-3.5 right-3.5 z-20 group opacity-0 group-hover/hero:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
              <button
                type="button"
                onClick={onCameraClick}
                aria-label="Change hero photo"
                title="Change photo"
                className="h-10 w-10 rounded-full bg-[#000000]/75 hover:bg-[#93FC04] text-[#F5F5F5] hover:text-[#000000] border border-white/25 hover:border-[#93FC04] backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
              >
                <Camera className="h-4 w-4" />
              </button>
              <span
                role="tooltip"
                className="pointer-events-none absolute right-12 top-1/2 -translate-y-1/2 whitespace-nowrap bg-[#000000] border border-[#2C2C2C] px-2.5 py-1 text-[11px] font-semibold text-[#F5F5F5] opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
              >
                Change photo
              </span>
            </div>
          )}
        </div>

        {/* LEFT SIDE ON DESKTOP / BELOW PHOTO ON MOBILE: Pure Black Real HTML Poster Typography */}
        <div
          className={`order-2 lg:order-1 lg:col-span-6 flex flex-col justify-between bg-[#000000] ${
            previewMode
              ? 'px-3 py-3 sm:px-4 sm:py-4'
              : 'px-3 py-4 sm:px-5 sm:py-5 lg:px-5 lg:py-5'
          }`}
        >
          <div className="flex-1 flex flex-col justify-center">
            <h1 className="w-full space-y-0.5 sm:space-y-1 select-none">
              {displayLines.map((line, i) => {
                const { className, color } = getPosterLineStyle(
                  i,
                  displayLines.length,
                  line,
                  previewMode
                );
                return (
                  <span
                    key={`${i}-${line}`}
                    className={className}
                    style={{ color }}
                  >
                    {line}
                  </span>
                );
              })}
            </h1>
          </div>

          {/* Minimal Nike-style 3-part signature footer with Playfair Display Italic */}
          <div className="pt-4 mt-2 flex items-center justify-between gap-3 text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] text-[#93FC04]">
            <span className="truncate font-hero-wide text-[10px] sm:text-[11px] tracking-[0.06em]">
              {eyebrowLeft}
            </span>
            <span className="font-hero-serif italic normal-case tracking-normal text-base sm:text-xl font-semibold text-[#93FC04] shrink-0">
              CutTrack.
            </span>
            <span className="shrink-0 font-hero-wide text-[10px] sm:text-[11px] tracking-[0.06em]">
              {eyebrowRight || 'DAILY'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
