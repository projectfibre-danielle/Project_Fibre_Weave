import { normalizeYarnColor, parseYarnEffect } from '@/lib/yarnEffects';
import {
  computeMultiProjectPlan,
  formatLength,
  formatMeters,
  lengthNeeded,
  normalizeCellDisplayMode,
  resolveStartEndFringe,
  stashGramsNeeded,
  totalPicksNeeded,
  treadlingRepeatPlan,
  unitLabel,
  yarnUsage,
} from '@/lib/projectMath';
import { assignBracketLanes, getRepeatDisplayValue, threadingRepeatPlan } from '@/lib/threadingRepeats';
import { sleyingPlan } from '@/lib/companionPlans';
import { computeDrawdownData, normalizeFoldSide, normalizeTreadleLayers } from '@/lib/drawdown';
import { APP_VERSION } from '@/lib/appVersion';

const CELL = 18;
const PAD = 28;
const GAP = 8;

function hslVarToCanvas(styles, name, fallback, alpha = null) {
  const raw = styles?.getPropertyValue(name)?.trim();
  if (!raw) return fallback;
  const parts = raw.split(/\s+/);
  if (parts.length < 3) return fallback;
  const [h, s, l] = parts;
  if (alpha !== null && alpha !== undefined) {
    return `hsla(${h}, ${s}, ${l}, ${alpha})`;
  }
  return `hsl(${h}, ${s}, ${l})`;
}

function readExportTheme() {
  if (typeof document === 'undefined') {
    return {
      isDark: false,
      uiStyle: 'classic',
      headingFont: '"Playwrite IT Moderna", ui-serif, Georgia, serif',
      bodyFont: '"IBM Plex Sans", system-ui, -apple-system, sans-serif',
      bg: '#ffffff',
      ink: '#2d1f3d',
      muted: '#8a7080',
      primary: '#e072a8',
      accentLine: '#e8b4c8',
      labelInk: '#8a4a68',
      badgeBorder: '#e8b4c8',
      badgeFill: '#ffffff',
      badgeText: '#8a4a68',
      rule: '#e8d5e0',
      border: 'rgba(45, 31, 61, 0.22)',
      cellGridLine: 'rgba(45, 31, 61, 0.14)',
      seam: 'rgba(0, 0, 0, 0.25)',
      thread: '#3b2a47',
      tieUp: '#e072a8',
      sunk: '#6a4a99',
      treadle: '#784cb0',
      tieUpText: '#ffffff',
      bracket: '#2d1f3d',
    };
  }

  const root = document.documentElement;
  const styles = getComputedStyle(root);
  const isDark = root.classList.contains('dark');
  const uiStyle = root.dataset.ui === 'kraken' ? 'kraken' : 'classic';

  const headingFont =
    styles.getPropertyValue('--font-heading').trim() ||
    (uiStyle === 'kraken'
      ? '"DotGothic16", ui-sans-serif, system-ui, sans-serif'
      : '"Playwrite IT Moderna", ui-serif, Georgia, serif');
  const bodyFont =
    styles.getPropertyValue('--font-body').trim() ||
    '"IBM Plex Sans", system-ui, -apple-system, sans-serif';

  // PNG sheets always print on crisp white paper while preserving the active UI's fonts and box colors.
  const bg = '#ffffff';
  const primary = hslVarToCanvas(styles, '--primary', '#e072a8');

  const ink = isDark
    ? (uiStyle === 'kraken' ? '#0a0a0a' : '#2d1f3d')
    : hslVarToCanvas(styles, '--foreground', '#2d1f3d');

  const muted = isDark
    ? (uiStyle === 'kraken' ? '#3d4f42' : '#8a7080')
    : hslVarToCanvas(styles, '--muted-foreground', '#8a7080');

  const labelInk = isDark
    ? (uiStyle === 'kraken' ? 'hsl(135, 80%, 26%)' : '#8a4a68')
    : (uiStyle === 'kraken'
      ? ink
      : '#8a4a68');

  const border = isDark
    ? (uiStyle === 'kraken' ? 'hsla(135, 55%, 24%, 0.45)' : 'rgba(45, 31, 61, 0.28)')
    : hslVarToCanvas(styles, '--border', 'rgba(45, 31, 61, 0.25)', 0.95);

  const cellGridLine = isDark
    ? (uiStyle === 'kraken' ? 'hsla(135, 55%, 24%, 0.2)' : 'rgba(45, 31, 61, 0.16)')
    : hslVarToCanvas(styles, '--border', 'rgba(45, 31, 61, 0.14)', 0.55);

  const rule = isDark
    ? (uiStyle === 'kraken' ? 'hsla(135, 45%, 30%, 0.35)' : '#e8d5e0')
    : hslVarToCanvas(styles, '--border', '#e8d5e0', 0.85);

  return {
    isDark,
    uiStyle,
    headingFont,
    bodyFont,
    bg,
    ink,
    muted,
    primary,
    accentLine: isDark && uiStyle === 'kraken' ? 'hsl(135, 85%, 34%)' : primary,
    labelInk,
    badgeBorder:
      uiStyle === 'kraken'
        ? (isDark ? 'hsl(135, 85%, 34%)' : primary)
        : (isDark ? '#e8b4c8' : hslVarToCanvas(styles, '--primary', '#e8b4c8', 0.7)),
    badgeFill: '#ffffff',
    badgeText:
      uiStyle === 'kraken'
        ? ink
        : '#8a4a68',
    rule,
    border,
    cellGridLine,
    seam: 'rgba(0, 0, 0, 0.25)',
    thread: hslVarToCanvas(styles, '--thread-fill', '#3b2a47'),
    tieUp: hslVarToCanvas(styles, '--tieup-fill', '#e072a8'),
    sunk: hslVarToCanvas(styles, '--tieup-sunk-fill', '#6a4a99'),
    treadle: hslVarToCanvas(styles, '--treadling-fill', '#784cb0'),
    tieUpText: hslVarToCanvas(styles, '--tieup-text', '#ffffff'),
    bracket: hslVarToCanvas(styles, '--bracket-ink', '#2d1f3d'),
  };
}

async function ensureExportFontsReady() {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await document.fonts.ready;
    await Promise.allSettled([
      document.fonts.load('400 22px "DotGothic16"'),
      document.fonts.load('400 22px "Playwrite IT Moderna"'),
      document.fonts.load('400 12px "IBM Plex Sans"'),
      document.fonts.load('600 12px "IBM Plex Sans"'),
      document.fonts.load('700 12px "IBM Plex Sans"'),
    ]);
  } catch {
    // Proceed cleanly if FontFaceSet.load throws in a restricted environment
  }
}

