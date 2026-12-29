import React from 'react';
import {
  DIVIDER_MODE_LABELS,
  computeMultiProjectPlan,
  formatLength,
  formatMeters,
  lengthNeeded,
  projectLengthBreakdown,
  stashGramsNeeded,
  totalPicksNeeded,
  treadlingRepeatPlan,
  unitLabel,
  yarnSpec,
  yarnUsage,
} from '@/lib/projectMath';
import { getRepeatDisplayValue, threadingRepeatPlan } from '@/lib/threadingRepeats';
import { sleyingPlan } from '@/lib/companionPlans';
import { normalizeYarnColor } from '@/lib/yarnEffects';
import SettSwatchStrip from '@/components/weaving/SettSwatchStrip';
import {
  formatSettCompact,
  normalizeSettConfig,
  resolveProjectColorway,
} from '@/lib/tartanSett';
import { APP_VERSION } from '@/lib/appVersion';

function formatSpacingFormula(multiPlan, unitShort) {
  const parts = [
    `Start ${multiPlan.outerStart.toFixed(1)} ${unitShort}`,
    `End ${multiPlan.outerEnd.toFixed(1)} ${unitShort}`,
  ];
  if (multiPlan.dividerMode === 'none') {
    parts.push('No divider between pieces');
  } else if (multiPlan.dividerMode === 'fixed') {
    parts.push(
      `${multiPlan.seamCount} seam${multiPlan.seamCount === 1 ? '' : 's'} × ${multiPlan.dividerBase.toFixed(1)} ${unitShort} gap`
    );
  } else if (multiPlan.dividerMode === 'cut_fringe') {
    parts.push(
      `${multiPlan.seamCount} seam${multiPlan.seamCount === 1 ? '' : 's'} × (${multiPlan.dividerBase.toFixed(1)} ${unitShort} × 2)`
    );
  } else {
    parts.push(
      `${multiPlan.seamCount} seam${multiPlan.seamCount === 1 ? '' : 's'} × (${multiPlan.dividerBase.toFixed(1)} ${unitShort} × ${multiPlan.dividerMultiplier})`
    );
  }
  return parts.join(' + ');
}

function getSleyText(sley, epi, isMetric) {
  if (!sley) return '';
  if (sley.tooFine) return `Reed too fine for ${epi} ${isMetric ? 'EPC' : 'EPI'}`;
  const base =
    sley.repeat.period === 1
      ? `${sley.base} end${sley.base === 1 ? '' : 's'} per dent`
      : `Sley ${sley.repeat.unit.join('-')} ends per dent (repeats every ${sley.repeat.period} dents)`;
  return sley.doubleWidth ? `${base} · Double-Width` : base;
}

function RuledLines({ count = 4, label = 'Loom notes' }) {
  return (
    <div className="mt-5 pt-3 border-t border-[#d8c4d0]">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6d5366] mb-2">
        {label}
      </p>
      <div className="space-y-5 pt-1">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="border-b border-[#d8c4d0]" />
        ))}
      </div>
    </div>
  );
}

function PageHeader({ title, eyebrow, pageLabel, subtitle, printDate, isMetric }) {
  return (
    <header className="flex items-start justify-between gap-4 border-b-2 border-[#2d1f3d] pb-3 mb-4">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7c4d6b] mb-0.5">
            {eyebrow}
          </p>
        )}
        <h1 className="font-heading text-xl text-[#2d1f3d] leading-tight">
          {title || 'Untitled Draft'}
        </h1>
        {subtitle && (
          <p className="text-xs text-[#5f4759] mt-0.5">{subtitle}</p>
        )}
      </div>
      <div className="text-right shrink-0 space-y-1">
        <div className="flex items-center justify-end gap-1.5">
          <span className="inline-block rounded border border-[#c9aec0] bg-[#f7eff4] px-1.5 py-0.5 text-[10px] font-semibold text-[#2d1f3d]">
            {isMetric ? 'Metric (cm / m)' : 'Imperial (in / yd)'}
          </span>
          {pageLabel && (
            <span className="inline-block rounded bg-[#2d1f3d] px-2 py-0.5 text-[10px] font-semibold text-white">
              {pageLabel}
            </span>
          )}
        </div>
        <p className="text-[10px] text-[#6d5366]">Printed {printDate}</p>
      </div>
    </header>
  );
}

function PageFooter({ pageNumber, totalPages }) {
  return (
    <footer className="mt-6 pt-2 border-t border-[#e2d1dc] flex items-center justify-between text-[10px] text-[#755b6d]">
      <span>Project Fibre: Weave v{APP_VERSION}</span>
      <span>
        Page {pageNumber} of {totalPages}
      </span>
    </footer>
  );
}

