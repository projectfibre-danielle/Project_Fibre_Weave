import React, { memo, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { RotateCcw } from 'lucide-react';

const STORAGE_PREFIX = 'pfw:heddles-on-shaft:';

function readStoredCounts(draftId, isTryMode) {
  if (isTryMode || !draftId || typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${draftId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStoredCounts(draftId, isTryMode, counts) {
  if (isTryMode || !draftId || typeof window === 'undefined') return;
  try {
    const hasValues = Object.values(counts || {}).some((v) => String(v ?? '').trim() !== '');
    if (!hasValues) {
      window.localStorage.removeItem(`${STORAGE_PREFIX}${draftId}`);
    } else {
      window.localStorage.setItem(`${STORAGE_PREFIX}${draftId}`, JSON.stringify(counts));
    }
  } catch {
    // Ignore storage restrictions
  }
}

function formatSignedRepeatDelta(value) {
  if (value > 0) return `+${value.toLocaleString()}`;
  if (value < 0) return `-${Math.abs(value).toLocaleString()}`;
  return '0';
}

function formatNeededDelta(delta) {
  if (delta > 0) return `+${delta.toLocaleString()} to add`;
  if (delta < 0) return `-${Math.abs(delta).toLocaleString()} to remove`;
  return '0 (exact)';
}

const HeddlesPerShaft = memo(function HeddlesPerShaft({
  heddlesPlan,
  draftId,
  isTryMode: isTryModeProp = false,
  threadingRepeatsLabel = '',
  hasRepeatContribution = false,
  multiProjectSummary = null,
}) {
  const location = useLocation();
  const isTryMode = Boolean(isTryModeProp || location.pathname === '/try');

  const [onShaftInputs, setOnShaftInputs] = useState(() =>
    readStoredCounts(draftId, isTryMode)
  );
  const [uniformInput, setUniformInput] = useState('');

  useEffect(() => {
    setOnShaftInputs(readStoredCounts(draftId, isTryMode));
    setUniformInput('');
  }, [draftId, isTryMode]);

  const handleCountChange = (shaftNumber, rawValue) => {
    const sanitized = rawValue === '' ? '' : rawValue.replace(/[^\d]/g, '');
    setOnShaftInputs((prev) => {
      const next = { ...prev, [shaftNumber]: sanitized };
      writeStoredCounts(draftId, isTryMode, next);
      return next;
    });
  };

  const handleApplyUniform = (e) => {
    e.preventDefault();
    const trimmed = String(uniformInput ?? '').trim();
    if (!trimmed) return;
    const rows = heddlesPlan?.rows || [];
    if (!rows.length) return;
    const next = {};
    rows.forEach((row) => {
      next[row.shaft] = trimmed;
    });
    setOnShaftInputs(next);
    writeStoredCounts(draftId, isTryMode, next);
  };

  const handleClearEntered = () => {
    setOnShaftInputs({});
    setUniformInput('');
    writeStoredCounts(draftId, isTryMode, {});
  };

  const {
    rowsWithDelta,
    hasAnyEntered,
    allEntered,
    totalEnteredOnShaft,
    totalNeededForEntered,
    totalToAdd,
    totalToRemove,
  } = useMemo(() => {
    const rows = heddlesPlan?.rows || [];
    let enteredRows = 0;
    let enteredSum = 0;
    let neededForEnteredSum = 0;
    let addSum = 0;
    let removeSum = 0;

    const mapped = rows.map((row) => {
      const raw = onShaftInputs?.[row.shaft];
      const trimmed = raw != null ? String(raw).trim() : '';
      const parsed = trimmed !== '' ? parseInt(trimmed, 10) : NaN;
      const hasValue = Number.isFinite(parsed) && parsed >= 0;
      const delta = hasValue ? row.totalCount - parsed : null;

      if (hasValue) {
        enteredRows += 1;
        enteredSum += parsed;
        neededForEnteredSum += row.totalCount;
        if (delta > 0) addSum += delta;
        else if (delta < 0) removeSum += Math.abs(delta);
      }

      return {
        ...row,
        inputValue: trimmed,
        hasValue,
        onShaft: hasValue ? parsed : null,
        delta,
      };
    });

    return {
      rowsWithDelta: mapped,
      hasAnyEntered: enteredRows > 0,
      allEntered: rows.length > 0 && enteredRows === rows.length,
      totalEnteredOnShaft: enteredSum,
      totalNeededForEntered: neededForEnteredSum,
      totalToAdd: addSum,
      totalToRemove: removeSum,
    };
  }, [heddlesPlan, onShaftInputs]);

  if (!heddlesPlan?.rows?.length) return null;

  const netEnteredDelta = totalNeededForEntered - totalEnteredOnShaft;
  const isFullWarpScope = Boolean(
    hasRepeatContribution || heddlesPlan.totalAddedByRepeats !== 0
  );
  const scopeLabel = isFullWarpScope
    ? `Full warp${threadingRepeatsLabel ? ` (${threadingRepeatsLabel} repeats)` : ''}`
    : 'One draft repeat (1x)';

  return (
    <section
      aria-label="Heddles per shaft"
      className="manila-folder rounded-2xl border border-border bg-card p-4 shadow-sm space-y-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2 className="font-heading text-lg font-bold text-foreground">
              Total heddles per shaft
            </h2>
            <span className="font-body text-xs font-medium text-primary tabular-nums">
              Scope: {scopeLabel} &middot; {heddlesPlan.grandTotal.toLocaleString()} heddles total
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {isFullWarpScope
              ? `Combines threads in the threading grid (${heddlesPlan.totalInGrid.toLocaleString()}) plus repeats (${formatSignedRepeatDelta(heddlesPlan.totalAddedByRepeats)}).`
              : `No threading repeats active yet — showing counts for one draft repeat (${heddlesPlan.totalInGrid.toLocaleString()} threaded ends). Set EPI & weaving width or threading repeats in Project Notes for full-warp totals.`}
          </p>
        </div>

        <form
          onSubmit={handleApplyUniform}
          className="flex flex-wrap items-center gap-1.5 shrink-0"
        >
          <label
            htmlFor="heddles-uniform-input"
            className="text-[11px] font-medium text-muted-foreground whitespace-nowrap"
          >
            Uniform on each shaft:
          </label>
          <Input
            id="heddles-uniform-input"
            type="text"
            inputMode="numeric"
            value={uniformInput}
            onChange={(e) => setUniformInput(e.target.value.replace(/[^\d]/g, ''))}
            placeholder="e.g. 50"
            className="h-7 w-20 rounded-lg text-right font-mono text-xs tabular-nums"
          />
          <Button
            type="submit"
            variant="outline"
            size="sm"
            disabled={!uniformInput.trim()}
            className="h-7 rounded-full px-2.5 text-xs border-primary/30 text-primary hover:bg-primary/10"
          >
            Apply all
          </Button>
          {hasAnyEntered && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearEntered}
              className="h-7 rounded-full gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" />
              Clear
            </Button>
          )}
        </form>
      </div>

      {multiProjectSummary && multiProjectSummary.projectCount > 0 && (
        <p className="text-xs text-muted-foreground">
          Multi-project warp: shared threading across{' '}
          <span className="font-medium text-foreground">
            {multiProjectSummary.projectCount} project
            {multiProjectSummary.projectCount === 1 ? '' : 's'}
          </span>{' '}
          ({multiProjectSummary.totalPieces} total piece
          {multiProjectSummary.totalPieces === 1 ? '' : 's'}
          {multiProjectSummary.breakdownText ? `: ${multiProjectSummary.breakdownText}` : ''}).
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[540px] border-collapse text-xs font-body tabular-nums">
          <thead>
            <tr className="border-b border-border text-left text-[11px] font-semibold text-muted-foreground">
              <th scope="col" className="py-2 pr-3 font-semibold">
                Shaft
              </th>
              <th scope="col" className="py-2 px-3 text-right font-semibold">
                In Grid
              </th>
              <th scope="col" className="py-2 px-3 text-right font-semibold">
                From Repeats
              </th>
              <th scope="col" className="py-2 px-3 text-right font-semibold text-foreground">
                Total Heddles
              </th>
              <th scope="col" className="py-2 px-3 text-right font-semibold">
                Currently on Shaft
              </th>
              <th scope="col" className="py-2 pl-3 text-right font-semibold">
                Add / Remove
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rowsWithDelta.map((row) => (
              <tr key={row.shaft} className="hover:bg-muted/25 transition-colors">
                <td className="py-2 pr-3 font-medium text-foreground whitespace-nowrap">
                  Shaft {row.shaft}
                </td>
                <td className="py-2 px-3 text-right text-muted-foreground font-mono">
                  {row.gridCount.toLocaleString()}
                </td>
                <td className="py-2 px-3 text-right text-muted-foreground font-mono">
                  {formatSignedRepeatDelta(row.repeatAddedCount)}
                </td>
                <td className="py-2 px-3 text-right font-mono font-bold text-primary">
                  {row.totalCount.toLocaleString()}
                </td>
                <td className="py-1.5 px-3 text-right">
                  <Input
                    type="text"
                    inputMode="numeric"
                    aria-label={`Heddles currently on shaft ${row.shaft}`}
                    value={row.inputValue}
                    onChange={(e) => handleCountChange(row.shaft, e.target.value)}
                    placeholder="—"
                    className="ml-auto h-7 w-20 rounded-lg text-right font-mono text-xs tabular-nums"
                  />
                </td>
                <td
                  className={`py-2 pl-3 text-right whitespace-nowrap font-medium ${
                    row.delta === null
                      ? 'text-muted-foreground'
                      : row.delta > 0
                        ? 'text-primary font-semibold'
                        : row.delta < 0
                          ? 'text-amber-700 dark:text-amber-300 font-semibold'
                          : 'text-muted-foreground'
                  }`}
                >
                  {row.delta === null ? '—' : formatNeededDelta(row.delta)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-border bg-muted/20 font-semibold text-foreground">
              <td className="py-2.5 pr-3 whitespace-nowrap">Grand Total</td>
              <td className="py-2.5 px-3 text-right font-mono text-muted-foreground">
                {heddlesPlan.totalInGrid.toLocaleString()}
              </td>
              <td className="py-2.5 px-3 text-right font-mono text-muted-foreground">
                {formatSignedRepeatDelta(heddlesPlan.totalAddedByRepeats)}
              </td>
              <td className="py-2.5 px-3 text-right font-mono font-bold text-primary">
                {heddlesPlan.grandTotal.toLocaleString()}
              </td>
              <td className="py-2.5 px-3 text-right font-mono">
                {hasAnyEntered ? totalEnteredOnShaft.toLocaleString() : '—'}
              </td>
              <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                {!hasAnyEntered ? (
                  <span className="text-muted-foreground font-normal">—</span>
                ) : totalToAdd > 0 && totalToRemove > 0 ? (
                  <span className="text-foreground">
                    +{totalToAdd.toLocaleString()} to add / -{totalToRemove.toLocaleString()} to remove
                  </span>
                ) : (
                  <span
                    className={
                      netEnteredDelta > 0
                        ? 'text-primary'
                        : netEnteredDelta < 0
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-muted-foreground'
                    }
                  >
                    {formatNeededDelta(netEnteredDelta)}
                  </span>
                )}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {hasAnyEntered && !allEntered && (
        <p className="text-[11px] text-muted-foreground">
          Grand total delta reflects only the shafts with a &ldquo;Currently on Shaft&rdquo; count entered.
        </p>
      )}

      {heddlesPlan.unassignedInPlan > 0 && (
        <p className="text-[11px] text-muted-foreground tabular-nums">
          Note: {heddlesPlan.unassignedInPlan.toLocaleString()} planned warp end
          {heddlesPlan.unassignedInPlan === 1 ? ' is' : 's are'} unassigned (total warp ends: {heddlesPlan.totalPlannedEnds.toLocaleString()}).
        </p>
      )}

      {heddlesPlan.truncated && (
        <p className="text-[11px] text-amber-700 dark:text-amber-300">
          This draft exceeded the 500-set expansion cap; counts reflect the first 500 expanded repeat sets.
        </p>
      )}
    </section>
  );
});

export default HeddlesPerShaft;
