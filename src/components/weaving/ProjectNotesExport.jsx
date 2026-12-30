import React from 'react';
import {
  computeMultiProjectPlan,
  formatLength,
  formatMeters,
  gramsFor,
  lengthNeeded,
  resolveStartEndFringe,
  treadlingRepeatPlan,
  unitLabel,
  yarnSpec,
  yarnUsage,
} from '@/lib/projectMath';
import { getRepeatDisplayValue, threadingRepeatPlan } from '@/lib/threadingRepeats';
import { sleyingPlan } from '@/lib/companionPlans';
import { formatSettCompact, getExpandedSettEntries, normalizeSettConfig } from '@/lib/tartanSett';

const ROWS = [
  { key: 'epi', label: (u) => (u === 'cm' ? 'EPC' : 'EPI') },
  { key: 'ppi', label: (u) => (u === 'cm' ? 'PPC' : 'PPI') },
  { key: 'reed_dpi', label: (u) => (u === 'cm' ? 'Reed DPC' : 'Reed DPI') },
  { key: 'planned_width', label: () => 'Planned weaving width', length: true },
  { key: 'planned_length', label: () => 'Needed finished length', length: true },
  { key: 'loom_waste', label: () => 'Estimated loom waste', length: true },
  { key: 'take_up', label: () => 'Estimated take up' },
];

