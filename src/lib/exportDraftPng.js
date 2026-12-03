import { parseYarnEffect } from '@/lib/yarnEffects';
import {
  formatLength,
  gramsFor,
  lengthNeeded,
  treadlingRepeatPlan,
  unitLabel,
  yarnSpec,
  yarnUsage,
} from '@/lib/projectMath';
import { threadingRepeatPlan } from '@/lib/threadingRepeats';
import { sleyingPlan } from '@/lib/companionPlans';

const CELL = 18;
const PAD = 28;
const GAP = 8;

const COLORS = {
  ink: '#2d1f3d',
  muted: '#8a7080',
  rose: '#e8b4c8',
  roseDeep: '#8a4a68',
  rule: '#e8d5e0',
  border: 'rgba(45, 31, 61, 0.22)',
  seam: 'rgba(0, 0, 0, 0.25)',
  thread: '#3b2a47',
  tieUp: '#e072a8',
  sunk: '#6a4a99',
  treadle: '#784cb0',
  bracket: '#2d1f3d',
};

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

function computeDrawdown(draft, sinkingShaft, countermarch) {
  const { threading, tieUp, tieUpStates, treadling, warpEnds, weftPicks } = draft;
  const rows = [];
  for (let pick = 0; pick < weftPicks; pick++) {
    const row = [];
    const pressed = [];
    for (let t = 0; t < (treadling[pick]?.length || 0); t++) {
      if (treadling[pick]?.[t]) pressed.push(t);
    }
    for (let col = 0; col < warpEnds; col++) {
      // Mirrored right-to-left to match DraftLayout
      const end = warpEnds - 1 - col;
      let shaft = -1;
      for (let s = 0; s < (threading[end]?.length || 0); s++) {
        if (threading[end]?.[s]) {
          shaft = s;
          break;
        }
      }
      const tied = shaft >= 0 && pressed.some((t) => !!tieUp[t]?.[shaft]);
      const lifted = shaft >= 0 && pressed.some((t) => tieUpStates?.[t]?.[shaft] === 1);
      const warpUp = countermarch
        ? lifted
        : shaft >= 0 && pressed.length > 0 && (sinkingShaft ? !tied : tied);
      row.push(warpUp);
    }
    rows.push(row);
  }
  return rows;
}

