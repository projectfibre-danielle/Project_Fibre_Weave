import React from 'react';
import { cn } from '@/lib/utils';

const SIZES = {
  sm: { width: 148, height: 96 },
  md: { width: 210, height: 136 },
  lg: { width: 268, height: 174 },
};

const WARP_X = [48, 56, 64, 72, 80, 88, 96, 104, 112, 120, 128, 136, 144, 152, 160];

/**
 * Animated SVG of a squirrel weaving at a multi-shaft loom (front-3/4 view):
 * - 4 horizontal shaft frames with vertical heddles lifting & lowering in alternating pairs
 * - Vertical warp threads opening into a clear horizontal warp shed above the fell line
 * - Boat shuttle (rotated 180°) gliding horizontally left-to-right and back parallel to the fell
 * - Horizontal beater/reed gently beating down to the fell line between passes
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
        <ellipse cx="132" cy="154" rx="112" ry="7" fill="hsl(var(--border) / 0.35)" />

        {/* === MULTI-SHAFT LOOM FRAME (front-3/4 view) === */}
        {/* Left & right castle uprights */}
        <rect x="28" y="16" width="7" height="134" rx="2.5" fill="hsl(var(--foreground) / 0.88)" />
        <rect x="170" y="16" width="7" height="134" rx="2.5" fill="hsl(var(--foreground) / 0.88)" />

        {/* Top castle cap beam */}
        <rect x="22" y="12" width="161" height="8" rx="3" fill="hsl(var(--primary))" />

        {/* Lower stretcher rail & 4 floor treadles */}
        <rect x="28" y="133" width="149" height="6" rx="2" fill="hsl(var(--foreground) / 0.74)" />
        <line x1="74" y1="139" x2="70" y2="149" stroke="hsl(var(--foreground))" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="92" y1="139" x2="90" y2="149" stroke="hsl(var(--primary))" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="110" y1="139" x2="112" y2="149" stroke="hsl(var(--foreground))" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="128" y1="139" x2="132" y2="149" stroke="hsl(var(--treadling-fill))" strokeWidth="3.2" strokeLinecap="round" />

        {/* Back warp beam & pulley cords */}
        <rect
          x="38"
          y="24"
          width="129"
          height="5"
          rx="2"
          fill="hsl(var(--secondary))"
          stroke="hsl(var(--foreground))"
          strokeWidth="1.4"
        />
        <line x1="56" y1="20" x2="56" y2="34" stroke="hsl(var(--muted-foreground))" strokeWidth="1.4" />
        <line x1="149" y1="20" x2="149" y2="34" stroke="hsl(var(--muted-foreground))" strokeWidth="1.4" />

        {/* === VERTICAL WARP SHEET (spanning full weaving width) === */}
        {WARP_X.map((x, idx) => (
          <line
            key={x}
            x1={x}
            y1="29"
            x2={x}
            y2="108"
            stroke={idx % 2 === 0 ? 'hsl(var(--primary) / 0.78)' : 'hsl(var(--tieup-fill) / 0.72)'}
            strokeWidth="1.6"
          />
        ))}

        {/* === 4 HORIZONTAL SHAFT / HEDDLE FRAMES === */}
        {/* Odd pair: Shafts 1 & 3 */}
        <g className="loom-shaft-odd">
          {/* Shaft 3 (back) */}
          <rect
            x="38"
            y="34"
            width="129"
            height="20"
            rx="2"
            fill="hsl(var(--card) / 0.25)"
            stroke="hsl(var(--primary))"
            strokeWidth="2"
          />
          {[48, 64, 80, 96, 112, 128, 144, 160].map((hx) => (
            <g key={`s3-${hx}`}>
              <line x1={hx} y1="35" x2={hx} y2="53" stroke="hsl(var(--muted-foreground) / 0.75)" strokeWidth="1" />
              <circle cx={hx} cy="44" r="1.7" fill="hsl(var(--primary))" />
            </g>
          ))}

          {/* Shaft 1 (front) */}
          <rect
            x="40"
            y="50"
            width="125"
            height="20"
            rx="2"
            fill="hsl(var(--card) / 0.28)"
            stroke="hsl(var(--primary))"
            strokeWidth="2"
          />
          {[52, 68, 84, 100, 116, 132, 148].map((hx) => (
            <g key={`s1-${hx}`}>
              <line x1={hx} y1="51" x2={hx} y2="69" stroke="hsl(var(--muted-foreground) / 0.8)" strokeWidth="1" />
              <circle cx={hx} cy="60" r="1.7" fill="hsl(var(--tieup-fill))" />
            </g>
          ))}
        </g>

        {/* Even pair: Shafts 2 & 4 */}
        <g className="loom-shaft-even">
          {/* Shaft 4 (back) */}
          <rect
            x="42"
            y="42"
            width="121"
            height="20"
            rx="2"
            fill="hsl(var(--card) / 0.22)"
            stroke="hsl(var(--treadling-fill))"
            strokeWidth="2"
          />
          {[56, 72, 88, 104, 120, 136, 152].map((hx) => (
            <g key={`s4-${hx}`}>
              <line x1={hx} y1="43" x2={hx} y2="61" stroke="hsl(var(--muted-foreground) / 0.75)" strokeWidth="1" />
              <circle cx={hx} cy="52" r="1.7" fill="hsl(var(--treadling-fill))" />
            </g>
          ))}

          {/* Shaft 2 (front) */}
          <rect
            x="44"
            y="58"
            width="117"
            height="20"
            rx="2"
            fill="hsl(var(--card) / 0.28)"
            stroke="hsl(var(--treadling-fill))"
            strokeWidth="2"
          />
          {[60, 76, 92, 108, 124, 140, 156].map((hx) => (
            <g key={`s2-${hx}`}>
              <line x1={hx} y1="59" x2={hx} y2="77" stroke="hsl(var(--muted-foreground) / 0.8)" strokeWidth="1" />
              <circle cx={hx} cy="68" r="1.7" fill="hsl(var(--primary))" />
            </g>
          ))}
        </g>

        {/* === OPEN HORIZONTAL WARP SHED BAND (above horizontal fell line y=108) === */}
        <g className="loom-shed-upper">
          <rect x="46" y="88" width="116" height="17" rx="3" fill="hsl(var(--card) / 0.72)" />
          {/* Upper & lower shed opening lines parallel to the fell */}
          <line x1="46" y1="88" x2="162" y2="88" stroke="hsl(var(--primary) / 0.55)" strokeWidth="1.4" strokeDasharray="3 3" />
          <line x1="46" y1="105" x2="162" y2="105" stroke="hsl(var(--foreground) / 0.35)" strokeWidth="1.2" />
        </g>

        {/* === HORIZONTAL BEATER / REED (beats vertically toward the horizontal fell line) === */}
        <g className="loom-beater">
          <rect x="36" y="79" width="133" height="4.5" rx="2" fill="hsl(var(--foreground))" />
          <rect
            x="43"
            y="83.5"
            width="119"
            height="6"
            rx="1.5"
            fill="hsl(var(--card))"
            stroke="hsl(var(--primary))"
            strokeWidth="1.5"
          />
          {[50, 62, 74, 86, 98, 110, 122, 134, 146, 156].map((rx) => (
            <line key={`reed-${rx}`} x1={rx} y1="84.5" x2={rx} y2="88.5" stroke="hsl(var(--muted-foreground))" strokeWidth="1.1" />
          ))}
        </g>

        {/* === BOAT SHUTTLE (rotated 180°, gliding horizontally parallel to the fell & warp shed) === */}
        <g transform="translate(104 97)">
          <g className="loom-shuttle">
            <g transform="rotate(180)">
              {/* Trailing weft thread streaming behind the shuttle */}
              <path
                d="M -18 0 Q -26 4 -34 0"
                stroke="hsl(var(--tieup-fill))"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
              />
              {/* Asymmetric boat shuttle silhouette */}
              <path
                d="M -19 0 C -12 -6.5, 11 -6.5, 19 0 C 11 6.5, -12 6.5, -19 0 Z"
                fill="hsl(var(--primary))"
                stroke="hsl(var(--foreground))"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              {/* Shuttle weft-exit eye & bobbin slot */}
              <rect x="-8" y="-2.5" width="14" height="5" rx="2.5" fill="hsl(var(--secondary))" />
              <line x1="-6" y1="0" x2="4" y2="0" stroke="hsl(var(--tieup-fill))" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="-11.5" cy="0" r="1.3" fill="hsl(var(--tieup-fill))" />
            </g>
          </g>
        </g>

        {/* === HORIZONTAL FELL LINE, WOVEN CLOTH & FRONT BREAST/CLOTH BEAM === */}
        <rect
          x="45"
          y="108"
          width="115"
          height="9"
          rx="1.5"
          fill="hsl(var(--secondary))"
          stroke="hsl(var(--primary))"
          strokeWidth="1.5"
        />
        {/* Woven weft picks & fell line texture */}
        <line x1="47" y1="111" x2="158" y2="111" stroke="hsl(var(--tieup-fill))" strokeWidth="1.5" />
        <line x1="47" y1="114" x2="158" y2="114" stroke="hsl(var(--primary) / 0.8)" strokeWidth="1.4" />
        {[52, 64, 76, 88, 100, 112, 124, 136, 148].map((wx) => (
          <line key={`cloth-${wx}`} x1={wx} y1="108.5" x2={wx} y2="116.5" stroke="hsl(var(--primary) / 0.55)" strokeWidth="1.2" />
        ))}

        {/* Front breast beam */}
        <rect x="28" y="116" width="149" height="7" rx="2.5" fill="hsl(var(--foreground) / 0.88)" />
        {/* Cloth beam roll underneath breast beam */}
        <rect
          x="42"
          y="123"
          width="121"
          height="8"
          rx="3.5"
          fill="hsl(var(--secondary))"
          stroke="hsl(var(--foreground))"
          strokeWidth="1.5"
        />

        {/* === LOOM BENCH === */}
        <rect x="186" y="120" width="44" height="6" rx="2.5" fill="hsl(var(--foreground) / 0.85)" />
        <rect x="192" y="126" width="6" height="24" rx="2" fill="hsl(var(--foreground) / 0.75)" />
        <rect x="218" y="126" width="6" height="24" rx="2" fill="hsl(var(--foreground) / 0.75)" />

        {/* === SQUIRREL WEAVER === */}
        {/* Fluffy curled tail */}
        <g className="loom-squirrel-tail">
          <path
            d="M216 116 C238 114, 248 86, 238 64 C232 52, 216 54, 215 67 C214 77, 226 80, 224 91 C222 100, 214 105, 208 108 Z"
            fill="hsl(var(--primary))"
            stroke="hsl(var(--foreground))"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M231 68 C236 75, 234 90, 226 100"
            stroke="hsl(var(--primary-foreground) / 0.45)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        {/* Squirrel seated body */}
        <ellipse
          cx="206"
          cy="106"
          rx="13"
          ry="16"
          fill="hsl(var(--primary))"
          stroke="hsl(var(--foreground))"
          strokeWidth="2"
        />
        {/* Lighter belly patch */}
        <ellipse cx="200" cy="108" rx="6.5" ry="10.5" fill="hsl(var(--secondary))" />

        {/* Squirrel head & tufted ears */}
        <g className="loom-squirrel-head">
          {/* Back ear */}
          <path
            d="M206 74 L211 60 L217 72 Z"
            fill="hsl(var(--primary))"
            stroke="hsl(var(--foreground))"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Front ear */}
          <path
            d="M198 76 L201 60 L208 72 Z"
            fill="hsl(var(--primary))"
            stroke="hsl(var(--foreground))"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Head */}
          <circle
            cx="200"
            cy="82"
            r="11.5"
            fill="hsl(var(--primary))"
            stroke="hsl(var(--foreground))"
            strokeWidth="2"
          />
          {/* Cheek */}
          <circle cx="195" cy="85" r="4.5" fill="hsl(var(--secondary) / 0.85)" />
          {/* Eye */}
          <circle cx="196" cy="80" r="2.1" fill="hsl(var(--foreground))" />
          <circle cx="195.3" cy="79.3" r="0.7" fill="hsl(var(--card))" />
          {/* Nose */}
          <circle cx="189" cy="83" r="1.9" fill="hsl(var(--foreground))" />
        </g>

        {/* Squirrel paws throwing & catching the shuttle horizontally across the shed */}
        <g className="loom-squirrel-paws">
          <path
            d="M196 100 C186 98, 178 97, 168 97"
            stroke="hsl(var(--foreground))"
            strokeWidth="7.6"
            strokeLinecap="round"
          />
          <path
            d="M196 100 C186 98, 178 97, 168 97"
            stroke="hsl(var(--primary))"
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          <circle cx="166" cy="97" r="3.4" fill="hsl(var(--secondary))" stroke="hsl(var(--foreground))" strokeWidth="1.6" />
        </g>

        {/* Foot resting by treadle bench */}
        <ellipse
          cx="188"
          cy="120"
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
