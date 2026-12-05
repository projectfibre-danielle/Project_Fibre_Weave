import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Playful SVG illustration of a squirrel tangled in unraveling yarn threads
 * for the 404 Page Not Found view, strictly using active theme CSS variables.
 */
export default function TangledSquirrel404({ className = '' }) {
  return (
    <svg
      viewBox="0 0 360 216"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Illustration of a playful squirrel tangled in loops of yarn"
      className={cn('mx-auto w-full max-w-[320px] h-auto select-none', className)}
    >
      {/* Floor shadow */}
      <ellipse cx="180" cy="194" rx="134" ry="11" fill="hsl(var(--border) / 0.32)" />

      {/* Back looping yarn strands */}
      <path
        d="M36 176 C58 144, 96 150, 114 114 C128 84, 152 44, 184 52 C222 62, 232 108, 268 112 C302 116, 326 92, 336 116"
        stroke="hsl(var(--treadling-fill) / 0.72)"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M24 148 C58 176, 102 184, 134 156 C164 130, 146 68, 178 46 C206 26, 244 46, 238 82 C234 108, 206 130, 224 156 C244 184, 294 178, 328 158"
        stroke="hsl(var(--tieup-fill) / 0.85)"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* Left tipped yarn ball */}
      <g>
        <circle
          cx="74"
          cy="166"
          r="24"
          fill="hsl(var(--secondary))"
          stroke="hsl(var(--foreground))"
          strokeWidth="2.2"
        />
        <path
          d="M54 156 C66 150, 82 152, 94 160 M52 168 C68 164, 84 166, 96 174 M62 145 C74 156, 80 174, 78 188 M78 143 C68 156, 60 172, 62 186"
          stroke="hsl(var(--primary) / 0.6)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* Dropped boat shuttle caught in the foreground yarn */}
      <g transform="translate(278 168) rotate(-18)">
        <path
          d="M-24 0 C-14 -9, 14 -9, 24 0 C14 9, -14 9, -24 0 Z"
          fill="hsl(var(--primary))"
          stroke="hsl(var(--foreground))"
          strokeWidth="2"
        />
        <rect x="-8" y="-3.2" width="16" height="6.4" rx="3" fill="hsl(var(--secondary))" />
        <line x1="-6" y1="0" x2="6" y2="0" stroke="hsl(var(--tieup-fill))" strokeWidth="2.6" strokeLinecap="round" />
      </g>

      {/* === SQUIRREL === */}
      {/* Fluffy curled tail tangled in yarn */}
      <path
        d="M206 156 C244 152, 266 112, 250 74 C239 48, 208 46, 200 68 C194 86, 214 96, 216 116 C218 130, 208 140, 198 146 Z"
        fill="hsl(var(--primary))"
        stroke="hsl(var(--foreground))"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M236 74 C244 88, 240 112, 226 130"
        stroke="hsl(var(--primary-foreground) / 0.4)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Yarn loops wrapped around tail */}
      <path
        d="M214 102 C232 94, 258 98, 252 114 C246 126, 224 124, 212 116"
        stroke="hsl(var(--tieup-fill))"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M216 74 C236 62, 262 72, 248 92"
        stroke="hsl(var(--treadling-fill))"
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Hind feet */}
      <ellipse
        cx="154"
        cy="176"
        rx="14"
        ry="6.5"
        fill="hsl(var(--secondary))"
        stroke="hsl(var(--foreground))"
        strokeWidth="2.2"
      />
      <ellipse
        cx="198"
        cy="176"
        rx="14"
        ry="6.5"
        fill="hsl(var(--secondary))"
        stroke="hsl(var(--foreground))"
        strokeWidth="2.2"
      />

      {/* Seated torso */}
      <ellipse
        cx="176"
        cy="144"
        rx="28"
        ry="32"
        fill="hsl(var(--primary))"
        stroke="hsl(var(--foreground))"
        strokeWidth="2.4"
      />
      {/* Belly patch */}
      <ellipse cx="171" cy="147" rx="15" ry="22" fill="hsl(var(--secondary))" />

      {/* Ears with fluffy tufts */}
      <path
        d="M150 92 L144 62 L166 80 Z"
        fill="hsl(var(--primary))"
        stroke="hsl(var(--foreground))"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M148 84 L147 69 L159 80 Z"
        fill="hsl(var(--secondary))"
      />
      <path
        d="M188 90 L198 60 L204 88 Z"
        fill="hsl(var(--primary))"
        stroke="hsl(var(--foreground))"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M192 84 L196 68 L200 83 Z"
        fill="hsl(var(--secondary))"
      />

      {/* Squirrel head */}
      <ellipse
        cx="173"
        cy="100"
        rx="24"
        ry="21"
        fill="hsl(var(--primary))"
        stroke="hsl(var(--foreground))"
        strokeWidth="2.4"
      />
      {/* Cheeks */}
      <ellipse cx="157" cy="107" rx="8" ry="6.5" fill="hsl(var(--secondary) / 0.9)" />
      <ellipse cx="187" cy="107" rx="8" ry="6.5" fill="hsl(var(--secondary) / 0.9)" />

      {/* Playful startled / puzzled eyes looking down toward yarn tangle on nose */}
      <circle cx="163" cy="96" r="4.8" fill="hsl(var(--card))" stroke="hsl(var(--foreground))" strokeWidth="1.6" />
      <circle cx="164.6" cy="97.4" r="2.2" fill="hsl(var(--foreground))" />
      <circle cx="181" cy="96" r="4.8" fill="hsl(var(--card))" stroke="hsl(var(--foreground))" strokeWidth="1.6" />
      <circle cx="179.4" cy="97.4" r="2.2" fill="hsl(var(--foreground))" />

      {/* Little raised puzzled eyebrows */}
      <path d="M157 88 Q163 85 167 88" stroke="hsl(var(--foreground))" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M177 88 Q182 85 187 88" stroke="hsl(var(--foreground))" strokeWidth="1.8" strokeLinecap="round" />

      {/* Nose & tiny surprised mouth */}
      <ellipse cx="172" cy="104" rx="3.4" ry="2.4" fill="hsl(var(--foreground))" />
      <path d="M168 110 Q172 113 176 110" stroke="hsl(var(--foreground))" strokeWidth="1.8" strokeLinecap="round" />

      {/* Whiskers */}
      <line x1="143" y1="103" x2="155" y2="105" stroke="hsl(var(--foreground) / 0.7)" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="142" y1="109" x2="155" y2="108" stroke="hsl(var(--foreground) / 0.7)" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="189" y1="105" x2="201" y2="103" stroke="hsl(var(--foreground) / 0.7)" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="189" y1="108" x2="202" y2="109" stroke="hsl(var(--foreground) / 0.7)" strokeWidth="1.4" strokeLinecap="round" />

      {/* Yarn loop draped mischievously over ear & nose */}
      <path
        d="M144 64 C132 78, 138 114, 168 116 C192 118, 212 104, 218 82"
        stroke="hsl(var(--tieup-fill))"
        strokeWidth="3.4"
        strokeLinecap="round"
        fill="none"
      />

      {/* Foreground tangled loops across tummy & held by paws */}
      <path
        d="M84 146 C112 126, 136 144, 154 140 C172 136, 186 154, 204 142 C220 132, 238 144, 266 164"
        stroke="hsl(var(--primary))"
        strokeWidth="3.8"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M144 154 C156 166, 194 166, 206 150 C216 138, 194 128, 178 134 C162 140, 138 138, 144 154 Z"
        stroke="hsl(var(--treadling-fill))"
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Squirrel paws holding tangled yarn */}
      <path
        d="M150 130 C154 136, 160 140, 165 142"
        stroke="hsl(var(--foreground))"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M150 130 C154 136, 160 140, 165 142"
        stroke="hsl(var(--primary))"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="166" cy="143" r="4.5" fill="hsl(var(--secondary))" stroke="hsl(var(--foreground))" strokeWidth="1.8" />

      <path
        d="M198 130 C194 136, 188 140, 183 142"
        stroke="hsl(var(--foreground))"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M198 130 C194 136, 188 140, 183 142"
        stroke="hsl(var(--primary))"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="182" cy="143" r="4.5" fill="hsl(var(--secondary))" stroke="hsl(var(--foreground))" strokeWidth="1.8" />

      {/* Right loose curly yarn tail with playful "?" swirl */}
      <path
        d="M276 128 C276 118, 288 116, 290 124 C292 132, 280 135, 281 143"
        stroke="hsl(var(--primary))"
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="281" cy="150" r="2" fill="hsl(var(--primary))" />
    </svg>
  );
}