function buildNotesData({ projectNotes = {}, notes = '', warpEnds, weftPicks, warpColors, weftColors }) {
  const units = projectNotes.units || 'in';
  const takeUpMode = projectNotes.take_up_mode || 'percent';

  const length = lengthNeeded({
    plannedLength: projectNotes.planned_length,
    loomWaste: projectNotes.loom_waste,
    takeUp: projectNotes.take_up,
    takeUpMode,
    units,
  });
  const treadling = treadlingRepeatPlan({
    ppi: projectNotes.ppi,
    lengthInches: length?.wovenWithTakeUpInches,
    weftPicks,
    customCount: projectNotes.treadling_repeats,
    mode: projectNotes.treadling_repeat_mode,
  });
  const repeats = treadling ? Math.max(1, Math.ceil(treadling.total)) : null;
  const threading = threadingRepeatPlan({
    epi: projectNotes.epi,
    plannedWidth: projectNotes.planned_width,
    units,
    threadCount: warpEnds,
    customCount: projectNotes.threading_repeats,
    mode: projectNotes.threading_repeat_mode,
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
    threadingRepeats: threading?.total ?? projectNotes.threading_repeats,
    treadlingRepeats: repeats,
  });

  const defs = [
    { key: 'epi', label: 'EPI' },
    { key: 'ppi', label: 'PPI' },
    { key: 'reed_dpi', label: 'Reed DPI' },
    { key: 'planned_width', label: 'Planned weaving width', length: true },
    { key: 'planned_length', label: 'Needed woven length', length: true },
    { key: 'loom_waste', label: 'Estimated loom waste', length: true },
    { key: 'take_up', label: 'Estimated take up' },
  ];

  const rows = defs
    .filter((row) => String(projectNotes[row.key] || '').trim())
    .map((row) => {
      const raw = projectNotes[row.key];
      const value = row.length
        ? `${raw} ${unitLabel(units)}`
        : row.key === 'take_up' && takeUpMode !== 'percent'
          ? `${raw} ${unitLabel(takeUpMode)}`
          : row.key === 'take_up'
            ? `${raw}%`
            : raw;
      return { label: row.label, value };
    });

  const sley = sleyingPlan(projectNotes.epi, projectNotes.reed_dpi);
  if (sley) {
    const sleyRow = {
      label: 'Reed sley plan',
      value: sley.tooFine
        ? `Reed too fine for ${projectNotes.epi} EPI`
        : sley.repeat.period === 1
          ? `${sley.base} end${sley.base === 1 ? '' : 's'} per dent`
          : `Sley ${sley.repeat.unit.join('-')} ends per dent · repeats every ${sley.repeat.period} dents`,
    };
    const reedIndex = rows.findIndex((r) => r.label === 'Reed DPI');
    if (reedIndex >= 0) rows.splice(reedIndex + 1, 0, sleyRow);
    else rows.push(sleyRow);
  }

  if (length) rows.push({ label: 'Length needed', value: formatLength(length.value, units) });
  if (threading) rows.push({ label: 'Threading repeats', value: threading.label });
  if (threading?.endsNeeded) rows.push({ label: 'Total Ends', value: `${threading.endsNeeded} ends` });
  if (repeats) rows.push({ label: 'Treadling repeats', value: `${repeats}x` });

  return { rows, yarns, notes: String(notes || '').trim(), details: projectNotes.yarn_details || [] };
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
  sinkingShaft = false,
  countermarch = false,
  multipleTreadles = false,
  threadingBrackets = [],
  treadlingBrackets = [],
  treadlingRepeatParts = null,
}) {
  const { shafts, treadles, warpEnds, weftPicks } = draft;
  const fontStack = '"IBM Plex Sans", system-ui, -apple-system, sans-serif';

  // Measure helper canvas
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');

  const badges = [
    countermarch && 'Countermarch Loom',
    sinkingShaft && 'Sinking Shaft Loom',
    !countermarch && multipleTreadles && 'Tabletop/multiple treadle peddles',
  ].filter(Boolean);

  const threadingW = warpEnds * CELL;
  const threadingH = shafts * CELL;
  const tieUpW = treadles * CELL;
  const drawdownW = threadingW;
  const drawdownH = weftPicks * CELL;

  const hBracketLanes = threadingBrackets.length
    ? Math.max(...threadingBrackets.map((b) => b.lane || 0)) + 1
    : 0;
  const hBracketsH = hBracketLanes * 22;

  const hasVBrackets = treadlingBrackets.length > 0;
  const partialRows =
    treadlingRepeatParts && treadlingRepeatParts.full >= 1 && treadlingRepeatParts.partial > 0.01
      ? Math.max(1, Math.round(weftPicks * treadlingRepeatParts.partial))
      : 0;
  const hasAutoVBrackets = Boolean(treadlingRepeatParts && treadlingRepeatParts.full >= 1);
  const rightBracketsW = (hasVBrackets ? 36 : 0) + (hasAutoVBrackets ? (partialRows > 0 ? 52 : 28) : 0);

  const warpBarBlockH = 14 + CELL + 6; // label + bar + gap
  const threadingBlockH = threadingH + 16; // grid + label
  const topLeftH = hBracketsH + warpBarBlockH + threadingBlockH;

  const loomModeLines = (sinkingShaft ? 1 : 0) + (countermarch ? 1 : 0);
  const topRightH = loomModeLines * 16 + threadingH + 16;
  const topRowH = Math.max(topLeftH, topRightH);

  const draftTotalW = drawdownW + GAP + Math.max(tieUpW, treadles * CELL) + GAP + CELL + (rightBracketsW ? GAP + rightBracketsW : 0);
  const contentW = Math.max(540, draftTotalW);

  // Header geometry
  let headerH = 34;
  if (badges.length) headerH += 26;
  headerH += 16;

  const bottomRowH = 16 + drawdownH;

  // Notes geometry
  const notesData = buildNotesData({
    projectNotes,
    notes,
    warpEnds,
    weftPicks,
    warpColors: draft.warpColors,
    weftColors: draft.weftColors,
  });
  const hasNotes = notesData.rows.length > 0 || notesData.yarns.length > 0 || notesData.notes.length > 0;

  let notesH = 0;
  let wrappedNoteLines = [];
  if (hasNotes) {
    notesH += 26; // section title
    if (notesData.rows.length) {
      const half = Math.ceil(notesData.rows.length / 2);
      notesH += half * 18 + 10;
    }
    if (notesData.yarns.length) {
      notesH += 20 + notesData.yarns.length * 20 + 8;
    }
    if (notesData.notes) {
      mctx.font = `12px ${fontStack}`;
      wrappedNoteLines = wrapLines(mctx, notesData.notes, contentW);
      notesH += wrappedNoteLines.length * 17 + 8;
    }
  }

  const footerH = 36;
  const totalW = contentW + PAD * 2;
  const totalH = PAD + headerH + topRowH + 10 + bottomRowH + (hasNotes ? 20 + notesH : 0) + footerH + PAD;

  // Scale up to 2x when dimensions fit comfortably inside browser canvas limits
  const maxDim = Math.max(totalW, totalH);
  const scale = maxDim * 2 <= 6400 ? 2 : maxDim <= 6400 ? 1 : 6400 / maxDim;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(totalW * scale);
  canvas.height = Math.round(totalH * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // White paper background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, totalW, totalH);

  let y = PAD;

  // ── Header ────────────────────────────────────────────────────────────────
  ctx.fillStyle = COLORS.ink;
  ctx.font = `700 20px ${fontStack}`;
  ctx.textBaseline = 'top';
  ctx.fillText(title || 'Untitled Draft', PAD, y);
  y += 28;

  if (badges.length) {
    let bx = PAD;
    ctx.font = `600 10px ${fontStack}`;
    badges.forEach((badge) => {
      const tw = ctx.measureText(badge).width;
      const bw = tw + 18;
      drawRoundedRect(ctx, bx, y, bw, 20, 10);
      ctx.strokeStyle = COLORS.rose;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = COLORS.roseDeep;
      ctx.textBaseline = 'middle';
      ctx.fillText(badge, bx + 9, y + 10);
      bx += bw + 6;
    });
    y += 26;
  }

  ctx.fillStyle = COLORS.rose;
  ctx.fillRect(PAD, y + 2, 48, 2);
  y += 16;

  // ── Top Row: Threading + Tie-up ───────────────────────────────────────────
  const leftX = PAD;
  const rightX = PAD + drawdownW + GAP;
  const topRowBottom = y + topRowH;

  // Threading grid sits at bottom of top row
  const threadingLabelY = topRowBottom - 13;
  const threadingY = topRowBottom - 16 - threadingH;
  const warpBarY = threadingY - 6 - CELL;
  const warpLabelY = warpBarY - 13;

  // Repeat brackets above warp colors (mirrored right-to-left, flipped)
  if (threadingBrackets.length) {
    const bracketsTop = warpLabelY - 6 - hBracketsH;
    ctx.strokeStyle = COLORS.bracket;
    ctx.fillStyle = COLORS.bracket;
    ctx.lineWidth = 1.75;
    ctx.font = `600 9px ${fontStack}`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';

    threadingBrackets.forEach((b) => {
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
  ctx.fillStyle = COLORS.muted;
  ctx.font = `600 9px ${fontStack}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'center';
  ctx.fillText('WARP COLORS', leftX + threadingW / 2, warpLabelY);

  for (let col = 0; col < warpEnds; col++) {
    const end = warpEnds - 1 - col;
    drawYarnCell(ctx, leftX + col * CELL, warpBarY, CELL, CELL, draft.warpColors[end] || '#2d1f3d');
  }
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(leftX, warpBarY, threadingW, CELL);

  // Threading grid (mirrored right-to-left, shaft 1 at bottom)
  for (let r = 0; r < shafts; r++) {
    const shaft = shafts - 1 - r;
    for (let col = 0; col < warpEnds; col++) {
      const end = warpEnds - 1 - col;
      const cx = leftX + col * CELL;
      const cy = threadingY + r * CELL;
      if (draft.threading[end]?.[shaft]) {
        ctx.fillStyle = COLORS.thread;
        ctx.fillRect(cx, cy, CELL, CELL);
      }
      ctx.strokeStyle = 'rgba(45, 31, 61, 0.14)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(cx, cy, CELL, CELL);
    }
  }
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(leftX, threadingY, threadingW, threadingH);

  ctx.fillStyle = COLORS.roseDeep;
  ctx.font = `600 10px ${fontStack}`;
  ctx.fillText('THREADING', leftX + threadingW / 2, threadingLabelY);

  // Tie-up (top right)
  const tieUpY = threadingY;
  let modeLabelY = tieUpY - 14;
  ctx.font = `600 9px ${fontStack}`;
  ctx.fillStyle = COLORS.roseDeep;
  ctx.textAlign = 'left';
  if (countermarch) {
    ctx.fillText('✓ Countermarch Loom', rightX, modeLabelY);
    modeLabelY -= 14;
  }
  if (sinkingShaft) {
    ctx.fillText('✓ Sinking Shaft Loom', rightX, modeLabelY);
  }

  for (let r = 0; r < shafts; r++) {
    const shaft = shafts - 1 - r;
    for (let t = 0; t < treadles; t++) {
      const cx = rightX + t * CELL;
      const cy = tieUpY + r * CELL;
      if (countermarch) {
        const val = draft.tieUpStates?.[t]?.[shaft] || 0;
        if (val > 0) {
          ctx.fillStyle = val === 2 ? COLORS.sunk : COLORS.tieUp;
          ctx.fillRect(cx, cy, CELL, CELL);
          ctx.fillStyle = '#ffffff';
          ctx.font = `700 10px ${fontStack}`;
          ctx.textBaseline = 'middle';
          ctx.textAlign = 'center';
          ctx.fillText(val === 1 ? 'O' : 'X', cx + CELL / 2, cy + CELL / 2 + 0.5);
        }
      } else if (draft.tieUp[t]?.[shaft]) {
        ctx.fillStyle = COLORS.tieUp;
        ctx.fillRect(cx, cy, CELL, CELL);
      }
      ctx.strokeStyle = 'rgba(45, 31, 61, 0.14)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(cx, cy, CELL, CELL);
    }
  }
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(rightX, tieUpY, tieUpW, threadingH);

  ctx.fillStyle = COLORS.roseDeep;
  ctx.font = `600 10px ${fontStack}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'center';
  ctx.fillText('TIE-UP', rightX + tieUpW / 2, threadingLabelY);

  // ── Bottom Row: Drawdown + Treadling + Weft + Brackets ────────────────────
  const bottomY = topRowBottom + 10;
  const gridStartY = bottomY + 16;

  // Labels
  ctx.fillStyle = COLORS.roseDeep;
  ctx.font = `600 10px ${fontStack}`;
  ctx.fillText('DRAWDOWN', leftX + drawdownW / 2, bottomY);
  ctx.fillText('TREADLING', rightX + tieUpW / 2, bottomY);

  const weftX = rightX + tieUpW + GAP;
  ctx.fillText('WEFT', weftX + CELL / 2, bottomY);

  // Drawdown cells
  const drawdown = computeDrawdown(draft, sinkingShaft, countermarch);
  for (let pick = 0; pick < weftPicks; pick++) {
    for (let col = 0; col < warpEnds; col++) {
      const warpUp = drawdown[pick][col];
      const end = warpEnds - 1 - col;
      const cx = leftX + col * CELL;
      const cy = gridStartY + pick * CELL;
      const color = warpUp
        ? (draft.warpColors[end] || '#2d1f3d')
        : (draft.weftColors[pick] || '#e8b4c8');
      drawYarnCell(ctx, cx, cy, CELL, CELL, color);

      // Draw seam lines only where float changes
      ctx.strokeStyle = COLORS.seam;
      ctx.lineWidth = 0.75;
      if (pick === 0 || drawdown[pick - 1][col] !== warpUp) {
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + CELL, cy); ctx.stroke();
      }
      if (pick === weftPicks - 1 || drawdown[pick + 1][col] !== warpUp) {
        ctx.beginPath(); ctx.moveTo(cx, cy + CELL); ctx.lineTo(cx + CELL, cy + CELL); ctx.stroke();
      }
      if (col === 0 || drawdown[pick][col - 1] !== warpUp) {
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + CELL); ctx.stroke();
      }
      if (col === warpEnds - 1 || drawdown[pick][col + 1] !== warpUp) {
        ctx.beginPath(); ctx.moveTo(cx + CELL, cy); ctx.lineTo(cx + CELL, cy + CELL); ctx.stroke();
      }
    }
  }
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(leftX, gridStartY, drawdownW, drawdownH);

  // Treadling cells
  for (let pick = 0; pick < weftPicks; pick++) {
    for (let t = 0; t < treadles; t++) {
      const cx = rightX + t * CELL;
      const cy = gridStartY + pick * CELL;
      if (draft.treadling[pick]?.[t]) {
        ctx.fillStyle = COLORS.treadle;
        ctx.fillRect(cx, cy, CELL, CELL);
      }
      ctx.strokeStyle = 'rgba(45, 31, 61, 0.14)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(cx, cy, CELL, CELL);
    }
  }
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(rightX, gridStartY, tieUpW, drawdownH);

  // Weft vertical color bar
  for (let pick = 0; pick < weftPicks; pick++) {
    drawYarnCell(ctx, weftX, gridStartY + pick * CELL, CELL, CELL, draft.weftColors[pick] || '#e8b4c8');
  }
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(weftX, gridStartY, CELL, drawdownH);

  // Vertical repeat brackets next to weft
  let vBracketX = weftX + CELL + GAP;
  ctx.strokeStyle = COLORS.bracket;
  ctx.fillStyle = COLORS.bracket;
  ctx.lineWidth = 1.75;
  ctx.font = `600 9px ${fontStack}`;
  ctx.textAlign = 'left';

  if (hasVBrackets) {
    ctx.textBaseline = 'middle';
    treadlingBrackets.forEach((b) => {
      const span = Math.max(0, b.end - b.start + 1);
      if (!span) return;
      const by = gridStartY + b.start * CELL;
      const bh = span * CELL;
      ctx.beginPath();
      ctx.moveTo(vBracketX, by + 1);
      ctx.lineTo(vBracketX + 6, by + 1);
      ctx.lineTo(vBracketX + 6, by + bh - 1);
      ctx.lineTo(vBracketX, by + bh - 1);
      ctx.stroke();
      ctx.fillText(b.label || `${b.count}x`, vBracketX + 9, by + bh / 2);
    });
    vBracketX += 36;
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

  // ── Project Notes ─────────────────────────────────────────────────────────
  let cursorY = bottomY + bottomRowH + 20;
  if (hasNotes) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = COLORS.ink;
    ctx.font = `700 11px ${fontStack}`;
    ctx.fillText('PROJECT NOTES', PAD, cursorY);
    ctx.fillStyle = COLORS.rule;
    ctx.fillRect(PAD, cursorY + 16, contentW, 1);
    cursorY += 24;

    if (notesData.rows.length) {
      const half = Math.ceil(notesData.rows.length / 2);
      const colW = (contentW - 24) / 2;
      const cols = [notesData.rows.slice(0, half), notesData.rows.slice(half)];

      cols.forEach((colRows, colIdx) => {
        const cx = PAD + colIdx * (colW + 24);
        colRows.forEach((row, rIdx) => {
          const ry = cursorY + rIdx * 18;
          ctx.font = `400 12px ${fontStack}`;
          ctx.fillStyle = COLORS.muted;
          ctx.fillText(row.label, cx, ry);
          ctx.fillStyle = COLORS.ink;
          ctx.font = `600 12px ${fontStack}`;
          ctx.fillText(String(row.value), cx + 148, ry);
        });
      });
      cursorY += half * 18 + 10;
    }

    if (notesData.yarns.length) {
      ctx.fillStyle = COLORS.muted;
      ctx.font = `700 10px ${fontStack}`;
      ctx.fillText('YARNS USED', PAD, cursorY);
      cursorY += 18;

      notesData.yarns.forEach((row) => {
        const detail = notesData.details.find((item) => item.color === row.color) || {};
        const spec = yarnSpec({
          wpi: detail.wpi,
          fiber: detail.fiber,
          construction: detail.construction,
        });
        const totalYards = (row.warpYards || 0) + (row.weftYards || 0);
        const warpGrams = gramsFor(row.warpYards, spec);
        const weftGrams = gramsFor(row.weftYards, spec);

        drawYarnCell(ctx, PAD, cursorY + 2, 10, 10, row.color);
        ctx.strokeStyle = COLORS.border;
        ctx.lineWidth = 0.75;
        ctx.strokeRect(PAD, cursorY + 2, 10, 10);

        const parts = [
          detail.name || row.color,
          totalYards ? `≈ ${Math.round(totalYards).toLocaleString()} yd` : null,
          spec ? spec.label : null,
          warpGrams ? `warp ≈ ${Math.round(warpGrams)} g` : null,
          weftGrams ? `weft ≈ ${Math.round(weftGrams)} g` : null,
        ].filter(Boolean);

        ctx.fillStyle = COLORS.ink;
        ctx.font = `500 11px ${fontStack}`;
        ctx.fillText(parts.join('  ·  '), PAD + 16, cursorY);
        cursorY += 20;
      });
      cursorY += 6;
    }

    if (wrappedNoteLines.length) {
      ctx.fillStyle = COLORS.ink;
      ctx.font = `400 12px ${fontStack}`;
      wrappedNoteLines.forEach((line) => {
        ctx.fillText(line, PAD, cursorY);
        cursorY += 17;
      });
    }
  }

  // ── Footer ────────────────────────────────────────────────────────────────
  const footerY = totalH - PAD - 18;
  ctx.fillStyle = COLORS.rule;
  ctx.fillRect(PAD, footerY - 8, contentW, 1);
  ctx.fillStyle = COLORS.muted;
  ctx.font = `500 11px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('Project Fibre: Weave — by a weaver, for weavers', totalW / 2, footerY);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not encode PNG image.'));
    }, 'image/png');
  });
}
