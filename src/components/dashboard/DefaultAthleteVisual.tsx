'use client';

import React from 'react';

/**
 * High-contrast monochrome sports campaign portrait visual displayed on the right
 * half of the Nike-inspired hero banner when no custom user photo is uploaded.
 * Uses crisp daylight-style highlights against deep obsidian shadows.
 */
export function DefaultAthleteVisual() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#EBEBEB]"
    >
      {/* Crisp high-key studio sky/backdrop gradient like editorial sports portraiture */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 38% 22%, #FFFFFF 0%, #E8E8E8 45%, #CFCFCF 100%)',
        }}
      />

      <svg
        viewBox="0 0 800 720"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <filter id="campaignGrain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.8"
              numOctaves="3"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.06" />
            </feComponentTransfer>
          </filter>

          <linearGradient id="athleteSkin" x1="35%" y1="5%" x2="75%" y2="95%">
            <stop offset="0%" stopColor="#6A6A6A" />
            <stop offset="40%" stopColor="#262626" />
            <stop offset="100%" stopColor="#070707" />
          </linearGradient>

          <linearGradient id="jerseyShade" x1="20%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#2F2F2F" />
            <stop offset="55%" stopColor="#121212" />
            <stop offset="100%" stopColor="#040404" />
          </linearGradient>
        </defs>

        {/* Sculptural high-contrast sprinter bust & victory/drive arms */}
        <g transform="translate(20, 42)">
          {/* Raised left/right drive arms */}
          <path
            d="M272 340 L10 155 L-30 220 L230 435 Z"
            fill="url(#athleteSkin)"
          />
          <path
            d="M520 345 L790 140 L830 205 L565 435 Z"
            fill="url(#athleteSkin)"
          />

          {/* Torso / athletic singlet */}
          <path
            d="M240 355 C285 315 340 300 400 300 C460 300 515 315 560 355 L615 710 L185 710 Z"
            fill="url(#jerseyShade)"
          />

          {/* Subtle vertical athletic singlet stripes */}
          <g stroke="var(--surface)" strokeOpacity="0.14" strokeWidth="3">
            <line x1="280" y1="340" x2="255" y2="700" />
            <line x1="320" y1="322" x2="305" y2="700" />
            <line x1="360" y1="312" x2="352" y2="700" />
            <line x1="400" y1="310" x2="400" y2="700" />
            <line x1="440" y1="312" x2="448" y2="700" />
            <line x1="480" y1="322" x2="495" y2="700" />
            <line x1="520" y1="340" x2="545" y2="700" />
          </g>

          {/* Neck & chin shadow */}
          <path
            d="M342 232 L458 232 L476 322 C430 342 370 342 324 322 Z"
            fill="#141414"
          />

          {/* Head & sculpted monochrome profile highlight */}
          <ellipse cx="400" cy="148" rx="82" ry="100" fill="#171717" />
          <path
            d="M345 105 C355 62 415 54 452 84 C478 106 476 178 446 218 C425 245 380 248 352 222 C332 204 335 142 345 105 Z"
            fill="url(#athleteSkin)"
          />
          {/* Crisp bright cheek & forehead rim highlight */}
          <path
            d="M362 96 C388 74 432 82 448 112"
            fill="none"
            stroke="var(--surface)"
            strokeOpacity="0.65"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>

        {/* Fine monochrome film grain */}
        <rect width="800" height="720" filter="url(#campaignGrain)" />
      </svg>

      {/* Subtle bottom contrast band */}
      <div
        className="absolute inset-x-0 bottom-0 h-20"
        style={{
          background:
            'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.42) 100%)',
        }}
      />
    </div>
  );
}