function YarnsSection({ yarns, projectNotes, stash, isMetric }) {
  if (!yarns.length) return null;
  const details = projectNotes.yarn_details || [];

  return (
    <section className="mt-4">
      <h2 className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f4759] mb-1.5">
        Yarns Used (Warp-Wide Totals)
      </h2>
      <div className="overflow-hidden rounded-lg border border-[#d8c4d0]">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-[#f5ecf1] text-[#4c3446] text-[10px] uppercase tracking-wider">
              <th className="py-1.5 px-2.5 text-left font-semibold">Color / Yarn</th>
              <th className="py-1.5 px-2 text-left font-semibold">Use</th>
              <th className="py-1.5 px-2 text-right font-semibold">Warp</th>
              <th className="py-1.5 px-2 text-right font-semibold">Weft</th>
              <th className="py-1.5 px-2.5 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e8d9e2] tabular-nums">
            {yarns.map((row) => {
              const targetColor = normalizeYarnColor(row.color);
              const detail =
                details.find((item) => normalizeYarnColor(item.color) === targetColor) || {};
              const spec = yarnSpec({
                wpi: detail.wpi,
                fiber: detail.fiber,
                construction: detail.construction,
              });
              const stashItem = detail.stash_id
                ? (stash || []).find((entry) => entry.id === detail.stash_id)
                : null;
              const stashSource = stashItem || (detail.stash_id ? detail : null);

              const fmtLen = (yd, m) => {
                if (isMetric) return m ? `${formatMeters(m)} m` : '—';
                return yd ? `${Math.round(yd).toLocaleString()} yd` : '—';
              };
              const fmtGrams = (yd) => {
                const g = stashGramsNeeded(yd, stashSource);
                return g ? ` (${Math.round(g)} g)` : '';
              };

              const totalYd = (row.warpYards || 0) + (row.weftYards || 0);
              const totalM = row.meters || 0;

              return (
                <tr key={row.color}>
                  <td className="py-1.5 px-2.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-3 w-3 shrink-0 rounded-sm border border-[#b79ab0]"
                        style={{ background: row.color }}
                      />
                      <span className="font-medium text-[#2d1f3d]">
                        {detail.name || row.color}
                      </span>
                      {spec && (
                        <span className="text-[10px] text-[#6d5366]">{spec.label}</span>
                      )}
                    </div>
                  </td>
                  <td className="py-1.5 px-2 capitalize text-[#5f4759]">{row.usage}</td>
                  <td className="py-1.5 px-2 text-right text-[#2d1f3d]">
                    {fmtLen(row.warpYards, row.warpMeters)}
                    {fmtGrams(row.warpYards)}
                  </td>
                  <td className="py-1.5 px-2 text-right text-[#2d1f3d]">
                    {fmtLen(row.weftYards, row.weftMeters)}
                    {fmtGrams(row.weftYards)}
                  </td>
                  <td className="py-1.5 px-2.5 text-right font-semibold text-[#2d1f3d]">
                    {fmtLen(totalYd, totalM)}
                    {fmtGrams(totalYd)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SpecCell({ label, value, highlight = false, note = null }) {
  return (
    <div
      className={`rounded-md border px-2.5 py-1.5 ${
        highlight
          ? 'border-[#2d1f3d]/35 bg-[#f5ecf1]'
          : 'border-[#dfd0d9] bg-white'
      }`}
    >
      <p className="text-[10px] uppercase tracking-wider text-[#6d5366]">{label}</p>
      <p className={`text-sm tabular-nums ${highlight ? 'font-bold text-[#2d1f3d]' : 'font-semibold text-[#2d1f3d]'}`}>
        {value || '—'}
      </p>
      {note && <p className="text-[10px] text-[#6d5366] leading-tight mt-0.5">{note}</p>}
    </div>
  );
}

export default function WarpPrintLayout({
  title = 'Untitled Draft',
  projectNotes = {},
  notes = '',
  warpColors = [],
  weftColors = [],
  warpEnds = 0,
  weftPicks = 0,
  threadingBrackets = [],
  stash = [],
  previewMode = false,
  settPresets = [],
}) {
  const units = projectNotes.units || 'in';
  const isMetric = units === 'cm';
  const unitShort = unitLabel(units);
  const settWarpLabel = isMetric ? 'EPC' : 'EPI';
  const settWeftLabel = isMetric ? 'PPC' : 'PPI';
  const settReedLabel = isMetric ? 'Reed DPC' : 'Reed DPI';
  const takeUpMode = projectNotes.take_up_mode || 'percent';
  const multiEnabled = Boolean(projectNotes.multi_project_enabled);
  const doubleWidth = Boolean(projectNotes.double_width);
  const printDate = new Date().toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const draftSett = normalizeSettConfig(projectNotes.sett_config);
  const hasDraftSett = draftSett.warpSett.length > 0 || draftSett.weftSett.length > 0;

  const singleLength = lengthNeeded({
    plannedLength: projectNotes.planned_length,
    fringe: projectNotes.fringe,
    loomWaste: projectNotes.loom_waste,
    takeUp: projectNotes.take_up,
    takeUpMode,
    units,
  });
  const multiPlan = computeMultiProjectPlan({
    projectNotes,
    weftPicks,
    units,
  });

  const effectiveLength = multiEnabled ? multiPlan.lengthInfo : singleLength;

  const manualThreadingBrackets = (threadingBrackets || []).filter((b) => !b?.auto);
  const threading = threadingRepeatPlan({
    epi: projectNotes.epi,
    plannedWidth: projectNotes.planned_width,
    units,
    threadCount: warpEnds,
    customCount: projectNotes.threading_repeats,
    customRepeatSequence: projectNotes.custom_threading_repeat,
    nonRepeatedEndsInput: projectNotes.non_repeated_warp_ends,
    manualBrackets: manualThreadingBrackets,
    warpColors,
    mode: projectNotes.threading_repeat_mode,
  });
  const preferCustomEnds = Boolean(
    threading?.isCustom || (threading?.fromBrackets && !projectNotes.planned_width)
  );
  const threadingDisplay = getRepeatDisplayValue({
    mode: projectNotes.threading_repeat_mode || 'auto',
    customValue: projectNotes.threading_repeats,
    plan: threading,
  });

  const singleTreadling = treadlingRepeatPlan({
    ppi: projectNotes.ppi,
    lengthValue: singleLength?.wovenWithTakeUp,
    lengthInches: singleLength?.wovenWithTakeUpInches,
    weftPicks,
    customCount: projectNotes.treadling_repeats,
    mode: projectNotes.treadling_repeat_mode,
  });
  const singleTreadlingDisplay = getRepeatDisplayValue({
    mode: projectNotes.treadling_repeat_mode || 'auto',
    customValue: projectNotes.treadling_repeats,
    plan: singleTreadling,
  });
  const singleTotalPicks = totalPicksNeeded({
    weftPicks,
    treadlingRepeats: singleTreadling?.total,
  });

  const sley = sleyingPlan(projectNotes.epi, projectNotes.reed_dpi, {
    reedLength: projectNotes.reed_length,
    plannedWidth: projectNotes.planned_width,
    totalEnds: threading?.endsNeeded,
    preferTotalEnds: preferCustomEnds,
    units,
    doubleWidth,
  });
  const sleyText = getSleyText(sley, projectNotes.epi, isMetric);

  const yarns = yarnUsage({
    warpColors,
    weftColors,
    epi: projectNotes.epi,
    ppi: projectNotes.ppi,
    plannedWidth: projectNotes.planned_width,
    units,
    lengthNeededInches: effectiveLength?.inches,
    wovenLengthInches: effectiveLength?.wovenWithTakeUpInches,
    lengthNeededCm: effectiveLength?.cm,
    wovenLengthCm: effectiveLength?.wovenWithTakeUpCm,
    threadingRepeats: threading?.total ?? projectNotes.threading_repeats,
    treadlingRepeats: multiEnabled
      ? undefined
      : (singleTreadling?.total ?? projectNotes.treadling_repeats),
    totalWarpEnds: threading?.endsNeeded,
    threadingRepeatMode: preferCustomEnds ? 'custom' : (projectNotes.threading_repeat_mode || 'auto'),
    expandedWarpColors: threading?.expandedColors || null,
    totalPicksOverride: multiEnabled ? multiPlan.grandTotalPicks : null,
  });

  const breakdown = projectLengthBreakdown({
    warpColorsLength: warpColors.length,
    weftColorsLength: weftColors.length,
    epi: projectNotes.epi,
    ppi: projectNotes.ppi,
    plannedWidth: projectNotes.planned_width,
    lengthInfo: effectiveLength,
    threadingRepeats: threading?.total ?? projectNotes.threading_repeats,
    treadlingRepeats: multiEnabled ? undefined : (singleTreadling?.total ?? projectNotes.treadling_repeats),
    totalWarpEnds: threading?.endsNeeded,
    threadingRepeatMode: preferCustomEnds ? 'custom' : (projectNotes.threading_repeat_mode || 'auto'),
    units,
    totalPicksOverride: multiEnabled ? multiPlan.grandTotalPicks : null,
  });

  const pageCardClass = previewMode
    ? 'pfw-print-page bg-white text-[#2d1f3d] border border-[#d8c4d0] rounded-lg shadow-sm p-6 sm:p-8'
    : 'pfw-print-page bg-white text-[#2d1f3d]';

  // ── SINGLE-PROJECT LAYOUT ─────────────────────────────────────────────────
  if (!multiEnabled) {
    return (
      <div className="space-y-6">
        <article className={pageCardClass}>
          <PageHeader
            title={title}
            eyebrow="Project Planning Sheet"
            pageLabel="Single Project"
            subtitle="Shared warp specs, reed sley plan, yardage estimate, and loom notes."
            printDate={printDate}
            isMetric={isMetric}
          />

          <section className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <SpecCell label={settWarpLabel} value={projectNotes.epi} />
            <SpecCell label={settWeftLabel} value={projectNotes.ppi} />
            <SpecCell label={settReedLabel} value={projectNotes.reed_dpi} />
            <SpecCell
              label="Reed Length"
              value={projectNotes.reed_length ? `${projectNotes.reed_length} ${unitShort}` : ''}
            />
            <SpecCell
              label="Planned Width"
              value={projectNotes.planned_width ? `${projectNotes.planned_width} ${unitShort}` : ''}
            />
            <SpecCell
              label="Finished Length"
              value={projectNotes.planned_length ? `${projectNotes.planned_length} ${unitShort}` : ''}
            />
            <SpecCell
              label="Fringe (each end)"
              value={
                projectNotes.fringe !== '' && projectNotes.fringe != null
                  ? `${projectNotes.fringe} ${unitShort}`
                  : ''
              }
              note={singleLength ? `Total fringe: ${formatLength(singleLength.fringeTotal, units)} (×2)` : null}
            />
            <SpecCell
              label="Est. Loom Waste"
              value={projectNotes.loom_waste ? `${projectNotes.loom_waste} ${unitShort}` : ''}
            />
            <SpecCell
              label="Est. Take-Up"
              value={
                projectNotes.take_up !== '' && projectNotes.take_up != null
                  ? `${projectNotes.take_up}${takeUpMode === 'percent' ? '%' : ` ${unitLabel(takeUpMode)}`}`
                  : ''
              }
            />
            <SpecCell label="Threading Repeats" value={threadingDisplay} />
            <SpecCell
              label="Total Ends"
              value={threading?.endsNeeded ? `${threading.endsNeeded.toLocaleString()} ends` : ''}
              highlight
            />
            <SpecCell
              label="Length Needed"
              value={singleLength ? formatLength(singleLength.value, units) : ''}
              highlight
            />
            <SpecCell label="Treadling Repeats" value={singleTreadlingDisplay} />
            <SpecCell
              label="Total Picks"
              value={singleTotalPicks ? `${singleTotalPicks.toLocaleString()} picks` : ''}
            />
          </section>

          {sley && (
            <section className="mt-4 rounded-lg border border-[#d8c4d0] bg-[#faf5f8] p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f4759] mb-1">
                Reed Sley Plan
              </p>
              <p className="font-heading text-base text-[#2d1f3d]">{sleyText}</p>
              {sley.centering && sley.centering.leftEmptyDents != null && !sley.centering.reedTooShort && (
                <p className="text-xs text-[#5f4759] mt-0.5 tabular-nums">
                  Total reed dents: {sley.centering.totalReedDents} · Used: {sley.centering.usedDents} · Centered:{' '}
                  {sley.centering.leftEmptyDents} empty left / {sley.centering.rightEmptyDents} empty right (
                  {sley.centering.unusedEachSide?.toFixed(2)} {unitShort} each side)
                </p>
              )}
              {sley.centering?.reedTooShort && (
                <p className="text-xs font-semibold text-[#9b1c1c] mt-0.5">
                  Warning: needs {sley.centering.usedDents} dents, exceeding this {sley.centering.totalReedDents}-dent reed.
                </p>
              )}
            </section>
          )}

          {hasDraftSett && (
            <section className="mt-4 rounded-lg border border-[#d8c4d0] bg-[#faf5f8] p-3 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f4759]">
                Warp &amp; Weft Color Sett
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <SettSwatchStrip
                  entries={draftSett.warpSett}
                  repeatMode={draftSett.warpMode}
                  label="Warp Sett"
                  heightClass="h-5"
                  printSafe
                />
                <SettSwatchStrip
                  entries={draftSett.weftSett}
                  repeatMode={draftSett.weftMode}
                  label={draftSett.mirrorWeft ? 'Weft Sett (Mirrored)' : 'Weft Sett'}
                  heightClass="h-5"
                  printSafe
                />
              </div>
              <p className="text-[10px] font-mono text-[#5f4759] break-words">
                Warp: {formatSettCompact(draftSett.warpSett, draftSett.warpMode)}
              </p>
              {!draftSett.mirrorWeft && (
                <p className="text-[10px] font-mono text-[#5f4759] break-words">
                  Weft: {formatSettCompact(draftSett.weftSett, draftSett.weftMode)}
                </p>
              )}
            </section>
          )}

          <YarnsSection yarns={yarns} projectNotes={projectNotes} stash={stash} isMetric={isMetric} />

          {String(notes || '').trim() && (
            <section className="mt-4 rounded-lg border border-[#d8c4d0] p-3">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f4759] mb-1">
                Project Notes &amp; Finishing
              </h2>
              <p className="text-xs leading-relaxed text-[#2d1f3d] whitespace-pre-wrap">{notes}</p>
            </section>
          )}

          <RuledLines count={5} label="Handwritten Loom Notes" />
          <PageFooter pageNumber={1} totalPages={1} />
        </article>
      </div>
    );
  }

  // ── MULTI-PROJECT LAYOUT: Master Sheet + 1 Page per Project ───────────────
  const totalPages = 1 + multiPlan.projects.length;
  const totalWeftOutput = breakdown?.weftOutput || 0;
  const weftShareUnit = isMetric ? 'm' : 'yd';
  const spacingFormula = formatSpacingFormula(multiPlan, unitShort);
  const warpEquation = multiPlan.hasAnyLength
    ? `Woven ${multiPlan.totalWoven.toFixed(1)} + Take-up ${multiPlan.totalTakeUp.toFixed(1)} + Outer fringe ${multiPlan.outerFringeTotal.toFixed(1)} + Dividers ${multiPlan.dividerTotal.toFixed(1)} + Waste ${multiPlan.waste.toFixed(1)} = ${multiPlan.totalWarpLength.toFixed(1)} ${unitShort}`
    : 'Enter finished lengths for your projects to calculate total warp length.';

  return (
    <div className="space-y-6">
      {/* PAGE 1: WARP SUMMARY / MASTER SHEET */}
      <article className={pageCardClass}>
        <PageHeader
          title={title}
          eyebrow="Multi-Project Warp · Master Sheet"
          pageLabel="Master Sheet"
          subtitle={`${multiPlan.projectCount} project${multiPlan.projectCount === 1 ? '' : 's'} · ${multiPlan.totalPieces} total piece${multiPlan.totalPieces === 1 ? '' : 's'} · ${multiPlan.seamCount} seam${multiPlan.seamCount === 1 ? '' : 's'}`}
          printDate={printDate}
          isMetric={isMetric}
        />

        {/* Shared warp specs */}
        <section>
          <h2 className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f4759] mb-1.5">
            Shared Warp Specs
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <SpecCell label={settWarpLabel} value={projectNotes.epi} />
            <SpecCell label={settReedLabel} value={projectNotes.reed_dpi} />
            <SpecCell
              label="Reed Length"
              value={projectNotes.reed_length ? `${projectNotes.reed_length} ${unitShort}` : ''}
            />
            <SpecCell
              label="Planned Width"
              value={projectNotes.planned_width ? `${projectNotes.planned_width} ${unitShort}` : ''}
            />
            <SpecCell label={`Default ${settWeftLabel}`} value={projectNotes.ppi || '—'} />
            <SpecCell label="Threading Repeats" value={threadingDisplay || '—'} />
            <SpecCell
              label="Total Warp Ends"
              value={threading?.endsNeeded ? `${threading.endsNeeded.toLocaleString()} ends` : '—'}
              highlight
            />
            <SpecCell
              label="Est. Loom Waste"
              value={projectNotes.loom_waste ? `${projectNotes.loom_waste} ${unitShort}` : '—'}
            />
          </div>
        </section>

        {/* Reed Sley Plan */}
        {sley && (
          <section className="mt-3 rounded-lg border border-[#d8c4d0] bg-[#faf5f8] px-3 py-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f4759]">
                Reed Sley Plan
              </p>
              {doubleWidth && (
                <span className="rounded bg-[#2d1f3d] px-1.5 py-0.5 text-[9px] font-semibold text-white">
                  Double-Width Sleying
                </span>
              )}
            </div>
            <p className="font-heading text-sm text-[#2d1f3d] mt-0.5">{sleyText}</p>
            {sley.centering && sley.centering.leftEmptyDents != null && !sley.centering.reedTooShort && (
              <p className="text-[11px] text-[#5f4759] tabular-nums">
                {sley.centering.totalReedDents} total dents · {sley.centering.usedDents} used ·{' '}
                {sley.centering.leftEmptyDents}L / {sley.centering.rightEmptyDents}R empty dents
              </p>
            )}
          </section>
        )}

        {/* Roll-Up Totals & Fringe / Spacing Breakdown */}
        <section className="mt-4">
          <h2 className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f4759] mb-1.5">
            Warp Roll-Up &amp; Spacing Breakdown
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <SpecCell
              label="Total Warp Length"
              value={multiPlan.hasAnyLength ? formatLength(multiPlan.totalWarpLength, units) : '—'}
              highlight
              note="All projects + spacing + waste"
            />
            <SpecCell
              label="Woven + Take-Up"
              value={multiPlan.hasAnyLength ? formatLength(multiPlan.totalWovenWithTakeUp, units) : '—'}
              note={`${multiPlan.totalWoven.toFixed(1)} woven + ${multiPlan.totalTakeUp.toFixed(1)} take-up`}
            />
            <SpecCell
              label="Fringe & Dividers"
              value={formatLength(multiPlan.outerFringeTotal + multiPlan.dividerTotal, units)}
              note={`${multiPlan.outerFringeTotal.toFixed(1)} outer + ${multiPlan.dividerTotal.toFixed(1)} seams`}
            />
            <SpecCell
              label="Grand Total Picks"
              value={multiPlan.grandTotalPicks ? `${multiPlan.grandTotalPicks.toLocaleString()} picks` : '—'}
              note={`${DIVIDER_MODE_LABELS[multiPlan.dividerMode] || multiPlan.dividerMode}`}
            />
          </div>

          <p className="mt-2 text-[11px] text-[#4c3446] tabular-nums">{warpEquation}</p>
          <p className="text-[11px] text-[#6d5366] tabular-nums">Spacing: {spacingFormula}</p>

          {/* Visual warp sequence strip */}
          <div className="mt-2 flex flex-wrap items-center gap-1 text-[10px] tabular-nums">
            <span className="rounded border border-[#d8c4d0] bg-[#f7eff4] px-1.5 py-0.5 text-[#5f4759]">
              Start {multiPlan.outerStart.toFixed(1)} {unitShort}
            </span>
            {multiPlan.projects.map((p, idx) => (
              <React.Fragment key={`print-seq-${p.id}`}>
                <span className="text-[#8a7080]">→</span>
                <span className="rounded border border-[#2d1f3d]/35 bg-white px-2 py-0.5 font-semibold text-[#2d1f3d]">
                  {p.quantity}× {p.name}
                </span>
                {idx < multiPlan.projects.length - 1 && (
                  <>
                    <span className="text-[#8a7080]">→</span>
                    <span className="rounded border border-[#d8c4d0] bg-[#f7eff4] px-1.5 py-0.5 text-[#5f4759]">
                      {multiPlan.dividerPerSeam > 0
                        ? `${multiPlan.dividerPerSeam.toFixed(1)} ${unitShort} seam`
                        : 'cut'}
                    </span>
                  </>
                )}
              </React.Fragment>
            ))}
            <span className="text-[#8a7080]">→</span>
            <span className="rounded border border-[#d8c4d0] bg-[#f7eff4] px-1.5 py-0.5 text-[#5f4759]">
              End {multiPlan.outerEnd.toFixed(1)} {unitShort}
            </span>
          </div>
        </section>

        {/* Projects Overview Table */}
        <section className="mt-4">
          <h2 className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f4759] mb-1.5">
            Project Sequence Overview (Each Project Prints on Its Own Sheet)
          </h2>
          <div className="overflow-hidden rounded-lg border border-[#d8c4d0]">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[#f5ecf1] text-[#4c3446] text-[10px] uppercase tracking-wider">
                  <th className="py-1.5 px-2 text-left font-semibold">#</th>
                  <th className="py-1.5 px-2 text-left font-semibold">Project</th>
                  <th className="py-1.5 px-2 text-center font-semibold">Qty</th>
                  <th className="py-1.5 px-2 text-right font-semibold">Each</th>
                  <th className="py-1.5 px-2 text-right font-semibold">{settWeftLabel}</th>
                  <th className="py-1.5 px-2 text-right font-semibold">Woven+TU</th>
                  <th className="py-1.5 px-2 text-right font-semibold">Picks</th>
                  <th className="py-1.5 px-2 text-right font-semibold">Sheet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8d9e2] tabular-nums">
                {multiPlan.projects.map((p, idx) => (
                  <tr key={p.id}>
                    <td className="py-1.5 px-2 text-[#6d5366]">{idx + 1}</td>
                    <td className="py-1.5 px-2 font-semibold text-[#2d1f3d]">{p.name}</td>
                    <td className="py-1.5 px-2 text-center">{p.quantity}</td>
                    <td className="py-1.5 px-2 text-right">
                      {p.hasLength ? formatLength(p.wovenPerPiece, units) : '—'}
                    </td>
                    <td className="py-1.5 px-2 text-right">
                      {p.effectivePpi ?? '—'}
                      {p.isPpiOverride ? '*' : ''}
                    </td>
                    <td className="py-1.5 px-2 text-right">
                      {p.hasLength ? formatLength(p.totalWovenWithTakeUp, units) : '—'}
                    </td>
                    <td className="py-1.5 px-2 text-right">
                      {p.totalPicks ? p.totalPicks.toLocaleString() : '—'}
                    </td>
                    <td className="py-1.5 px-2 text-right text-[#6d5366]">Page {idx + 2}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {multiPlan.projects.some((p) => p.isPpiOverride) && (
            <p className="text-[10px] text-[#6d5366] mt-1">* Custom {settWeftLabel} override for this project.</p>
          )}
        </section>

        {hasDraftSett && (
          <section className="mt-4 rounded-lg border border-[#d8c4d0] bg-[#faf5f8] p-3 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f4759]">
              Master Warp &amp; Weft Color Sett
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <SettSwatchStrip
                entries={draftSett.warpSett}
                repeatMode={draftSett.warpMode}
                label="Warp Sett"
                heightClass="h-5"
                printSafe
              />
              <SettSwatchStrip
                entries={draftSett.weftSett}
                repeatMode={draftSett.weftMode}
                label={draftSett.mirrorWeft ? 'Weft Sett (Mirrored)' : 'Weft Sett'}
                heightClass="h-5"
                printSafe
              />
            </div>
            <p className="text-[10px] font-mono text-[#5f4759] break-words">
              Warp: {formatSettCompact(draftSett.warpSett, draftSett.warpMode)}
            </p>
            {!draftSett.mirrorWeft && (
              <p className="text-[10px] font-mono text-[#5f4759] break-words">
                Weft: {formatSettCompact(draftSett.weftSett, draftSett.weftMode)}
              </p>
            )}
          </section>
        )}

        <YarnsSection yarns={yarns} projectNotes={projectNotes} stash={stash} isMetric={isMetric} />

        {String(notes || '').trim() && (
          <section className="mt-4 rounded-lg border border-[#d8c4d0] p-3">
            <h2 className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f4759] mb-1">
              Warp-Wide &amp; General Notes
            </h2>
            <p className="text-xs leading-relaxed text-[#2d1f3d] whitespace-pre-wrap">{notes}</p>
          </section>
        )}

        <PageFooter pageNumber={1} totalPages={totalPages} />
      </article>

      {/* PAGES 2+: ONE SEPARATE PAGE PER PROJECT */}
      {multiPlan.projects.map((p, idx) => {
        const repeatDisplay = getRepeatDisplayValue({
          mode: p.repeatMode,
          customValue: p.customRepeats,
          plan: p.treadling,
        });
        const weftSharePct =
          multiPlan.grandTotalPicks && p.totalPicks
            ? (p.totalPicks / multiPlan.grandTotalPicks) * 100
            : null;
        const estWeftLength =
          weftSharePct !== null && totalWeftOutput > 0
            ? (totalWeftOutput * weftSharePct) / 100
            : null;
        const takeUpDisplay =
          p.takeUpMode === 'percent'
            ? `${p.takeUpEntered}%`
            : `${p.takeUpEntered} ${unitLabel(p.takeUpMode)}`;

        return (
          <article
            key={`print-page-${p.id}`}
            className={`${pageCardClass} pfw-print-page-break`}
          >
            <PageHeader
              title={p.name}
              eyebrow={`${title || 'Untitled Draft'} · Project ${idx + 1} of ${multiPlan.projectCount}`}
              pageLabel={`Project ${idx + 1} of ${multiPlan.projectCount}`}
              subtitle={`Quantity: ${p.quantity} piece${p.quantity === 1 ? '' : 's'} on shared warp`}
              printDate={printDate}
              isMetric={isMetric}
            />

            {/* Quick-ref shared warp strip */}
            <section className="mb-4 rounded-lg border border-[#d8c4d0] bg-[#faf5f8] px-3 py-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums text-[#4c3446]">
              <span>
                Width:{' '}
                <strong className="text-[#2d1f3d]">
                  {projectNotes.planned_width ? `${projectNotes.planned_width} ${unitShort}` : '—'}
                </strong>
              </span>
              <span>
                {settWarpLabel}: <strong className="text-[#2d1f3d]">{projectNotes.epi || '—'}</strong>
              </span>
              <span>
                Total Ends:{' '}
                <strong className="text-[#2d1f3d]">
                  {threading?.endsNeeded ? threading.endsNeeded.toLocaleString() : '—'}
                </strong>
              </span>
              {sleyText && (
                <span>
                  Reed: <strong className="text-[#2d1f3d]">{sleyText}</strong>
                </span>
              )}
            </section>

            {/* Per-project math breakdown */}
            <section>
              <h2 className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f4759] mb-1.5">
                Project Dimensions &amp; Math Breakdown
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <SpecCell
                  label="Finished Length (Each)"
                  value={p.hasLength ? formatLength(p.wovenPerPiece, units) : '—'}
                />
                <SpecCell
                  label="Take-Up"
                  value={p.hasLength ? `${formatLength(p.takeUpPerPiece, units)} (${takeUpDisplay})` : takeUpDisplay}
                  note={p.hasTakeUpOverride ? 'Project override' : 'Warp default'}
                />
                <SpecCell
                  label="Woven + Take-Up (Each)"
                  value={p.hasLength ? formatLength(p.wovenWithTakeUpPerPiece, units) : '—'}
                  highlight
                />
                <SpecCell
                  label={`Subtotal (×${p.quantity} ${p.quantity === 1 ? 'Piece' : 'Pieces'})`}
                  value={p.hasLength ? formatLength(p.totalWovenWithTakeUp, units) : '—'}
                  highlight
                  note={
                    p.internalSeams > 0 && multiPlan.dividerPerSeam > 0
                      ? `+ ${formatLength(p.internalDividerTotal, units)} internal divider${p.internalSeams === 1 ? '' : 's'} (${p.internalSeams} seam${p.internalSeams === 1 ? '' : 's'})`
                      : null
                  }
                />
                <SpecCell
                  label={`${settWeftLabel}`}
                  value={p.effectivePpi ?? '—'}
                  note={p.isPpiOverride ? 'Override for this project' : 'Using warp default'}
                />
                <SpecCell
                  label="Treadling Repeats"
                  value={repeatDisplay || '—'}
                  note={p.repeatMode === 'custom' ? 'Custom repeat count' : 'Auto from length + take-up'}
                />
                <SpecCell
                  label="Picks (Each Piece)"
                  value={p.picksPerPiece ? `${p.picksPerPiece.toLocaleString()} picks` : '—'}
                />
                <SpecCell
                  label={`Total Picks (×${p.quantity})`}
                  value={p.totalPicks ? `${p.totalPicks.toLocaleString()} picks` : '—'}
                  highlight
                />
                <SpecCell
                  label="Estimated Weft Share"
                  value={
                    estWeftLength !== null
                      ? `≈ ${isMetric ? formatMeters(estWeftLength) : Math.round(estWeftLength).toLocaleString()} ${weftShareUnit}`
                      : '—'
                  }
                  note={weftSharePct !== null ? `${weftSharePct.toFixed(0)}% of warp weft` : null}
                />
              </div>
            </section>

            {/* Position / Spacing on Warp */}
            <section className="mt-4 rounded-lg border border-[#d8c4d0] p-3">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f4759] mb-1">
                Position &amp; Spacing on the Warp
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs tabular-nums">
                <div>
                  <span className="text-[#6d5366]">Space before project: </span>
                  <strong className="text-[#2d1f3d]">{formatLength(p.spaceBefore, units)}</strong>
                  <span className="text-[10px] text-[#6d5366] block">
                    {idx === 0 ? 'Outer start fringe' : `Between-project (${DIVIDER_MODE_LABELS[multiPlan.dividerMode]})`}
                  </span>
                </div>
                <div>
                  <span className="text-[#6d5366]">Between copies (×{p.quantity}): </span>
                  <strong className="text-[#2d1f3d]">
                    {p.internalSeams > 0 ? formatLength(multiPlan.dividerPerSeam, units) : '—'}
                  </strong>
                  <span className="text-[10px] text-[#6d5366] block">
                    {p.internalSeams > 0
                      ? `${p.internalSeams} internal seam${p.internalSeams === 1 ? '' : 's'} = ${formatLength(p.internalDividerTotal, units)}`
                      : 'Single piece'}
                  </span>
                </div>
                <div>
                  <span className="text-[#6d5366]">Space after project: </span>
                  <strong className="text-[#2d1f3d]">{formatLength(p.spaceAfter, units)}</strong>
                  <span className="text-[10px] text-[#6d5366] block">
                    {idx === multiPlan.projects.length - 1
                      ? 'Outer end fringe'
                      : `Between-project (${DIVIDER_MODE_LABELS[multiPlan.dividerMode]})`}
                  </span>
                </div>
              </div>
            </section>

            {/* Per-project Colorway / Sett Preset Note */}
            {(() => {
              const colorway = resolveProjectColorway(p.raw, settPresets, draftSett);
              const colorwayNotes = String(p.raw?.colorway_notes || '').trim();
              if (!colorway && !colorwayNotes) return null;
              return (
                <section className="mt-4 rounded-lg border border-[#d8c4d0] bg-[#faf5f8] p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f4759]">
                      Colorway &amp; Border Sett Notes
                    </h2>
                    {colorway && (
                      <span className="rounded border border-[#c9aec0] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#2d1f3d]">
                        {colorway.label}
                      </span>
                    )}
                  </div>
                  {colorway && !colorway.empty && (
                    <div className="space-y-1.5">
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <SettSwatchStrip
                          entries={colorway.warpSett}
                          repeatMode={colorway.warpMode}
                          label="Warp"
                          heightClass="h-4"
                          printSafe
                        />
                        <SettSwatchStrip
                          entries={colorway.weftSett}
                          repeatMode={colorway.weftMode}
                          label="Weft"
                          heightClass="h-4"
                          printSafe
                        />
                      </div>
                      <p className="text-[10px] font-mono text-[#5f4759] break-words">
                        {formatSettCompact(colorway.warpSett, colorway.warpMode)}
                      </p>
                    </div>
                  )}
                  {colorwayNotes && (
                    <p className="text-xs leading-relaxed text-[#2d1f3d] whitespace-pre-wrap">
                      {colorwayNotes}
                    </p>
                  )}
                </section>
              );
            })()}

            {/* Finishing & Project Notes */}
            <section className="mt-4 rounded-lg border border-[#d8c4d0] p-3">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f4759] mb-1">
                Finishing &amp; Project Notes
              </h2>
              {p.notes.trim() ? (
                <p className="text-xs leading-relaxed text-[#2d1f3d] whitespace-pre-wrap">{p.notes}</p>
              ) : (
                <p className="text-xs italic text-[#7a6173]">No specific finishing notes entered yet.</p>
              )}
            </section>

            {/* Piece Check-off Box */}
            {p.quantity > 1 && (
              <section className="mt-4">
                <h2 className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f4759] mb-1.5">
                  Piece Check-Off
                </h2>
                <div className="flex flex-wrap gap-3 text-xs text-[#2d1f3d]">
                  {Array.from({ length: p.quantity }, (_, copyIdx) => (
                    <span key={copyIdx} className="inline-flex items-center gap-1.5">
                      <span className="inline-block h-3.5 w-3.5 rounded-sm border border-[#6d5366]" />
                      {p.name} #{copyIdx + 1}
                    </span>
                  ))}
                </div>
              </section>
            )}

            <RuledLines count={5} label={`Loom & Wet-Finishing Notes (${p.name})`} />
            <PageFooter pageNumber={idx + 2} totalPages={totalPages} />
          </article>
        );
      })}
    </div>
  );
}
