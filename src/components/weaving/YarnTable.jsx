import React from 'react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  CONSTRUCTIONS,
  FIBERS,
  METERS_PER_YARD,
  formatMeters,
  splitSubUnits,
  stashGramsNeeded,
  stashMetersPerGram,
  stashYardsPerGram,
} from '@/lib/projectMath';
import { normalizeYarnColor } from '@/lib/yarnEffects';

function Amount({
  label,
  highlightPrefix = null,
  amount,
  baseLength,
  units = 'in',
  grams,
  showGrams = false,
  emphasis = false,
  highlight = false,
}) {
  const isMetric = units === 'cm';
  const formattedAmount = amount
    ? isMetric
      ? `≈ ${formatMeters(amount)} m`
      : `≈ ${Math.round(amount).toLocaleString()} yd`
    : 'add sizes & sett';
  const sub = baseLength ? splitSubUnits(baseLength, units) : null;
  const highlighted = Boolean(highlight && amount);

  return (
    <div
      className={`rounded-lg px-2 py-1 tabular-nums ${
        emphasis
          ? 'bg-primary/15 ring-1 ring-primary/35'
          : highlighted
            ? 'bg-primary/10 ring-1 ring-primary/25'
            : 'bg-card/60'
      }`}
    >
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
        {highlightPrefix ? (
          <>
            <strong className={highlighted || emphasis ? 'font-bold text-primary' : 'font-semibold text-foreground'}>
              {highlightPrefix}
            </strong>{' '}
            {label}
          </>
        ) : (
          label
        )}
      </p>
      <p className="font-body text-sm font-semibold text-foreground">
        {showGrams && grams ? `≈ ${Math.round(grams).toLocaleString()} g` : '—'}
      </p>
      <p
        className={`font-body text-sm ${
          amount
            ? highlighted || emphasis
              ? 'font-bold text-foreground'
              : 'font-semibold text-foreground'
            : 'font-semibold text-muted-foreground'
        }`}
      >
        {formattedAmount}
      </p>
      {sub && sub.totalBase > 0 ? (
        <p className="text-[10px] leading-tight text-muted-foreground">
          {sub.totalBase.toLocaleString()} {isMetric ? 'cm' : 'in'} ({sub.major.toLocaleString()} {isMetric ? 'm' : 'yd'} {sub.minor} {isMetric ? 'cm' : 'in'})
        </p>
      ) : null}
    </div>
  );
}

