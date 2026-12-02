'use client';

import React from 'react';

export function AsphaltBackdrop({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden bg-[#1D1D1D] ${className}`}
    >
      {/* Subtle overhead directional asphalt gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 42% 38%, #2E2E2E 0%, #1C1C1C 48%, #0E0E0E 100%)',
        }}
      />

      {/* Dramatic upper-right architectural diagonal shadow */}
      <svg
        viewBox="0 0 1200 600"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <filter id="asphaltGrain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.85"
              numOctaves="3"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.065" />
            </feComponentTransfer>
          </filter>
          <linearGradient id="shadowFade" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#050505" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#0B0B0B" stopOpacity="0.65" />
          </linearGradient>
        </defs>

        {/* Fine asphalt micro-texture */}
        <rect width="1200" height="600" filter="url(#asphaltGrain)" />

        {/* Diagonal architectural shadow plane */}
        <polygon points="360,0 1200,0 1200,450" fill="url(#shadowFade)" />

        {/* Subtle track lane lines converging across asphalt */}
        <line
          x1="0"
          y1="430"
          x2="1200"
          y2="135"
          stroke="#FFFFFF"
          strokeOpacity="0.045"
          strokeWidth="1.5"
        />
        <line
          x1="0"
          y1="470"
          x2="1200"
          y2="175"
          stroke="#93FC04"
          strokeOpacity="0.08"
          strokeWidth="1"
        />

        {/* Minimalist long directional runner shadow silhouette */}
        <g opacity="0.58" fill="#070707">
          <path d="M548 164c12-10 24-4 28 7l10 34 34 17c5 3 7 10 3 15-4 5-11 6-16 3l-26-14 6 38-58 46-88 86c-6 6-16 5-20-2-4-6-2-14 4-19l72-64-19-31-84 30c-7 3-14-1-17-8-2-6 1-14 8-16l92-36 32-30-6-24-28 11c-6 2-13-1-15-7s1-12 7-15l44-18c4-2 8-4 12-5z" />
          <ellipse cx="566" cy="148" rx="14" ry="11" />
        </g>

        {/* Crisp subtle athlete top highlight */}
        <g opacity="0.22" fill="#FFFFFF">
          <circle cx="574" cy="136" r="8" />
        </g>
      </svg>

      {/* Bottom edge fade for razor-sharp typography legibility */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(17,17,17,0.18) 0%, rgba(17,17,17,0.08) 45%, rgba(17,17,17,0.88) 100%)',
        }}
      />
    </div>
  );
}

