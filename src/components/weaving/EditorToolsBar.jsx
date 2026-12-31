import React from 'react';
import { Button } from '@/components/ui/button';
import {
  ClipboardPaste,
  Copy,
  Eraser,
  FlipHorizontal2,
  Grid2X2,
  MousePointer2,
  PanelLeft,
  PanelRight,
  PanelTop,
  Pencil,
  Pin,
  PinOff,
  Repeat,
  RotateCw,
  Sparkles,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import ColorPicker from '@/components/weaving/ColorPicker';
import DrawMenu from '@/components/weaving/DrawMenu';
import PaletteManager from '@/components/weaving/PaletteManager';
import SavedDrafts from '@/components/weaving/SavedDrafts';
import DraftFileMenu from '@/components/weaving/DraftFileMenu';
import DraftHistory from '@/components/weaving/DraftHistory';
import HelpDialog from '@/components/weaving/HelpDialog';
import DraftSettingsDialog from '@/components/weaving/DraftSettingsDialog';
import ManilaFolderTab from '@/components/ui/ManilaFolderTab';

const DOCK_OPTIONS = [
  { id: 'top', label: 'Top', icon: PanelTop, title: 'Dock toolbar across top' },
  { id: 'left', label: 'Left', icon: PanelLeft, title: 'Dock toolbar on left edge' },
  { id: 'right', label: 'Right', icon: PanelRight, title: 'Dock toolbar on right edge' },
];

export default function EditorToolsBar({
  dock = 'top',
  onDockChange,
  pinned = false,
  onPinnedChange,
  demoMode = false,
  draft,
  title,
  notes,
  user,
  projectNotes,
  draftId,
  sinkingShaft,
  countermarch,
  multipleTreadles,
  onToggleSinkingShaft,
  onToggleCountermarch,
  onToggleMultipleTreadles,
  cellDisplayMode,
  onCellDisplayModeChange,
  onSettingsChange,
  activeWarpColor,
  onWarpColorChange,
  activeWeftColor,
  onWeftColorChange,
  yarnBrush,
  onArmYarnBrush,
  onCancelYarnBrush,
  onFillAll,
  onCopyColorsToBoth,
  onCopyColorSequence,
  activePalette,
  onClearSwatches,
  currentPalette,
  onSelectPalette,
  onOpenSettModal,
  onToggleDoubleWidth,
  onChangeFoldSide,
  eraserMode,
  onToggleDrawOrErase,
  cp,
  onStartSelect,
  onStartPaste,
  copyAction,
  repeatRange,
  onOpenRepeat,
  safeZoom,
  minZoom = 0.25,
  maxZoom = 2,
  onZoomIn,
  onZoomOut,
  onStraightThreading,
  onPointThreading,
  onStraightTreadling,
  onPointTreadling,
  onOpenTurnDraft,
  onOpenMirrorDraft,
  onLoadDraft,
  onImport,
  onOpenDraftFile,
  onRestoreRevision,
}) {
  const isSide = dock === 'left' || dock === 'right';
  const isSelectMode = cp.mode === 'selecting' || cp.mode === 'selected';
  const isPasteMode = cp.mode === 'pasting';
  const drawingActive = cp.mode === null && !eraserMode;

  const copiedMeta = {
    threading: { unit: 'warp ends', start: 'warp end', where: 'pastes left' },
    treadling: { unit: 'weft picks', start: 'weft pick', where: 'pastes down' },
    tieup: { unit: 'treadles', start: 'treadle', where: 'pastes right' },
    warpColors: { unit: 'warp colors', start: 'warp end or weft pick', where: 'pastes in weave order' },
    weftColors: { unit: 'weft colors', start: 'weft pick or warp end', where: 'pastes in weave order' },
  }[cp.clipboard?.source];

  const copiedCount =
    cp.clipboard?.colors?.length ?? cp.clipboard?.assignments?.length ?? 0;

  const divider = isSide ? (
    <div className="h-px w-full bg-border my-0.5" aria-hidden="true" />
  ) : (
    <div className="h-5 w-px bg-border" aria-hidden="true" />
  );

  const dockPinControls = (
    <div
      className={`flex flex-wrap items-center gap-1.5 ${
        isSide ? 'justify-between pb-1 border-b border-border/70' : ''
      }`}
    >
      <div
        role="group"
        aria-label="Toolbar position"
        className="inline-flex items-center rounded-full border border-border bg-muted/40 p-0.5"
      >
        {DOCK_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = dock === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onDockChange?.(opt.id)}
              aria-pressed={active}
              aria-label={opt.title}
              title={opt.title}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-body font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="w-3 h-3" />
              {!isSide && <span>{opt.label}</span>}
            </button>
          );
        })}
      </div>
      <Button
        type="button"
        variant={pinned ? 'default' : 'outline'}
        size="sm"
        aria-pressed={pinned}
        onClick={() => onPinnedChange?.(!pinned)}
        title={pinned ? 'Unpin editor toolbar' : 'Pin editor toolbar while scrolling'}
        className={`h-7 rounded-full gap-1 px-2.5 text-[11px] whitespace-nowrap shrink-0 ${
          pinned
            ? 'bg-primary text-primary-foreground hover:bg-primary/90'
            : 'border-primary/30 text-primary hover:bg-primary/10'
        }`}
      >
        {pinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
        <span>{pinned ? 'Pinned' : 'Pin'}</span>
      </Button>
    </div>
  );

  const outerPositionClass = isSide
    ? `manila-folder manila-folder-titled bg-card rounded-2xl border border-border shadow-sm w-full md:w-64 lg:w-72 shrink-0 ${
        pinned ? 'companion-pinned sticky top-9 z-30 shadow-md ring-1 ring-primary/20' : ''
      }`
    : `manila-folder manila-folder-titled bg-card rounded-2xl border border-border shadow-sm ${
        pinned ? 'companion-pinned sticky top-9 z-30 shadow-md ring-1 ring-primary/20' : ''
      }`;

  const innerScrollClass = isSide
    ? `p-3 flex flex-col gap-2 ${
        pinned ? 'max-h-[calc(100vh-3.5rem)] overflow-y-auto' : ''
      }`
    : 'p-3 flex flex-wrap items-center gap-2';

  return (
    <aside
      aria-label="Editor tools"
      className={outerPositionClass}
    >
      <ManilaFolderTab compact icon={<Wrench className="h-3.5 w-3.5" />}>
        Editor tools
      </ManilaFolderTab>
      <div className={innerScrollClass}>
        {isSide && dockPinControls}

        {/* Draft settings + Dock & Pin when Top */}
        <DraftSettingsDialog
          shafts={draft.shafts}
          treadles={draft.treadles}
          warpEnds={draft.warpEnds}
          weftPicks={draft.weftPicks}
          sinkingShaft={sinkingShaft}
          countermarch={countermarch}
          multipleTreadles={multipleTreadles}
          doubleWidth={Boolean(projectNotes.double_width)}
          foldSide={projectNotes.fold_side === 'right' ? 'right' : 'left'}
          onToggleSinkingShaft={onToggleSinkingShaft}
          onToggleCountermarch={onToggleCountermarch}
          onToggleMultipleTreadles={onToggleMultipleTreadles}
          onToggleDoubleWidth={onToggleDoubleWidth}
          onChangeFoldSide={onChangeFoldSide}
          cellDisplayMode={cellDisplayMode}
          onCellDisplayModeChange={onCellDisplayModeChange}
          onSettingsChange={onSettingsChange}
          className={isSide ? 'w-full justify-center' : ''}
        />

        {!isSide && (
          <>
            {dockPinControls}
            {divider}
          </>
        )}

        {isSide && divider}

        {/* Yarn Color Pickers & Color Sett */}
        <div className={isSide ? 'flex flex-wrap items-center gap-1.5' : 'contents'}>
          <ColorPicker
            color={activeWarpColor}
            onChange={onWarpColorChange}
            label="Warp"
            unit="ends"
            onArmEffect={(effect) => onArmYarnBrush?.({ target: 'warp', ...effect })}
            onFillAll={(effect) => onFillAll?.('warp', effect)}
            onCopyToBoth={() => onCopyColorsToBoth?.('warp')}
            onCopySequence={() => onCopyColorSequence?.('warp')}
            copySequenceLabel="Copy All Warp Colors to Weft"
            swatches={activePalette?.colors}
            swatchName={activePalette?.name}
            onClearSwatches={onClearSwatches}
          />
          <ColorPicker
            color={activeWeftColor}
            onChange={onWeftColorChange}
            label="Weft"
            unit="picks"
            onArmEffect={(effect) => onArmYarnBrush?.({ target: 'weft', ...effect })}
            onFillAll={(effect) => onFillAll?.('weft', effect)}
            onCopyToBoth={() => onCopyColorsToBoth?.('weft')}
            onCopySequence={() => onCopyColorSequence?.('weft')}
            copySequenceLabel="Copy All Weft Colors to Warp"
            swatches={activePalette?.colors}
            swatchName={activePalette?.name}
            onClearSwatches={onClearSwatches}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenSettModal}
            className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10 whitespace-nowrap shrink-0"
          >
            <Grid2X2 className="w-3.5 h-3.5" /> Warp &amp; Weft Color Sett
          </Button>
          {yarnBrush && (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground italic">
              <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>
                Drag across {yarnBrush.target === 'warp' ? 'warp ends' : 'weft picks'} to place {yarnBrush.mode === 'ombre' ? 'ombré' : 'marled'}
              </span>
              <button
                type="button"
                aria-label="Cancel yarn effect brush"
                onClick={onCancelYarnBrush}
                className="ml-1 text-destructive hover:underline shrink-0"
              >
                <X className="w-3 h-3 inline" />
              </button>
            </span>
          )}
        </div>

        {divider}

        {/* Draw / Erase & Select / Copy / Paste / Repeat */}
        <div className={isSide ? 'flex flex-wrap items-center gap-1.5' : 'contents'}>
          <Button
            variant={drawingActive ? 'default' : 'outline'}
            size="sm"
            onClick={onToggleDrawOrErase}
            className={`rounded-full gap-1.5 whitespace-nowrap shrink-0 ${
              eraserMode || drawingActive
                ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                : 'border-primary/30 text-primary hover:bg-primary/10'
            }`}
          >
            {eraserMode ? <Eraser className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
            {eraserMode ? 'Erasing' : 'Draw'}
          </Button>

          {cp.mode === null && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onStartSelect?.()}
              className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10 whitespace-nowrap shrink-0"
            >
              <MousePointer2 className="w-3.5 h-3.5" /> Select (copy/paste/repeat)
            </Button>
          )}

          {cp.clipboard && cp.mode !== 'pasting' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onStartPaste?.()}
              className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10 whitespace-nowrap shrink-0"
            >
              <ClipboardPaste className="w-3.5 h-3.5" /> Paste
            </Button>
          )}

          {isSelectMode && (
            <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground italic">
              <MousePointer2 className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>Drag across warp ends, weft picks, treadles, or warp/weft colors…</span>
              {cp.mode === 'selected' && (
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full gap-1 h-6 px-2 text-xs border-primary/40 text-primary"
                  onClick={() => copyAction?.()}
                >
                  <Copy className="w-3 h-3" /> Copy
                </Button>
              )}
              {cp.mode === 'selected' && repeatRange && (
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full gap-1 h-6 px-2 text-xs border-primary/40 text-primary"
                  onClick={onOpenRepeat}
                >
                  <Repeat className="w-3 h-3" /> Repeat
                </Button>
              )}
              <button
                type="button"
                aria-label="Cancel selection"
                onClick={cp.cancel}
                className="ml-1 text-destructive hover:underline shrink-0"
              >
                <X className="w-3 h-3 inline" />
              </button>
            </span>
          )}

          {isPasteMode && cp.clipboard && (
            <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground italic">
              <ClipboardPaste className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>
                {copiedCount} {copiedMeta?.unit} copied — tap starting {copiedMeta?.start} ({copiedMeta?.where})
              </span>
              <button
                type="button"
                aria-label="Cancel paste"
                onClick={cp.exitPaste}
                className="ml-1 text-destructive hover:underline shrink-0"
              >
                <X className="w-3 h-3 inline" />
              </button>
            </span>
          )}
        </div>

        {divider}

        {/* Zoom + Quick Transforms */}
        <div className={isSide ? 'flex flex-wrap items-center gap-1.5' : 'contents'}>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Zoom out"
              title="Zoom out"
              onClick={onZoomOut}
              disabled={safeZoom <= minZoom}
              className="h-7 w-7"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </Button>
            <span className="text-xs font-mono font-semibold tabular-nums text-muted-foreground w-11 text-center">
              {Math.round(safeZoom * 100)}%
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Zoom in"
              title="Zoom in"
              onClick={onZoomIn}
              disabled={safeZoom >= maxZoom}
              className="h-7 w-7"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </Button>
          </div>

          <DrawMenu
            onStraightThreading={onStraightThreading}
            onPointThreading={onPointThreading}
            onStraightTreadling={onStraightTreadling}
            onPointTreadling={onPointTreadling}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenTurnDraft}
            className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10 whitespace-nowrap shrink-0"
          >
            <RotateCw className="w-3.5 h-3.5" /> Turn Draft
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenMirrorDraft}
            className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10 whitespace-nowrap shrink-0"
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" /> Mirror / Flip
          </Button>
        </div>

        {!demoMode && (
          <>
            {divider}
            <div className={isSide ? 'flex flex-wrap items-center gap-1.5' : 'contents'}>
              <PaletteManager
                currentPalette={currentPalette}
                activePaletteKey={activePalette?.id || activePalette?.name || '__default__'}
                onSelectPalette={onSelectPalette}
              />
              <SavedDrafts onLoad={onLoadDraft} />
              <DraftFileMenu
                draft={draft}
                title={title}
                notes={notes}
                author={user?.user_metadata?.full_name || user?.email?.split('@')[0] || ''}
                projectNotes={projectNotes}
                sinkingShaft={sinkingShaft}
                countermarch={countermarch}
                multipleTreadles={multipleTreadles}
                onImport={onImport}
                onOpenFile={onOpenDraftFile}
              />
              <DraftHistory draftId={draftId} onRestore={onRestoreRevision} />
            </div>
          </>
        )}

        {divider}

        <HelpDialog defaultTab="drafting" />
      </div>
    </aside>
  );
}
