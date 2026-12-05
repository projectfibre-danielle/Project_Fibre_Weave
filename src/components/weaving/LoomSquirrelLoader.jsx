import React from 'react';
import { cn } from '@/lib/utils';

const SIZES = {
  sm: { width: 148, height: 96 },
  md: { width: 210, height: 136 },
  lg: { width: 268, height: 174 },
};

/**
 * Animated SVG of a squirrel weaving at a multi-shaft loom:
 * - 4 shafts with heddles lifting & lowering in alternating pairs
 * - Open warp shed changing as the shafts cross
 * - Boat shuttle passing left-to-right and back through the shed
 * - Beater rocking softly against the woven cloth
 * - Squirrel working at the loom, styled strictly with theme CSS variables
 */
export default function LoomSquirrelLoader({
  label = 'Loading...',
  subtitle = '',
  size = 'md',
  className = '',
}) {
  const dims = SIZES[size] || SIZES.md;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('flex flex-col items-center justify-center gap-2.5 text-center', className)}
    >
      <svg
        width={dims.width}
        height={dims.height}
        viewBox="0 0 260 168"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="overflow-visible select-none"
      >
        {/* Subtle studio floor shadow */}
        <ellipse cx="132" cy="152" rx="108" ry="8" fill="hsl(var(--border) / 0.35)" />

        {/* === MULTI-SHAFT LOOM FRAME === */}
        {/* Back upright & warp beam */}
        <rect x="28" y="24" width="8" height="124" rx="2.5" fill="hsl(var(--foreground) / 0.85)" />
        <circle cx="32" cy="100" r="11" fill="hsl(var(--secondary))" stroke="hsl(var(--foreground))" strokeWidth="2" />
        <circle cx="32" cy="100" r="4" fill="hsl(var(--primary))" />

        {/* Castle uprights (mid-loom frame holding the 4 shafts) */}
        <rect x="76" y="14" width="7" height="134" rx="2" fill="hsl(var(--foreground) / 0.85)" />
        <rect x="130" y="14" width="7" height="134" rx="2" fill="hsl(var(--foreground) / 0.85)" />
        {/* Castle top beam */}
        <rect x="72" y="12" width="69" height="8" rx="3" fill="hsl(var(--primary))" />

        {/* Front upright & cloth beam */}
        <rect x="164" y="42" width="8" height="106" rx="2.5" fill="hsl(var(--foreground) / 0.85)" />
        {/* Side stretcher rails */}
        <rect x="32" y="122" width="136" height="6" rx="2" fill="hsl(var(--foreground) / 0.72)" />
        <rect x="32" y="64" width="136" height="5" rx="2" fill="hsl(var(--foreground) / 0.55)" />

        {/* Loom pulley cords */}
        <line x1="90" y1="20" x2="90" y2="42" stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" />
        <line x1="122" y1="20" x2="122" y2="42" stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" />

        {/* === WARP THREADS & DYNAMIC SHED === */}
        {/* Back warp sheet from warp beam into shafts */}
        <line x1="34" y1="92" x2="86" y2="80" stroke="hsl(var(--primary) / 0.65)" strokeWidth="1.6" />
        <line x1="34" y1="96" x2="86" y2="88" stroke="hsl(var(--tieup-fill) / 0.7)" strokeWidth="1.6" />
        <line x1="34" y1="100" x2="86" y2="96" stroke="hsl(var(--primary) / 0.65)" strokeWidth="1.6" />

        {/* Shed opening between castle (x=126) and fell line (x=158) */}
        <g className="loom-shed-upper">
          {/* Upper warp plane */}
          <line x1="88" y1="74" x2="158" y2="88" stroke="hsl(var(--primary))" strokeWidth="2" strokeLinecap="round" />
          <line x1="96" y1="76" x2="158" y2="88" stroke="hsl(var(--tieup-fill))" strokeWidth="1.5" strokeLinecap="round" />
          {/* Lower warp plane */}
          <line x1="88" y1="102" x2="158" y2="88" stroke="hsl(var(--foreground) / 0.75)" strokeWidth="2" strokeLinecap="round" />
          <line x1="96" y1="100" x2="158" y2="88" stroke="hsl(var(--treadling-fill) / 0.85)" strokeWidth="1.5" strokeLinecap="round" />
        </g>

        {/* === 4 ANIMATED SHAFTS / HEDDLE FRAMES === */}
        {/* Shafts 1 & 3 (odd pair) */}
        <g className="loom-shaft-odd">
          {/* Shaft 1 */}
          <rect x="85" y="46" width="8" height="62" rx="1.5" fill="hsl(var(--card))" stroke="hsl(var(--primary))" strokeWidth="2" />
          <line x1="89" y1="50" x2="89" y2="104" stroke="hsl(var(--muted-foreground))" strokeWidth="1.2" />
          <circle cx="89" cy="75" r="2.3" fill="hsl(var(--primary))" />

          {/* Shaft 3 */}
          <rect x="107" y="46" width="8" height="62" rx="1.5" fill="hsl(var(--card))" stroke="hsl(var(--primary))" strokeWidth="2" />
          <line x1="111" y1="50" x2="111" y2="104" stroke="hsl(var(--muted-foreground))" strokeWidth="1.2" />
          <circle cx="111" cy="77" r="2.3" fill="hsl(var(--tieup-fill))" />
        </g>

        {/* Shafts 2 & 4 (even pair) */}
        <g className="loom-shaft-even">
          {/* Shaft 2 */}
          <rect x="96" y="46" width="8" height="62" rx="1.5" fill="hsl(var(--card))" stroke="hsl(var(--treadling-fill))" strokeWidth="2" />
          <line x1="100" y1="50" x2="100" y2="104" stroke="hsl(var(--muted-foreground))" strokeWidth="1.2" />
          <circle cx="100" cy="86" r="2.3" fill="hsl(var(--treadling-fill))" />

          {/* Shaft 4 */}
          <rect x="118" y="46" width="8" height="62" rx="1.5" fill="hsl(var(--card))" stroke="hsl(var(--treadling-fill))" strokeWidth="2" />
          <line x1="122" y1="50" x2="122" y2="104" stroke="hsl(var(--muted-foreground))" strokeWidth="1.2" />
          <circle cx="122" cy="88" r="2.3" fill="hsl(var(--primary))" />
        </g>

        {/* === BEATER / REED === */}
        <g className="loom-beater">
          <rect x="143" y="54" width="6" height="58" rx="2" fill="hsl(var(--foreground))" />
          <rect x="139" y="74" width="14" height="24" rx="2" fill="hsl(var(--card))" stroke="hsl(var(--primary))" strokeWidth="1.8" />
          <line x1="143" y1="77" x2="143" y2="95" stroke="hsl(var(--muted-foreground))" strokeWidth="1.2" />
          <line x1="146" y1="77" x2="146" y2="95" stroke="hsl(var(--muted-foreground))" strokeWidth="1.2" />
          <line x1="149" y1="77" x2="149" y2="95" stroke="hsl(var(--muted-foreground))" strokeWidth="1.2" />
        </g>

        {/* === BOAT SHUTTLE PASSING THROUGH THE SHED === */}
        <g className="loom-shuttle">
          {/* Trailing weft thread */}
          <path
            d="M114 88 Q 134 92 156 88"
            stroke="hsl(var(--tieup-fill))"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
          {/* Shuttle boat */}
          <path
            d="M118 88 C124 81, 144 81, 150 88 C144 95, 124 95, 118 88 Z"
            fill="hsl(var(--primary))"
            stroke="hsl(var(--foreground))"
            strokeWidth="1.6"
          />
          {/* Bobbin window inside shuttle */}
          <rect x="128" y="85.5" width="12" height="5" rx="2.5" fill="hsl(var(--secondary))" />
          <line x1="130" y1="88" x2="138" y2="88" stroke="hsl(var(--tieup-fill))" strokeWidth="2.2" strokeLinecap="round" />
        </g>

        {/* === WOVEN CLOTH BAND ON FRONT BEAM === */}
        <rect x="157" y="83" width="18" height="10" rx="2" fill="hsl(var(--secondary))" stroke="hsl(var(--primary))" strokeWidth="1.6" />
        <line x1="160" y1="85" x2="160" y2="91" stroke="hsl(var(--primary))" strokeWidth="1.5" />
        <line x1="164" y1="85" x2="164" y2="91" stroke="hsl(var(--tieup-fill))" strokeWidth="1.5" />
        <line x1="168" y1="85" x2="168" y2="91" stroke="hsl(var(--primary))" strokeWidth="1.5" />
        <line x1="172" y1="85" x2="172" y2="91" stroke="hsl(var(--tieup-fill))" strokeWidth="1.5" />
        {/* Cloth beam roll */}
        <circle cx="168" cy="100" r="8" fill="hsl(var(--secondary))" stroke="hsl(var(--foreground))" strokeWidth="1.8" />

        {/* === LOOM BENCH === */}
        <rect x="184" y="118" width="44" height="6" rx="2.5" fill="hsl(var(--foreground) / 0.85)" />
        <rect x="190" y="124" width="6" height="24" rx="2" fill="hsl(var(--foreground) / 0.75)" />
        <rect x="216" y="124" width="6" height="24" rx="2" fill="hsl(var(--foreground) / 0.75)" />

        {/* === SQUIRREL WEAVER === */}
        {/* Fluffy curled tail */}
        <g className="loom-squirrel-tail">
          <path
            d="M214 114 C236 112, 246 84, 236 62 C230 50, 214 52, 213 65 C212 75, 224 78, 222 89 C220 98, 212 103, 206 106 Z"
            fill="hsl(var(--primary))"
            stroke="hsl(var(--foreground))"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M229 66 C234 73, 232 88, 224 98"
            stroke="hsl(var(--primary-foreground) / 0.45)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        {/* Squirrel seated body */}
        <ellipse
          cx="204"
          cy="104"
          rx="13"
          ry="16"
          fill="hsl(var(--primary))"
          stroke="hsl(var(--foreground))"
          strokeWidth="2"
        />
        {/* Lighter belly patch */}
        <ellipse cx="198" cy="106" rx="6.5" ry="10.5" fill="hsl(var(--secondary))" />

        {/* Squirrel head & tufted ears */}
        <g className="loom-squirrel-head">
          {/* Back ear */}
          <path
            d="M204 72 L209 58 L215 70 Z"
            fill="hsl(var(--primary))"
            stroke="hsl(var(--foreground))"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Front ear */}
          <path
            d="M196 74 L199 58 L206 70 Z"
            fill="hsl(var(--primary))"
            stroke="hsl(var(--foreground))"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Head */}
          <circle
            cx="198"
            cy="80"
            r="11.5"
            fill="hsl(var(--primary))"
            stroke="hsl(var(--foreground))"
            strokeWidth="2"
          />
          {/* Cheek */}
          <circle cx="193" cy="83" r="4.5" fill="hsl(var(--secondary) / 0.85)" />
          {/* Eye */}
          <circle cx="194" cy="78" r="2.1" fill="hsl(var(--foreground))" />
          <circle cx="193.3" cy="77.3" r="0.7" fill="hsl(var(--card))" />
          {/* Nose */}
          <circle cx="187" cy="81" r="1.9" fill="hsl(var(--foreground))" />
        </g>

        {/* Squirrel paws working the beater & shuttle */}
        <g className="loom-squirrel-paws">
          <path
            d="M194 98 C184 96, 174 92, 162 90"
            stroke="hsl(var(--foreground))"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M194 98 C184 96, 174 92, 162 90"
            stroke="hsl(var(--primary))"
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          <circle cx="161" cy="90" r="3.4" fill="hsl(var(--secondary))" stroke="hsl(var(--foreground))" strokeWidth="1.6" />
        </g>

        {/* Foot resting on treadle lever */}
        <ellipse
          cx="188"
          cy="118"
          rx="6"
          ry="3.2"
          fill="hsl(var(--secondary))"
          stroke="hsl(var(--foreground))"
          strokeWidth="1.6"
        />
      </svg>

      {label ? (
        <p className="font-heading text-sm font-semibold text-foreground">{label}</p>
      ) : null}
      {subtitle ? (
        <p className="font-body text-xs text-muted-foreground">{subtitle}</p>
      ) : null}
    </div>
  );
}