// One row per color in the draft, with the yarn the weaver chose for it.
export default function YarnTable({
  rows = [],
  details = [],
  stash = [],
  usingStashPalette = false,
  units = 'in',
  onChange,
}) {
  const isMetric = units === 'cm';

  if (!rows.length) {
    return (
      <p className="text-xs text-muted-foreground">
        Add warp or weft colors to the draft and each one will appear here.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {rows.map((row) => {
        const targetColor = normalizeYarnColor(row.color);
        const detail = details.find((item) => normalizeYarnColor(item.color) === targetColor) || {};
        const stashItem = detail.stash_id ? stash.find((item) => item.id === detail.stash_id) : null;
        const stashRatioSource = stashItem || (detail.stash_id ? detail : null);
        const yardsPerGram = stashYardsPerGram(stashRatioSource);
        const metersPerGram = stashMetersPerGram(stashRatioSource);
        const hasStashGrams = Boolean(yardsPerGram);

        const matchingStash = stash.filter(
          (item) => normalizeYarnColor(item.color_hex) === targetColor
        );
        const isLinkedToDifferentColor = Boolean(
          detail.stash_id &&
          stashItem &&
          !matchingStash.some((item) => item.id === detail.stash_id)
        );
        const filterToColor =
          !isLinkedToDifferentColor &&
          matchingStash.length > 0 &&
          (usingStashPalette ||
            matchingStash.length > 1 ||
            matchingStash.some((item) => item.id === detail.stash_id));
        const dropdownStash = filterToColor ? matchingStash : stash;

        // The whole need for this color, checked against this one stash entry.
        const needYards = row.yards || 0;
        const totalYards = (row.warpYards || 0) + (row.weftYards || 0);
        const needMeters = row.meters || 0;
        const totalMeters = row.meters || 0;
        const warpGrams = stashGramsNeeded(row.warpYards, stashRatioSource);
        const weftGrams = stashGramsNeeded(row.weftYards, stashRatioSource);
        const needGrams = stashGramsNeeded(totalYards, stashRatioSource) || 0;
        const gramsShort = stashItem?.grams && hasStashGrams ? Math.round(needGrams - stashItem.grams) : 0;
        const stashMeters = stashItem?.yards ? stashItem.yards * METERS_PER_YARD : 0;
        const yardsShort = !isMetric && stashItem?.yards ? Math.round(needYards - stashItem.yards) : 0;
        const metersShort = isMetric && stashItem?.yards ? Math.max(0, Math.round((needMeters - stashMeters) * 100) / 100) : 0;
        const lengthShort = isMetric ? metersShort > 0 : yardsShort > 0;
        const short = gramsShort > 0 || lengthShort;

        const pickStash = (value) => {
          if (value === 'none') {
            onChange(row.color, 'stash_id', '');
            onChange(row.color, 'stash_grams', '');
            onChange(row.color, 'stash_yards', '');
            onChange(row.color, 'stash_opt_out', true);
            return;
          }
          const item = stash.find((entry) => entry.id === value);
          if (!item) return;
          onChange(row.color, 'stash_opt_out', false);
          onChange(row.color, 'stash_id', item.id);
          onChange(row.color, 'stash_grams', item.grams ?? '');
          onChange(row.color, 'stash_yards', item.yards ?? '');
          onChange(row.color, 'name', item.name || '');
          onChange(row.color, 'wpi', item.wpi || '');
          onChange(row.color, 'fiber', item.fiber || '');
          onChange(row.color, 'construction', item.construction || '');
        };

        return (
          <div key={row.color} className="rounded-xl border border-border bg-muted/20 p-2">
            <div className="flex items-center gap-2">
              <span
                className="h-4 w-4 shrink-0 rounded border border-border"
                style={{ background: row.color }}
              />
              <span className="shrink-0 rounded-md bg-secondary px-2 py-0.5 text-[10px] font-body font-semibold uppercase tracking-wide text-secondary-foreground">
                {row.usage}
              </span>
              <Input
                value={detail.name || ''}
                onChange={(event) => onChange(row.color, 'name', event.target.value)}
                placeholder="Yarn name"
                className="h-8 rounded-lg text-sm"
              />
            </div>

            {stash.length > 0 && (
              <div className="mt-1.5 space-y-1">
                <div className="flex items-center gap-1.5">
                  <Select value={detail.stash_id || 'none'} onValueChange={pickStash}>
                    <SelectTrigger className="h-8 flex-1 rounded-lg text-sm">
                      <SelectValue placeholder="Choose yarn from stash" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Not from my stash</SelectItem>
                      {dropdownStash.map((item) => {
                        const lengthText = item.yards
                          ? isMetric
                            ? ` (${formatMeters(item.yards * METERS_PER_YARD)} m`
                            : ` (${Math.round(item.yards).toLocaleString()} yd`
                          : '';
                        return (
                          <SelectItem key={item.id} value={item.id}>
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="inline-block h-3 w-3 shrink-0 rounded-sm border border-border"
                                style={{ background: item.color_hex || '#e8b4c8' }}
                              />
                              <span>
                                {item.name}
                                {item.color_name ? ` · ${item.color_name}` : ''}
                                {lengthText}
                                {item.yards && item.grams ? ` / ${Math.round(item.grams)} g)` : item.yards ? ')' : ''}
                              </span>
                            </span>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
                {filterToColor && matchingStash.length > 1 && (
                  <p className="text-[11px] font-body text-primary">
                    {matchingStash.length} stash yarns match this color — pick one above.
                  </p>
                )}
              </div>
            )}

            <div className="mt-1.5 flex flex-wrap items-end gap-1.5">
              <label className="flex flex-col gap-0.5">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">WPI</span>
                <Input
                  value={detail.wpi || ''}
                  onChange={(event) => onChange(row.color, 'wpi', event.target.value)}
                  inputMode="numeric"
                  placeholder="40"
                  className="h-8 w-16 rounded-lg text-sm tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-0.5">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Fiber</span>
                <Select
                  value={detail.fiber || undefined}
                  onValueChange={(value) => onChange(row.color, 'fiber', value)}
                >
                  <SelectTrigger className="h-8 w-24 rounded-lg text-sm">
                    <SelectValue placeholder="Fiber" />
                  </SelectTrigger>
                  <SelectContent>
                    {FIBERS.map((fiber) => (
                      <SelectItem key={fiber} value={fiber}>{fiber}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="flex flex-col gap-0.5">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Ply</span>
                <Select
                  value={detail.construction || undefined}
                  onValueChange={(value) => onChange(row.color, 'construction', value)}
                >
                  <SelectTrigger className="h-8 w-24 rounded-lg text-sm">
                    <SelectValue placeholder="Ply" />
                  </SelectTrigger>
                  <SelectContent>
                    {CONSTRUCTIONS.map((construction) => (
                      <SelectItem key={construction} value={construction}>{construction}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              {yardsPerGram ? (
                <div className="ml-auto text-right tabular-nums pb-1">
                  <p className="text-[10px] text-muted-foreground">
                    {isMetric
                      ? `${metersPerGram.toFixed(2)} m/g (stash)`
                      : `${yardsPerGram.toFixed(2)} yd/g (stash)`}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              <Amount
                highlightPrefix="Warp"
                label="needed"
                amount={isMetric ? row.warpMeters : row.warpYards}
                baseLength={isMetric ? row.warpCm : row.warpInches}
                units={units}
                grams={warpGrams}
                showGrams={hasStashGrams}
                highlight
              />
              <Amount
                highlightPrefix="Weft"
                label="needed"
                amount={isMetric ? row.weftMeters : row.weftYards}
                baseLength={isMetric ? row.weftCm : row.weftInches}
                units={units}
                grams={weftGrams}
                showGrams={hasStashGrams}
                highlight
              />
              <Amount
                label="Total needed"
                amount={isMetric ? totalMeters : totalYards}
                baseLength={isMetric ? row.cm : row.inches}
                units={units}
                grams={needGrams}
                showGrams={hasStashGrams}
                emphasis
              />
            </div>

            {stashItem && (
              <p className="mt-1.5 text-[11px] tabular-nums text-muted-foreground">
                In your stash
                {stashItem.color_name ? ` (${stashItem.color_name})` : ''}:
                {stashItem.grams ? ` ${Math.round(stashItem.grams)} g` : ''}
                {stashItem.grams && stashItem.yards ? ' ·' : ''}
                {stashItem.yards
                  ? isMetric
                    ? ` ${formatMeters(stashMeters)} m`
                    : ` ${Math.round(stashItem.yards).toLocaleString()} yd`
                  : ''}
              </p>
            )}

            {short && (
              <p className="mt-1 rounded-lg bg-destructive/10 px-2 py-1 text-[11px] font-body font-semibold tabular-nums leading-snug text-destructive">
                Not enough in your stash:
                {gramsShort > 0 ? ` you need ≈ ${gramsShort} g more` : ''}
                {gramsShort > 0 && lengthShort ? ' and' : ''}
                {lengthShort
                  ? isMetric
                    ? ` ≈ ${formatMeters(metersShort)} m more`
                    : ` ≈ ${yardsShort.toLocaleString()} yd more`
                  : ''}.
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