function drawYarnCell(ctx, x, y, w, h, value) {
  const effect = parseYarnEffect(value);
  if (effect.mode === 'marled') {
    // Diagonal split matching linear-gradient(135deg, A 0 50%, B 50% 100%)
    ctx.fillStyle = effect.colorA;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = effect.colorB;
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (effect.mode === 'ombre') {
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, effect.colorA);
    grad.addColorStop(1, effect.colorB);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    return;
  }
  ctx.fillStyle = value || '#2d1f3d';
  ctx.fillRect(x, y, w, h);
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth) {
  const lines = [];
  String(text || '').split(/\r?\n/).forEach((paragraph) => {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines.push('');
      return;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const next = `${current} ${words[i]}`;
      if (ctx.measureText(next).width <= maxWidth) {
        current = next;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  });
  return lines;
}

export const DEFAULT_PNG_NOTE_SECTIONS = {
  specs: true,
  reedSley: true,
  repeatsTotals: true,
  projects: true,
  yarnsUsed: true,
  freeNotes: true,
};

function normalizeNoteSections(input) {
  if (!input || typeof input !== 'object') return { ...DEFAULT_PNG_NOTE_SECTIONS };
  return {
    specs: input.specs !== false,
    reedSley: input.reedSley !== false,
    repeatsTotals: input.repeatsTotals !== false,
    projects: input.projects !== false,
    yarnsUsed: input.yarnsUsed !== false,
    freeNotes: input.freeNotes !== false,
  };
}

function drawHighlightedSegments(ctx, segments, startX, y, maxWidth, defaultFont, boldFont, theme) {
  const tokens = [];
  segments.forEach((seg) => {
    const parts = String(seg.text || '').split(/(\s+)/).filter((p) => p.length > 0);
    parts.forEach((part) => {
      tokens.push({ text: part, highlight: Boolean(seg.highlight) });
    });
  });

  const lineHeight = 16;
  const placed = [];
  let lineTokens = [];
  let lineW = 0;

  tokens.forEach((tok) => {
    ctx.font = tok.highlight ? boldFont : defaultFont;
    const tw = ctx.measureText(tok.text).width;
    const isSpace = /^\s+$/.test(tok.text);
    if (isSpace && lineTokens.length === 0) return;
    if (!isSpace && lineTokens.length > 0 && lineW + tw > maxWidth) {
      placed.push(lineTokens);
      lineTokens = [];
      lineW = 0;
    }
    lineTokens.push({ ...tok, w: tw });
    lineW += tw;
  });
  if (lineTokens.length > 0) placed.push(lineTokens);

  if (ctx.__measureOnly) return Math.max(1, placed.length);

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  placed.forEach((line, lineIdx) => {
    let lx = startX;
    const ly = y + lineIdx * lineHeight;
    line.forEach((tok) => {
      ctx.font = tok.highlight ? boldFont : defaultFont;
      ctx.fillStyle = tok.highlight ? theme.labelInk : theme.ink;
      ctx.fillText(tok.text, lx, ly);
      lx += tok.w;
    });
  });
  return Math.max(1, placed.length);
}

// Fallback compute kept clean via shared computeDrawdownData imported above.

function buildNotesData({
  projectNotes = {},
  notes = '',
  warpEnds,
  weftPicks,
  warpColors,
  weftColors,
  threadingBrackets = [],
  stash = [],
  noteSections = DEFAULT_PNG_NOTE_SECTIONS,
}) {
  const sections = normalizeNoteSections(noteSections);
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
  const totalPicks = totalPicksNeeded({ weftPicks, treadlingRepeats: treadling?.total });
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

  const defs = multiEnabled
    ? [
        { key: 'epi', label: isMetric ? 'EPC' : 'EPI' },
        { key: 'ppi', label: isMetric ? 'Default PPC' : 'Default PPI' },
        { key: 'reed_dpi', label: isMetric ? 'Reed DPC' : 'Reed DPI' },
        { key: 'reed_length', label: 'Reed length', length: true },
        { key: 'planned_width', label: 'Planned weaving width', length: true },
        { key: 'loom_waste', label: 'Estimated loom waste', length: true },
      ]
    : [
        { key: 'epi', label: isMetric ? 'EPC' : 'EPI' },
        { key: 'ppi', label: isMetric ? 'PPC' : 'PPI' },
        { key: 'reed_dpi', label: isMetric ? 'Reed DPC' : 'Reed DPI' },
        { key: 'reed_length', label: 'Reed length', length: true },
        { key: 'planned_width', label: 'Planned weaving width', length: true },
        { key: 'planned_length', label: 'Needed finished length', length: true },
        { key: 'loom_waste', label: 'Estimated loom waste', length: true },
        { key: 'take_up', label: 'Estimated take up' },
      ];

  const rows = defs
    .filter((row) => String(projectNotes[row.key] || '').trim())
    .map((row) => {
      const raw = projectNotes[row.key];
      const value = row.length
        ? `${raw} ${unitShort}`
        : row.key === 'take_up' && takeUpMode !== 'percent'
          ? `${raw} ${unitLabel(takeUpMode)}`
          : row.key === 'take_up'
            ? `${raw}%`
            : raw;
      return { label: row.label, value, section: 'specs' };
    });

  if (!multiEnabled && (resolvedFringe.hasExplicit || resolvedFringe.fringeTotal > 0)) {
    rows.push({
      label: 'Start fringe',
      value: `${resolvedFringe.startFringe} ${unitShort}`,
      section: 'specs',
    });
    rows.push({
      label: 'End fringe',
      value: `${resolvedFringe.endFringe} ${unitShort}`,
      section: 'specs',
    });
  }

  const sley = sleyingPlan(projectNotes.epi, projectNotes.reed_dpi, {
    reedLength: projectNotes.reed_length,
    plannedWidth: projectNotes.planned_width,
    totalEnds: threading?.endsNeeded,
    preferTotalEnds: preferCustomEnds,
    units,
    doubleWidth: Boolean(projectNotes.double_width),
  });
  if (sley) {
    const baseText = sley.tooFine
      ? `Reed too fine (${projectNotes.epi} ${isMetric ? 'EPC' : 'EPI'})`
      : sley.repeat.period === 1
        ? `${sley.base} end${sley.base === 1 ? '' : 's'}/dent`
        : `${sley.repeat.unit.join('-')} ends/dent`;
    const doubleText = sley.doubleWidth && !sley.tooFine ? ' · Double-Width Sleying (Top + Bottom Layers)' : '';
    const centerText =
      sley.centering && sley.centering.leftEmptyDents !== null && !sley.centering.reedTooShort
        ? ` · ${sley.centering.leftEmptyDents}L / ${sley.centering.rightEmptyDents}R empty`
        : '';
    const sleyRow = {
      label: 'Reed sley plan',
      value: `${baseText}${doubleText}${centerText}`,
      section: 'reedSley',
    };
    const reedIndex = rows.findIndex((r) => r.label === 'Reed length' || r.label === 'Reed DPI' || r.label === 'Reed DPC');
    if (reedIndex >= 0) rows.splice(reedIndex + 1, 0, sleyRow);
    else rows.push(sleyRow);
  }

  if (multiEnabled) {
    rows.push({
      label: 'Start fringe',
      value: `${multiPlan.outerStart.toFixed(1)} ${unitShort}`,
      section: 'specs',
    });
    rows.push({
      label: 'End fringe',
      value: `${multiPlan.outerEnd.toFixed(1)} ${unitShort}`,
      section: 'specs',
    });
    rows.push({
      label: 'Fixed gap between projects',
      value: `${formatLength(multiPlan.fixedGapLength, units)} (${multiPlan.seamCount} gap${multiPlan.seamCount === 1 ? '' : 's'} = ${formatLength(multiPlan.dividerTotal, units)})`,
      section: 'projects',
    });
    if (length) rows.push({ label: 'Total warp length', value: formatLength(length.value, units), section: 'specs' });
  } else if (length) {
    rows.push({ label: 'Length needed', value: formatLength(length.value, units), section: 'specs' });
  }
  if (threadingDisplay) rows.push({ label: 'Threading repeats', value: threadingDisplay, section: 'repeatsTotals' });
  if (threading?.repeatLength && (threading.isCustom || threading.nonRepeatedEnds > 0)) {
    rows.push({ label: 'Repeat length', value: `${threading.repeatLength} ends`, section: 'repeatsTotals' });
  }
  if (threading?.nonRepeatedEnds > 0) {
    rows.push({ label: 'Non-repeated ends', value: `${threading.nonRepeatedEnds} ends`, section: 'repeatsTotals' });
  }
  if (threading?.endsNeeded) rows.push({ label: 'Total Ends', value: `${threading.endsNeeded} ends`, section: 'repeatsTotals' });
  if (multiEnabled) {
    if (multiPlan.grandTotalPicks) {
      rows.push({ label: 'Grand Total Picks', value: `${multiPlan.grandTotalPicks.toLocaleString()} picks`, section: 'repeatsTotals' });
    }
    if (multiPlan.projects.length > 0) {
      const listSummary = multiPlan.projects
        .map((p) => `${p.quantity}× ${p.name}${p.hasLength ? ` (${p.wovenPerPiece}${unitShort}` : ''}${p.effectivePpi ? `${p.hasLength ? ', ' : ' ('}${p.effectivePpi} ${isMetric ? 'PPC' : 'PPI'})` : (p.hasLength ? ')' : '')}`)
        .join(' · ');
      rows.push({ label: `Project types (${multiPlan.totalPieces} items)`, value: listSummary, section: 'projects' });
    }
  } else {
    if (treadlingDisplay) rows.push({ label: 'Treadling repeats', value: treadlingDisplay, section: 'repeatsTotals' });
    if (totalPicks) rows.push({ label: 'Total Picks', value: `${totalPicks.toLocaleString()} picks`, section: 'repeatsTotals' });
  }

  const filteredRows = rows.filter((r) => sections[r.section] !== false);
  const filteredYarns = sections.yarnsUsed ? yarns : [];
  const filteredNotes = sections.freeNotes ? String(notes || '').trim() : '';

  return {
    units,
    rows: filteredRows,
    yarns: filteredYarns,
    stash,
    notes: filteredNotes,
    details: projectNotes.yarn_details || [],
  };
}

/**
 * Render the current weaving draft directly on an off-screen HTML5 Canvas
 * and return a PNG Blob. Avoids html2canvas DOM cloning overhead so Firefox
 * on Linux Mint and iOS Safari remain fast and responsive.
 */
export async function exportDraftPng({
  draft,
  title = 'Untitled Draft',
  notes = '',
  projectNotes = {},
  stash = [],
  sinkingShaft = false,
  countermarch = false,
  multipleTreadles = false,
  doubleWidth: doubleWidthProp,
  foldSide: foldSideProp,
  threadingBrackets = [],
  treadlingBrackets = [],
  treadlingRepeatParts = null,
  exportMode = 'draft_and_notes',
  noteSections = DEFAULT_PNG_NOTE_SECTIONS,
}) {
  const normalizedExportMode =
    exportMode === 'draft_only' || exportMode === 'notes_only'
      ? exportMode
      : 'draft_and_notes';
  const includeDraft = normalizedExportMode !== 'notes_only';
  const includeNotes = normalizedExportMode !== 'draft_only';
  const resolvedNoteSections = normalizeNoteSections(noteSections);

  const { shafts, treadles, warpEnds, weftPicks } = draft;
  const doubleWidth = doubleWidthProp !== undefined ? Boolean(doubleWidthProp) : Boolean(projectNotes?.double_width);
  const foldSide = normalizeFoldSide(foldSideProp !== undefined ? foldSideProp : projectNotes?.fold_side);
  const treadleLayers = normalizeTreadleLayers(draft.treadleLayers, treadles);
  const cellDisplayMode = normalizeCellDisplayMode(projectNotes?.cell_display_mode);
  await ensureExportFontsReady();
  const theme = readExportTheme();
  const fontStack = theme.bodyFont;
  const headingStack = theme.headingFont;

  // Measure helper canvas
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');

  const badges = [
    countermarch && 'Countermarch Loom',
    sinkingShaft && 'Sinking Shaft Loom',
    !countermarch && multipleTreadles && 'Tabletop / multiple treadles',
    doubleWidth && `Double Width · Fold: ${foldSide === 'right' ? 'Right' : 'Left'}`,
  ].filter(Boolean);

  const threadingW = warpEnds * CELL;
  const threadingH = shafts * CELL;
  const tieUpW = treadles * CELL;
  const drawdownW = threadingW;
  const treadlingH = weftPicks * CELL;

  const drawdownData = computeDrawdownData({
    threading: draft.threading,
    tieUp: draft.tieUp,
    tieUpStates: draft.tieUpStates,
    treadling: draft.treadling,
    warpEnds,
    weftPicks,
    shafts,
    treadles,
    sinkingShaft,
    countermarch,
    doubleWidth,
    treadleLayers,
    foldSide,
    mirror: true,
  });
  const topCols = drawdownData.top.endIndices.length;
  const topRows = drawdownData.top.pickIndices.length;
  const bottomCols = drawdownData.bottom.endIndices.length;
  const bottomRows = drawdownData.bottom.pickIndices.length;
  const splitDrawdownW = drawdownData.filtered ? (bottomCols + topCols) * CELL : drawdownW;
  const splitDrawdownH = drawdownData.filtered ? (topRows + bottomRows) * CELL : treadlingH;

  const positionedThreadingBrackets = assignBracketLanes(threadingBrackets);
  const hBracketLanes = positionedThreadingBrackets.length
    ? Math.max(...positionedThreadingBrackets.map((b) => b.lane || 0)) + 1
    : 0;
  const hBracketsH = hBracketLanes * 22;

  const positionedTreadlingBrackets = assignBracketLanes(treadlingBrackets);
  const vBracketLanes = positionedTreadlingBrackets.length
    ? Math.max(...positionedTreadlingBrackets.map((b) => b.lane || 0)) + 1
    : 0;
  const hasVBrackets = positionedTreadlingBrackets.length > 0;
  const partialRows =
    treadlingRepeatParts && treadlingRepeatParts.full >= 1 && treadlingRepeatParts.partial > 0.01
      ? Math.max(1, Math.round(weftPicks * treadlingRepeatParts.partial))
      : 0;
  const hasAutoVBrackets = Boolean(treadlingRepeatParts && treadlingRepeatParts.full >= 1);
  const rightBracketsW = (hasVBrackets ? vBracketLanes * 34 + 2 : 0) + (hasAutoVBrackets ? (partialRows > 0 ? 52 : 28) : 0);

  const warpBarBlockH = 14 + CELL + 6; // label + bar + gap
  const threadingBlockH = threadingH + 16; // grid + label
  const topLeftH = hBracketsH + warpBarBlockH + threadingBlockH;

  const loomModeLines = (sinkingShaft ? 1 : 0) + (countermarch ? 1 : 0) + (doubleWidth ? 1 : 0);
  const treadleNumBarH = CELL + 4;
  const treadleLayerBarH = doubleWidth ? CELL + 4 : 0;
  const topRightH = loomModeLines * 16 + treadleLayerBarH + treadleNumBarH + threadingH + 16;
  const topRowH = Math.max(topLeftH, topRightH);

  const draftTotalW = drawdownW + GAP + Math.max(tieUpW, treadles * CELL) + GAP + CELL + (rightBracketsW ? GAP + rightBracketsW : 0);
  const contentW = includeDraft ? Math.max(620, draftTotalW) : 700;

  // Measure wrapped badge rows so header pills never clip or collide
  const badgeRows = [];
  if (badges.length) {
    mctx.font = `600 10px ${fontStack}`;
    let curRow = [];
    let curW = 0;
    badges.forEach((badge) => {
      const bw = mctx.measureText(badge).width + 18;
      if (curRow.length > 0 && curW + 6 + bw > contentW) {
        badgeRows.push(curRow);
        curRow = [{ label: badge, w: bw }];
        curW = bw;
      } else {
        if (curRow.length > 0) curW += 6;
        curRow.push({ label: badge, w: bw });
        curW += bw;
      }
    });
    if (curRow.length > 0) badgeRows.push(curRow);
  }

  // Header geometry
  let headerH = 34;
  if (badgeRows.length) headerH += badgeRows.length * 24 + 2;
  headerH += 16;

  const hasSplitContent = (topCols > 0 && topRows > 0) || (bottomCols > 0 && bottomRows > 0);
  const emptyFilteredHintH = drawdownData.filtered && !hasSplitContent ? 64 : 0;
  const edgeHeaderH = doubleWidth ? 20 : 0;
  const bottomRowH = 16 + edgeHeaderH + Math.max(splitDrawdownH, emptyFilteredHintH, treadlingH);

  // Notes geometry (pre-wrapped per column so wide values like Double Width sleying never overlap)
  const notesData = includeNotes
    ? buildNotesData({
        projectNotes: { ...projectNotes, double_width: doubleWidth },
        notes,
        warpEnds,
        weftPicks,
        warpColors: draft.warpColors,
        weftColors: draft.weftColors,
        threadingBrackets,
        stash,
        noteSections: resolvedNoteSections,
      })
    : { units: projectNotes?.units || 'in', rows: [], yarns: [], stash: [], notes: '', details: [] };
  const hasNotes =
    includeNotes && (notesData.rows.length > 0 || notesData.yarns.length > 0 || notesData.notes.length > 0);

  const notesColGap = 28;
  const notesColW = (contentW - notesColGap) / 2;
  const notesLabelW = 148;
  const notesValMaxW = Math.max(96, notesColW - notesLabelW);

  let wrappedNoteCols = [[], []];
  let notesRowsHeight = 0;
  if (notesData.rows.length) {
    const half = Math.ceil(notesData.rows.length / 2);
    const rawCols = [notesData.rows.slice(0, half), notesData.rows.slice(half)];
    mctx.font = `600 12px ${fontStack}`;
    const colHeights = [0, 0];
    wrappedNoteCols = rawCols.map((colRows, colIdx) =>
      colRows.map((row) => {
        const valLines = wrapLines(mctx, String(row.value), notesValMaxW);
        const lineCount = Math.max(1, valLines.length);
        const rowH = lineCount * 16 + 4;
        colHeights[colIdx] += rowH;
        return { label: row.label, valLines, rowH };
      })
    );
    notesRowsHeight = Math.max(colHeights[0], colHeights[1]) + 10;
  }

  let wrappedYarnLines = [];
  let yarnsSectionH = 0;
  if (notesData.yarns.length) {
    yarnsSectionH += 18;
    mctx.__measureOnly = true;
    wrappedYarnLines = notesData.yarns.map((row) => {
      const targetColor = normalizeYarnColor(row.color);
      const detail =
        notesData.details.find((item) => normalizeYarnColor(item.color) === targetColor) || {};
      const stashItem = detail.stash_id
        ? (notesData.stash || []).find((entry) => entry.id === detail.stash_id)
        : null;
      const stashSource = stashItem || (detail.stash_id ? detail : null);
      const totalYards = (row.warpYards || 0) + (row.weftYards || 0);
      const totalMeters = row.meters || 0;
      const warpGrams = stashGramsNeeded(row.warpYards, stashSource);
      const weftGrams = stashGramsNeeded(row.weftYards, stashSource);
      const isCm = notesData.units === 'cm';
      const warpText = isCm
        ? (row.warpMeters ? `≈ ${formatMeters(row.warpMeters)} m` : '')
        : (row.warpYards ? `≈ ${Math.round(row.warpYards).toLocaleString()} yd` : '');
      const weftText = isCm
        ? (row.weftMeters ? `≈ ${formatMeters(row.weftMeters)} m` : '')
        : (row.weftYards ? `≈ ${Math.round(row.weftYards).toLocaleString()} yd` : '');
      const totalText = isCm
        ? (totalMeters ? `≈ ${formatMeters(totalMeters)} m` : '')
        : (totalYards ? `≈ ${Math.round(totalYards).toLocaleString()} yd` : '');

      const segments = [{ text: `${detail.name || row.color}`, highlight: false }];
      if (warpText) {
        segments.push({ text: '  ·  ', highlight: false });
        segments.push({
          text: `Warp ${warpText}${warpGrams ? ` (${Math.round(warpGrams)} g)` : ''}`,
          highlight: true,
        });
      }
      if (weftText) {
        segments.push({ text: '  ·  ', highlight: false });
        segments.push({
          text: `Weft ${weftText}${weftGrams ? ` (${Math.round(weftGrams)} g)` : ''}`,
          highlight: true,
        });
      }
      if (totalText) {
        segments.push({ text: '  ·  ', highlight: false });
        segments.push({ text: `Total ${totalText}`, highlight: false });
      }
      const lineCount = drawHighlightedSegments(
        mctx,
        segments,
        0,
        0,
        contentW - 18,
        `500 11px ${fontStack}`,
        `700 11px ${fontStack}`,
        theme
      );
      const itemH = Math.max(1, lineCount) * 16 + 4;
      yarnsSectionH += itemH;
      return { color: row.color, segments, itemH };
    });
    mctx.__measureOnly = false;
    yarnsSectionH += 6;
  }

  let notesH = 0;
  let wrappedNoteLines = [];
  if (hasNotes) {
    notesH += 26; // section title + divider
    notesH += notesRowsHeight;
    notesH += yarnsSectionH;
    if (notesData.notes) {
      mctx.font = `12px ${fontStack}`;
      wrappedNoteLines = wrapLines(mctx, notesData.notes, contentW);
      notesH += wrappedNoteLines.length * 17 + 8;
    }
  }

  const footerH = 36;
  const totalW = contentW + PAD * 2;
  const draftBlockH = includeDraft ? topRowH + 10 + bottomRowH : 0;
  const notesGap = hasNotes ? (includeDraft ? 20 : 4) : 0;
  const totalH = PAD + headerH + draftBlockH + notesGap + (hasNotes ? notesH : 0) + footerH + PAD;

  // Scale up to 2x when dimensions fit comfortably inside browser canvas limits
  const maxDim = Math.max(totalW, totalH);
  const scale = maxDim * 2 <= 6400 ? 2 : maxDim <= 6400 ? 1 : 6400 / maxDim;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(totalW * scale);
  canvas.height = Math.round(totalH * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // Active theme background
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, totalW, totalH);

  let y = PAD;

  // ── Header ────────────────────────────────────────────────────────────────
  ctx.fillStyle = theme.ink;
  ctx.font = `400 22px ${headingStack}`;
  ctx.textBaseline = 'top';
  ctx.fillText(title || 'Untitled Draft', PAD, y);
  y += 34;

  if (badgeRows.length) {
    ctx.font = `600 10px ${fontStack}`;
    badgeRows.forEach((row) => {
      let bx = PAD;
      row.forEach((badge) => {
        drawRoundedRect(ctx, bx, y, badge.w, 20, 10);
        ctx.fillStyle = theme.badgeFill;
        ctx.fill();
        ctx.strokeStyle = theme.badgeBorder;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = theme.badgeText;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillText(badge.label, bx + 9, y + 10);
        bx += badge.w + 6;
      });
      y += 24;
    });
    y += 2;
  }

  ctx.fillStyle = theme.accentLine;
  ctx.fillRect(PAD, y + 2, 48, 2);
  y += 16;

  // ── Top & Bottom Draft Grids ──────────────────────────────────────────────
  if (includeDraft) {
    // ── Top Row: Threading + Tie-up ─────────────────────────────────────────
    const leftX = PAD;
    const rightX = PAD + drawdownW + GAP;
    const topRowBottom = y + topRowH;

  // Threading grid sits at bottom of top row
  const threadingLabelY = topRowBottom - 13;
  const threadingY = topRowBottom - 16 - threadingH;
  const warpBarY = threadingY - 6 - CELL;
  const warpLabelY = warpBarY - 13;

  // Repeat brackets above warp colors (mirrored right-to-left, flipped)
  if (positionedThreadingBrackets.length) {
    const bracketsTop = warpLabelY - 6 - hBracketsH;
    ctx.strokeStyle = theme.bracket;
    ctx.fillStyle = theme.bracket;
    ctx.lineWidth = 1.75;
    ctx.font = `600 9px ${fontStack}`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';

    positionedThreadingBrackets.forEach((b) => {
      const span = Math.max(0, b.end - b.start + 1);
      if (!span) return;
      const bx = leftX + (warpEnds - 1 - b.end) * CELL;
      const bw = span * CELL;
      const by = bracketsTop + (b.lane || 0) * 22;
      ctx.beginPath();
      ctx.moveTo(bx + 1, by + 6);
      ctx.lineTo(bx + 1, by + 1);
      ctx.lineTo(bx + bw - 1, by + 1);
      ctx.lineTo(bx + bw - 1, by + 6);
      ctx.stroke();
      ctx.fillText(b.label || `${b.count}x`, bx + bw / 2, by + 8);
    });
    ctx.textAlign = 'left';
  }

  // Warp colors label & mirrored bar
  ctx.fillStyle = theme.muted;
  ctx.font = `600 9px ${fontStack}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'center';
  ctx.fillText('WARP COLORS', leftX + threadingW / 2, warpLabelY);

  for (let col = 0; col < warpEnds; col++) {
    const end = warpEnds - 1 - col;
    drawYarnCell(ctx, leftX + col * CELL, warpBarY, CELL, CELL, draft.warpColors[end] || theme.thread);
  }
  ctx.lineWidth = 1;
  for (let col = 1; col < warpEnds; col++) {
    const xPos = leftX + col * CELL;
    ctx.strokeStyle = 'rgba(16, 10, 24, 0.85)';
    ctx.beginPath();
    ctx.moveTo(xPos - 0.5, warpBarY + 0.5);
    ctx.lineTo(xPos - 0.5, warpBarY + CELL - 0.5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.moveTo(xPos + 0.5, warpBarY + 0.5);
    ctx.lineTo(xPos + 0.5, warpBarY + CELL - 0.5);
    ctx.stroke();
  }
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(leftX, warpBarY, threadingW, CELL);

  const drawPatternSymbol = (cx, cy, fill, symbol) => {
    if (cellDisplayMode === 'box') {
      ctx.fillStyle = fill;
      ctx.fillRect(cx, cy, CELL, CELL);
      return;
    }
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = fill;
    ctx.fillRect(cx, cy, CELL, CELL);
    ctx.restore();
    if (symbol) {
      ctx.fillStyle = theme.ink;
      const fontSize = symbol === 'x' ? 11 : symbol.length >= 2 ? 9 : 10;
      ctx.font = `700 ${fontSize}px ${fontStack}`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText(symbol, cx + CELL / 2, cy + CELL / 2 + (symbol === 'x' ? 0 : 0.5));
    }
  };

  // Threading grid (mirrored right-to-left, shaft 1 at bottom)
  for (let r = 0; r < shafts; r++) {
    const shaft = shafts - 1 - r;
    for (let col = 0; col < warpEnds; col++) {
      const end = warpEnds - 1 - col;
      const cx = leftX + col * CELL;
      const cy = threadingY + r * CELL;
      if (draft.threading[end]?.[shaft]) {
        const symbol = cellDisplayMode === 'x' ? 'x' : String(shaft + 1);
        drawPatternSymbol(cx, cy, theme.thread, symbol);
      }
      ctx.strokeStyle = theme.cellGridLine;
      ctx.lineWidth = 0.5;
      ctx.strokeRect(cx, cy, CELL, CELL);
    }
  }
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(leftX, threadingY, threadingW, threadingH);

  ctx.fillStyle = theme.labelInk;
  ctx.font = `600 10px ${fontStack}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'center';
  ctx.fillText('THREADING', leftX + threadingW / 2, threadingLabelY);

  // Tie-up (top right) with treadle numbers (and optional T / B bar above) and loom mode labels above that
  const tieUpY = threadingY;
  const treadleNumBarY = tieUpY - 4 - CELL;
  const layerBarY = treadleNumBarY - 4 - CELL;
  let modeLabelY = (doubleWidth ? layerBarY : treadleNumBarY) - 14;
  ctx.font = `600 9px ${fontStack}`;
  ctx.fillStyle = theme.labelInk;
  ctx.textAlign = 'left';
  if (doubleWidth) {
    ctx.fillText(`✓ Double Width (Fold: ${foldSide === 'right' ? 'R' : 'L'})`, rightX, modeLabelY);
    modeLabelY -= 14;
  }
  if (countermarch) {
    ctx.fillText('✓ Countermarch Loom', rightX, modeLabelY);
    modeLabelY -= 14;
  }
  if (sinkingShaft) {
    ctx.fillText('✓ Sinking Shaft Loom', rightX, modeLabelY);
  }

  // T / B treadle layer bar directly above Treadle numbers when Double Width is active
  if (doubleWidth) {
    for (let t = 0; t < treadles; t++) {
      const layer = treadleLayers[t] === 'B' ? 'B' : 'T';
      const lx = rightX + t * CELL;
      ctx.fillStyle = layer === 'T' ? theme.primary : '#ffffff';
      ctx.fillRect(lx, layerBarY, CELL, CELL);
      ctx.strokeStyle = theme.cellGridLine;
      ctx.lineWidth = 0.5;
      ctx.strokeRect(lx, layerBarY, CELL, CELL);
      ctx.fillStyle = layer === 'T' ? '#ffffff' : theme.muted;
      ctx.font = `700 10px ${fontStack}`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText(layer, lx + CELL / 2, layerBarY + CELL / 2 + 0.5);
    }
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(rightX, layerBarY, tieUpW, CELL);
  }

  // Treadle number header bar directly above Tie-up columns
  for (let t = 0; t < treadles; t++) {
    const nx = rightX + t * CELL;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.03)';
    ctx.fillRect(nx, treadleNumBarY, CELL, CELL);
    ctx.strokeStyle = theme.cellGridLine;
    ctx.lineWidth = 0.5;
    ctx.strokeRect(nx, treadleNumBarY, CELL, CELL);
    ctx.fillStyle = theme.ink;
    ctx.font = `600 ${t + 1 >= 10 ? 9 : 10}px ${fontStack}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(String(t + 1), nx + CELL / 2, treadleNumBarY + CELL / 2 + 0.5);
  }
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(rightX, treadleNumBarY, tieUpW, CELL);

  for (let r = 0; r < shafts; r++) {
    const shaft = shafts - 1 - r;
    for (let t = 0; t < treadles; t++) {
      const cx = rightX + t * CELL;
      const cy = tieUpY + r * CELL;
      if (countermarch) {
        const val = draft.tieUpStates?.[t]?.[shaft] || 0;
        if (val > 0) {
          if (val === 2) {
            ctx.fillStyle = theme.sunk;
            ctx.fillRect(cx, cy, CELL, CELL);
            ctx.fillStyle = '#ffffff';
            ctx.font = `700 10px ${fontStack}`;
            ctx.textBaseline = 'middle';
            ctx.textAlign = 'center';
            ctx.fillText('X', cx + CELL / 2, cy + CELL / 2 + 0.5);
          } else if (cellDisplayMode === 'box') {
            ctx.fillStyle = theme.tieUp;
            ctx.fillRect(cx, cy, CELL, CELL);
            ctx.fillStyle = theme.tieUpText;
            ctx.font = `700 10px ${fontStack}`;
            ctx.textBaseline = 'middle';
            ctx.textAlign = 'center';
            ctx.fillText('O', cx + CELL / 2, cy + CELL / 2 + 0.5);
          } else {
            const symbol = cellDisplayMode === 'x' ? 'x' : String(shaft + 1);
            drawPatternSymbol(cx, cy, theme.tieUp, symbol);
          }
        }
      } else if (draft.tieUp[t]?.[shaft]) {
        const symbol = cellDisplayMode === 'x' ? 'x' : String(shaft + 1);
        drawPatternSymbol(cx, cy, theme.tieUp, symbol);
      }
      ctx.strokeStyle = theme.cellGridLine;
      ctx.lineWidth = 0.5;
      ctx.strokeRect(cx, cy, CELL, CELL);
    }
  }
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(rightX, tieUpY, tieUpW, threadingH);

  ctx.fillStyle = theme.labelInk;
  ctx.font = `600 10px ${fontStack}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'center';
  ctx.fillText('TIE-UP', rightX + tieUpW / 2, threadingLabelY);

  // ── Bottom Row: Drawdown + Treadling + Weft + Brackets ────────────────────
  const bottomY = topRowBottom + 10;
  const gridStartY = bottomY + 16 + edgeHeaderH;

  // Labels (ensure Drawdown label never spills onto Treadling on narrow drafts)
  ctx.fillStyle = theme.labelInk;
  ctx.font = `600 10px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const drawdownLabelFull = doubleWidth ? 'DRAWDOWN · T/B SPLIT' : 'DRAWDOWN';
  const drawdownLabel =
    ctx.measureText(drawdownLabelFull).width <= drawdownW - 4
      ? drawdownLabelFull
      : doubleWidth
        ? 'T / B'
        : 'DRAWDOWN';
  ctx.fillText(drawdownLabel, leftX + drawdownW / 2, bottomY);
  ctx.fillText('TREADLING', rightX + tieUpW / 2, bottomY);

  const weftX = rightX + tieUpW + GAP;
  ctx.fillText('WEFT', weftX + CELL / 2, bottomY);

  if (doubleWidth) {
    const edgeSpanW = drawdownData.filtered && hasSplitContent ? splitDrawdownW : drawdownW;
    const edgeSpanX = drawdownData.filtered && hasSplitContent ? leftX + drawdownW - splitDrawdownW : leftX;
    const edgeY = bottomY + 15;
    const isFoldLeft = drawdownData.edges.foldSide === 'left';
    const compact = edgeSpanW < 140;
    const leftText = isFoldLeft ? 'FOLD' : compact ? 'SELV' : 'SELVEDGE';
    const rightText = isFoldLeft ? (compact ? 'SELV' : 'SELVEDGE') : 'FOLD';

    ctx.font = `700 8px ${fontStack}`;
    const drawEdgeTag = (text, x, alignRight, isFold) => {
      const padX = 5;
      const w = Math.min(edgeSpanW / 2 - 4, ctx.measureText(text).width + padX * 2);
      const bx = alignRight ? x - w : x;
      drawRoundedRect(ctx, bx, edgeY, w, 14, 4);
      ctx.fillStyle = isFold ? theme.badgeFill : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = isFold ? theme.primary : theme.border;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = isFold ? theme.labelInk : theme.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + w / 2, edgeY + 7);
      return { bx, w };
    };

    const leftTag = drawEdgeTag(leftText, edgeSpanX, false, isFoldLeft);
    const rightTag = drawEdgeTag(rightText, edgeSpanX + edgeSpanW, true, !isFoldLeft);
    const lineStart = leftTag.bx + leftTag.w + 4;
    const lineEnd = rightTag.bx - 4;
    if (lineEnd > lineStart + 6) {
      ctx.strokeStyle = theme.cellGridLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lineStart, edgeY + 7);
      ctx.lineTo(lineEnd, edgeY + 7);
      ctx.stroke();
    }
  }

  const drawLayerBlock = (rowsData, endIndices, pickIndices, originX, originY) => {
    const rCount = pickIndices.length;
    const cCount = endIndices.length;
    if (rCount === 0 || cCount === 0) return;

    for (let rowIdx = 0; rowIdx < rCount; rowIdx++) {
      const pick = pickIndices[rowIdx];
      for (let colIdx = 0; colIdx < cCount; colIdx++) {
        const warpUp = rowsData[rowIdx][colIdx];
        const end = endIndices[colIdx];
        const cx = originX + colIdx * CELL;
        const cy = originY + rowIdx * CELL;
        const color = warpUp
          ? (draft.warpColors[end] || theme.thread)
          : (draft.weftColors[pick] || theme.accentLine);
        drawYarnCell(ctx, cx, cy, CELL, CELL, color);

        // Draw seam lines only where float changes
        ctx.strokeStyle = theme.seam;
        ctx.lineWidth = 0.75;
        if (rowIdx === 0 || rowsData[rowIdx - 1][colIdx] !== warpUp) {
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + CELL, cy); ctx.stroke();
        }
        if (rowIdx === rCount - 1 || rowsData[rowIdx + 1][colIdx] !== warpUp) {
          ctx.beginPath(); ctx.moveTo(cx, cy + CELL); ctx.lineTo(cx + CELL, cy + CELL); ctx.stroke();
        }
        if (colIdx === 0 || rowsData[rowIdx][colIdx - 1] !== warpUp) {
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + CELL); ctx.stroke();
        }
        if (colIdx === cCount - 1 || rowsData[rowIdx][colIdx + 1] !== warpUp) {
          ctx.beginPath(); ctx.moveTo(cx + CELL, cy); ctx.lineTo(cx + CELL, cy + CELL); ctx.stroke();
        }
      }
    }
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(originX, originY, cCount * CELL, rCount * CELL);
  };

  // Drawdown cells: standard full grid or split Top-Right (T) / Bottom-Left (B)
  if (!drawdownData.filtered) {
    drawLayerBlock(drawdownData.rows, drawdownData.endIndices, drawdownData.pickIndices, leftX, gridStartY);
  } else if (!hasSplitContent) {
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(leftX, gridStartY, drawdownW, emptyFilteredHintH);
    ctx.setLineDash([]);
    ctx.fillStyle = theme.muted;
    ctx.font = `500 10px ${fontStack}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText('Assign T/B treadles & tie-up to split drawdown', leftX + drawdownW / 2, gridStartY + emptyFilteredHintH / 2);
  } else {
    const splitOriginX = leftX + drawdownW - splitDrawdownW;
    const bottomLayerW = bottomCols * CELL;
    const topLayerW = topCols * CELL;
    const topLayerH = topRows * CELL;
    const bottomLayerH = bottomRows * CELL;

    const drawShuttleSpacer = (shuttlePaths, sx, sy, sw, sh) => {
      if (sw <= 0 || sh <= 0) return;
      ctx.strokeStyle = theme.cellGridLine;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(sx, sy, sw, sh);
      ctx.setLineDash([]);
      ctx.font = `600 8px ${fontStack}`;
      ctx.fillStyle = theme.muted;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      shuttlePaths.forEach((step, idx) => {
        const ry = sy + idx * CELL + CELL / 2;
        const fullLabel = `P${step.pick + 1} ${step.arrow} ${step.shortRoute}`;
        const midLabel = `${step.pick + 1}${step.arrow}`;
        const label =
          sw >= 64
            ? fullLabel
            : sw >= 34
              ? midLabel
              : sw >= 16
                ? step.arrow
                : '';
        if (label) ctx.fillText(label, sx + sw / 2, ry);
      });
    };

    // Top-Left shuttle spacer aligned row-for-row with Top Layer (T)
    drawShuttleSpacer(drawdownData.top.shuttlePaths, splitOriginX, gridStartY, bottomLayerW, topLayerH);

    // Top-Right: Top Layer (T)
    drawLayerBlock(
      drawdownData.top.rows,
      drawdownData.top.endIndices,
      drawdownData.top.pickIndices,
      splitOriginX + bottomLayerW,
      gridStartY
    );

    // Bottom-Left: Bottom Layer (B)
    drawLayerBlock(
      drawdownData.bottom.rows,
      drawdownData.bottom.endIndices,
      drawdownData.bottom.pickIndices,
      splitOriginX,
      gridStartY + topLayerH
    );

    // Bottom-Right shuttle spacer aligned row-for-row with Bottom Layer (B)
    drawShuttleSpacer(
      drawdownData.bottom.shuttlePaths,
      splitOriginX + bottomLayerW,
      gridStartY + topLayerH,
      topLayerW,
      bottomLayerH
    );
  }

  // Treadling cells
  for (let pick = 0; pick < weftPicks; pick++) {
    for (let t = 0; t < treadles; t++) {
      const cx = rightX + t * CELL;
      const cy = gridStartY + pick * CELL;
      if (draft.treadling[pick]?.[t]) {
        const symbol = cellDisplayMode === 'x' ? 'x' : String(t + 1);
        drawPatternSymbol(cx, cy, theme.treadle, symbol);
      }
      ctx.strokeStyle = theme.cellGridLine;
      ctx.lineWidth = 0.5;
      ctx.strokeRect(cx, cy, CELL, CELL);
    }
  }
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(rightX, gridStartY, tieUpW, treadlingH);

  // Weft vertical color bar
  for (let pick = 0; pick < weftPicks; pick++) {
    drawYarnCell(ctx, weftX, gridStartY + pick * CELL, CELL, CELL, draft.weftColors[pick] || theme.accentLine);
  }
  ctx.lineWidth = 1;
  for (let pick = 1; pick < weftPicks; pick++) {
    const yPos = gridStartY + pick * CELL;
    ctx.strokeStyle = 'rgba(16, 10, 24, 0.85)';
    ctx.beginPath();
    ctx.moveTo(weftX + 0.5, yPos - 0.5);
    ctx.lineTo(weftX + CELL - 0.5, yPos - 0.5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.moveTo(weftX + 0.5, yPos + 0.5);
    ctx.lineTo(weftX + CELL - 0.5, yPos + 0.5);
    ctx.stroke();
  }
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(weftX, gridStartY, CELL, treadlingH);

  // Vertical repeat brackets next to weft
  let vBracketX = weftX + CELL + GAP;
  ctx.strokeStyle = theme.bracket;
  ctx.fillStyle = theme.bracket;
  ctx.lineWidth = 1.75;
  ctx.font = `600 9px ${fontStack}`;
  ctx.textAlign = 'left';

  if (hasVBrackets) {
    ctx.textBaseline = 'middle';
    positionedTreadlingBrackets.forEach((b) => {
      const span = Math.max(0, b.end - b.start + 1);
      if (!span) return;
      const laneOffset = (vBracketLanes - 1 - (b.lane || 0)) * 34;
      const bx = vBracketX + laneOffset;
      const by = gridStartY + b.start * CELL;
      const bh = span * CELL;
      ctx.beginPath();
      ctx.moveTo(bx, by + 1);
      ctx.lineTo(bx + 6, by + 1);
      ctx.lineTo(bx + 6, by + bh - 1);
      ctx.lineTo(bx, by + bh - 1);
      ctx.stroke();
      ctx.fillText(b.label || `${b.count}x`, bx + 9, by + bh / 2);
    });
    vBracketX += vBracketLanes * 34 + 2;
  }

  if (hasAutoVBrackets) {
    ctx.textBaseline = 'top';
    const drawSpan = (xPos, rows, label) => {
      const bh = rows * CELL;
      ctx.beginPath();
      ctx.moveTo(xPos, gridStartY + 1);
      ctx.lineTo(xPos + 6, gridStartY + 1);
      ctx.lineTo(xPos + 6, gridStartY + bh - 1);
      ctx.lineTo(xPos, gridStartY + bh - 1);
      ctx.stroke();
      ctx.fillText(label, xPos + 9, gridStartY + 2);
    };
    drawSpan(vBracketX, weftPicks, `${treadlingRepeatParts.full}x`);
    if (partialRows > 0) {
      drawSpan(vBracketX + 26, partialRows, '1x');
    }
  }
  } // end if (includeDraft)

  // ── Project Notes ─────────────────────────────────────────────────────────
  let cursorY = includeDraft ? PAD + headerH + topRowH + 10 + bottomRowH + 20 : PAD + headerH + 4;
  if (hasNotes) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = theme.ink;
    ctx.font = `700 11px ${fontStack}`;
    ctx.fillText('PROJECT NOTES', PAD, cursorY);
    ctx.fillStyle = theme.rule;
    ctx.fillRect(PAD, cursorY + 16, contentW, 1);
    cursorY += 24;

    if (notesData.rows.length) {
      wrappedNoteCols.forEach((colRows, colIdx) => {
        const cx = PAD + colIdx * (notesColW + notesColGap);
        let ry = cursorY;
        colRows.forEach((row) => {
          ctx.font = `400 12px ${fontStack}`;
          ctx.fillStyle = theme.muted;
          ctx.fillText(row.label, cx, ry);
          ctx.fillStyle = theme.ink;
          ctx.font = `600 12px ${fontStack}`;
          row.valLines.forEach((line, lineIdx) => {
            ctx.fillText(line, cx + notesLabelW, ry + lineIdx * 16);
          });
          ry += row.rowH;
        });
      });
      cursorY += notesRowsHeight;
    }

    if (wrappedYarnLines.length) {
      ctx.fillStyle = theme.muted;
      ctx.font = `700 10px ${fontStack}`;
      ctx.fillText('YARNS USED', PAD, cursorY);
      cursorY += 18;

      wrappedYarnLines.forEach((item) => {
        drawYarnCell(ctx, PAD, cursorY + 2, 10, 10, item.color);
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = 0.75;
        ctx.strokeRect(PAD, cursorY + 2, 10, 10);

        drawHighlightedSegments(
          ctx,
          item.segments,
          PAD + 16,
          cursorY,
          contentW - 18,
          `500 11px ${fontStack}`,
          `700 11px ${fontStack}`,
          theme
        );
        cursorY += item.itemH;
      });
      cursorY += 6;
    }

    if (wrappedNoteLines.length) {
      ctx.fillStyle = theme.ink;
      ctx.font = `400 12px ${fontStack}`;
      wrappedNoteLines.forEach((line) => {
        ctx.fillText(line, PAD, cursorY);
        cursorY += 17;
      });
    }
  }

  // ── Footer ────────────────────────────────────────────────────────────────
  const footerY = totalH - PAD - 18;
  ctx.fillStyle = theme.rule;
  ctx.fillRect(PAD, footerY - 8, contentW, 1);
  ctx.fillStyle = theme.muted;
  ctx.font = `500 11px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(`Project Fibre: Weave v${APP_VERSION} · © ${new Date().getFullYear()} Project Fibre. All rights reserved.`, totalW / 2, footerY);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not encode PNG image.'));
    }, 'image/png');
  });
}
