import type { HeroBannerConfig } from '@/types/cuttrack';

export interface HeroHeadlinePreset {
  id: string;
  headline: string;
  label: string;
}

export const HERO_HEADLINE_PRESETS: HeroHeadlinePreset[] = [
  {
    id: 'stronger-discipline',
    label: 'Discipline',
    headline: 'STRONGER\nEVERY DAY.\nBUILT BY\nDISCIPLINE.',
  },
  {
    id: 'no-shortcuts',
    label: 'No Shortcuts',
    headline: 'THERE ARE\nNO SHORTCUTS.\nONLY WORK.',
  },
  {
    id: 'stronger-yesterday',
    label: 'Stronger',
    headline: 'STRONGER\nTHAN\nYESTERDAY.',
  },
  {
    id: 'the-work-shows',
    label: 'Work Shows',
    headline: 'THE WORK\nALWAYS\nSHOWS.',
  },
  {
    id: 'every-rep',
    label: 'Every Rep',
    headline: 'EVERY REP.\nEVERY STEP.\nEVERY DAY.',
  },
  {
    id: 'progress-personal',
    label: 'Personal',
    headline: 'PROGRESS\nIS\nPERSONAL.',
  },
];

export const DEFAULT_HERO_BANNER: HeroBannerConfig = {
  headline: HERO_HEADLINE_PRESETS[0].headline,
  headlineMode: 'preset',
  presetId: HERO_HEADLINE_PRESETS[0].id,
  objectPositionX: 50,
  objectPositionY: 22,
  zoom: 1,
  updatedAt: '',
};

/**
 * Splits a multi-line headline so earlier lines shine in volt lime (#93FC04)
 * while the final line pops in pure white (#FFFFFF) for campaign contrast.
 */
export function splitHeadlineLines(headline: string): {
  primaryLines: string[];
  contrastLine: string | null;
} {
  const lines = headline
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return {
      primaryLines: ['STRONGER', 'EVERY DAY.', 'BUILT BY'],
      contrastLine: 'DISCIPLINE.',
    };
  }
  if (lines.length === 1) {
    const words = lines[0].split(/\s+/);
    if (words.length >= 2) {
      return {
        primaryLines: [words.slice(0, -1).join(' ')],
        contrastLine: words[words.length - 1],
      };
    }
    return { primaryLines: lines, contrastLine: null };
  }
  return {
    primaryLines: lines.slice(0, -1),
    contrastLine: lines[lines.length - 1],
  };
}