// The Project Notes block printed on every PNG export.
export default function ProjectNotesExport({
  projectNotes = {},
  notes = '',
  warpEnds = 0,
  weftPicks = 0,
  warpColors = [],
  weftColors = [],
  threadingBrackets = [],
}) {
  const units = projectNotes.units || 'in';
  const isMetric = units === 'cm';
  const unitShort = unitLabel(units);
  const takeUpMode = projectNotes.take_up_mode || 'percent';
  const multiEnabled = Boolean(projectNotes.multi_project_enabled);

  const resolvedFringe = resolveStartEndFringe(projectNotes);
  const singleLength = lengthNeeded({
    plannedLength: projectNotes.planned_length,
    startFringe: projectNotes.outer_fringe_start,
    endFringe: projectNotes.outer_fringe_end,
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
  const length = multiEnabled ? multiPlan.lengthInfo : singleLength;

  const treadling = treadlingRepeatPlan({
    ppi: projectNotes.ppi,
    lengthValue: singleLength?.wovenWithTakeUp,
    lengthInches: singleLength?.wovenWithTakeUpInches,
    weftPicks,
    customCount: projectNotes.treadling_repeats,
    mode: projectNotes.treadling_repeat_mode,
  });
  const treadlingDisplay = getRepeatDisplayValue({
    mode: projectNotes.treadling_repeat_mode || 'auto',
    customValue: projectNotes.treadling_repeats,
    plan: treadling,
  });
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
  const yarns = yarnUsage({
    warpColors,
    weftColors,
    epi: projectNotes.epi,
    ppi: projectNotes.ppi,
    plannedWidth: projectNotes.planned_width,
    units,
    lengthNeededInches: length?.inches,
    wovenLengthInches: length?.wovenWithTakeUpInches,
    lengthNeededCm: length?.cm,
    wovenLengthCm: length?.wovenWithTakeUpCm,
    threadingRepeats: threading?.total ?? projectNotes.threading_repeats,
    treadlingRepeats: multiEnabled ? undefined : (treadling?.total ?? projectNotes.treadling_repeats),
    totalWarpEnds: threading?.endsNeeded,
    threadingRepeatMode: preferCustomEnds ? 'custom' : (projectNotes.threading_repeat_mode || 'auto'),
    expandedWarpColors: threading?.expandedColors || null,
    totalPicksOverride: multiEnabled ? multiPlan.grandTotalPicks : null,
  });

  const activeRowDefs = multiEnabled
    ? ROWS.filter((row) => row.key !== 'planned_length' && row.key !== 'take_up')
    : ROWS;
  const rows = activeRowDefs
    .filter((row) => String(projectNotes[row.key] || '').trim())
    .map((row) => {
      const raw = projectNotes[row.key];
      const baseLabel = multiEnabled && row.key === 'ppi'
        ? (isMetric ? 'Default PPC' : 'Default PPI')
        : row.label(units);
      const value = row.length
        ? `${raw} ${unitShort}`
        : row.key === 'take_up' && takeUpMode !== 'percent'
          ? `${raw} ${unitLabel(takeUpMode)}`
          : row.key === 'take_up'
            ? `${raw}%`
            : raw;
      return { label: baseLabel, value };
    });

  // The reed sleying plan sits right under the reed it comes from.
  const doubleWidth = Boolean(projectNotes.double_width);
  const sley = sleyingPlan(projectNotes.epi, projectNotes.reed_dpi, {
    reedLength: projectNotes.reed_length,
    plannedWidth: projectNotes.planned_width,
    totalEnds: threading?.endsNeeded,
    preferTotalEnds: preferCustomEnds,
    units,
    doubleWidth,
  });
  if (sley) {
    const sleyText = sley.tooFine
      ? `Reed too fine for ${projectNotes.epi} ${isMetric ? 'EPC' : 'EPI'}`
      : sley.repeat.period === 1
        ? `${sley.base} end${sley.base === 1 ? '' : 's'} per dent`
        : `Sley ${sley.repeat.unit.join('-')} ends per dent · repeats every ${sley.repeat.period} dents`;
    const sleyRow = {
      label: 'Reed sley plan',
      value: sley.doubleWidth && !sley.tooFine
        ? `${sleyText} · Double-Width Sleying (Top + Bottom Layers)`
        : sleyText,
    };
    const reedIndex = rows.findIndex((row) => row.label === 'Reed DPI' || row.label === 'Reed DPC');
    if (reedIndex >= 0) rows.splice(reedIndex + 1, 0, sleyRow);
    else rows.push(sleyRow);
  }

  if (multiEnabled) {
    rows.push({
      label: 'Start fringe',
      value: `${multiPlan.outerStart.toFixed(1)} ${unitShort}`,
    });
    rows.push({
      label: 'End fringe',
      value: `${multiPlan.outerEnd.toFixed(1)} ${unitShort}`,
    });
    rows.push({
      label: 'Fixed gap between projects',
      value: `${formatLength(multiPlan.fixedGapLength, units)} · ${formatLength(multiPlan.dividerTotal, units)} (${multiPlan.gapCount} gap${multiPlan.gapCount === 1 ? '' : 's'})`,
    });
    if (length) rows.push({ label: 'Total warp length', value: formatLength(length.value, units) });
  } else {
    if (resolvedFringe.hasExplicit || resolvedFringe.fringeTotal > 0) {
      rows.push({ label: 'Start fringe', value: `${resolvedFringe.startFringe} ${unitShort}` });
      rows.push({ label: 'End fringe', value: `${resolvedFringe.endFringe} ${unitShort}` });
    }
    if (length) rows.push({ label: 'Length needed', value: formatLength(length.value, units) });
  }
  if (threadingDisplay) rows.push({ label: 'Threading repeats', value: threadingDisplay });
  if (threading?.repeatLength && (threading.isCustom || threading.nonRepeatedEnds > 0)) {
    rows.push({ label: 'Repeat length', value: `${threading.repeatLength} ends` });
  }
  if (threading?.nonRepeatedEnds > 0) {
    rows.push({ label: 'Non-repeated ends', value: `${threading.nonRepeatedEnds} ends` });
  }
  if (threading?.endsNeeded) rows.push({ label: 'Total ends', value: `${threading.endsNeeded} ends` });
  if (multiEnabled) {
    if (multiPlan.grandTotalPicks) {
      rows.push({ label: 'Grand total picks', value: `${multiPlan.grandTotalPicks.toLocaleString()} picks` });
    }
  } else if (treadlingDisplay) {
    rows.push({ label: 'Treadling repeats', value: treadlingDisplay });
  }

  const draftSett = normalizeSettConfig(projectNotes.sett_config);
  const hasDraftSett = draftSett.warpSett.length > 0 || draftSett.weftSett.length > 0;
  const hasMultiProjects = multiEnabled && multiPlan.projects.length > 0;
  if (!rows.length && !notes.trim() && !yarns.length && !hasMultiProjects && !hasDraftSett) return null;

  // Two columns of labels keep the printed notes wide and short.
  const half = Math.ceil(rows.length / 2);
  const columns = [rows.slice(0, half), rows.slice(half)].filter((column) => column.length);

  return (
    <div style={{ marginTop: 20, color: '#2d1f3d', minWidth: 420 }}>
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: 1.5,
          textTransform: 'uppercase',
          marginBottom: 8,
          paddingBottom: 4,
          borderBottom: '1px solid #e8d5e0',
        }}
      >
        Project Notes
      </div>

      {rows.length > 0 && (
        <div style={{ display: 'flex', gap: 28, alignItems: 'flex-start' }}>
          {columns.map((column, index) => (
            <div
              key={index}
              style={{
                display: 'grid',
                gridTemplateColumns: 'auto 1fr',
                columnGap: 12,
                rowGap: 4,
                fontSize: 13,
                flex: 1,
                minWidth: 0,
              }}
            >
              {column.map((row) => (
                <React.Fragment key={row.label}>
                  <span style={{ color: '#8a7080' }}>{row.label}</span>
                  <span style={{ whiteSpace: 'pre-wrap' }}>{row.value}</span>
                </React.Fragment>
              ))}
            </div>
          ))}
        </div>
      )}

      {hasMultiProjects && (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: '#8a7080' }}>
            Project types on this warp ({multiPlan.projects.length} type{multiPlan.projects.length === 1 ? '' : 's'} · {multiPlan.totalPieces} item{multiPlan.totalPieces === 1 ? '' : 's'})
          </div>
          <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12 }}>
            {multiPlan.projects.map((p, idx) => (
              <div key={p.id}>
                <strong>{idx + 1}. {p.quantity}× {p.name}</strong>
                {p.hasLength ? ` · ${formatLength(p.wovenPerPiece, units)} each` : ''}
                {p.effectivePpi ? ` · ${p.effectivePpi} ${isMetric ? 'PPC' : 'PPI'}${p.isPpiOverride ? ' (override)' : ''}` : ''}
                {p.totalPicks ? ` · ${p.totalPicks.toLocaleString()} picks` : ''}
              </div>
            ))}
          </div>
        </div>
      )}

      {hasDraftSett && (() => {
        const warpBlocks = getExpandedSettEntries(draftSett.warpSett, draftSett.warpMode);
        const warpTotal = warpBlocks.reduce((sum, b) => sum + b.count, 0);
        return (
          <div style={{ marginTop: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: '#8a7080' }}>
              Sett Sequence
            </div>
            {warpTotal > 0 && (
              <div style={{ marginTop: 4, display: 'flex', height: 14, width: '100%', borderRadius: 4, overflow: 'hidden', border: '1px solid #d8c4d0' }}>
                {warpBlocks.map((b, i) => (
                  <span
                    key={`${b.color}-${i}`}
                    style={{ width: `${(b.count / warpTotal) * 100}%`, background: b.color, display: 'block', height: '100%' }}
                  />
                ))}
              </div>
            )}
            <div style={{ marginTop: 3, fontSize: 11, color: '#5f4759', fontFamily: 'monospace' }}>
              Warp: {formatSettCompact(draftSett.warpSett, draftSett.warpMode)}
              {!draftSett.mirrorWeft && draftSett.weftSett.length > 0
                ? ` · Weft: ${formatSettCompact(draftSett.weftSett, draftSett.weftMode)}`
                : ''}
            </div>
          </div>
        );
      })()}

      {yarns.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: '#8a7080' }}>
            Yarns used
          </div>
          <div
            style={{
              marginTop: 4,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '4px 20px',
              fontSize: 12,
            }}
          >
            {yarns.map((row) => {
              const detail = (projectNotes.yarn_details || []).find((item) => item.color === row.color) || {};
              const spec = yarnSpec({
                wpi: detail.wpi,
                fiber: detail.fiber,
                construction: detail.construction,
              });
              const totalYards = (row.warpYards || 0) + (row.weftYards || 0);
              const totalMeters = row.meters || 0;
              const warpGrams = gramsFor(row.warpYards, spec);
              const weftGrams = gramsFor(row.weftYards, spec);
              return (
                <div key={row.color} style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ width: 10, height: 10, background: row.color, borderRadius: 2, display: 'inline-block' }} />
                  <span style={{ fontWeight: 600 }}>{detail.name || row.color}</span>
                  {(isMetric ? totalMeters : totalYards) ? (
                    <span style={{ fontWeight: 600 }}>
                      {isMetric
                        ? `≈ ${formatMeters(totalMeters)} m`
                        : `≈ ${Math.round(totalYards).toLocaleString()} yd`}
                    </span>
                  ) : null}
                  {warpGrams ? <span>warp ≈ {Math.round(warpGrams)} g</span> : null}
                  {weftGrams ? <span>weft ≈ {Math.round(weftGrams)} g</span> : null}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {notes.trim() && (
        <div
          style={{
            marginTop: rows.length || yarns.length ? 12 : 0,
            fontSize: 13,
            lineHeight: 1.5,
            whiteSpace: 'pre-wrap',
          }}
        >
          {notes}
        </div>
      )}
    </div>
  );
}
