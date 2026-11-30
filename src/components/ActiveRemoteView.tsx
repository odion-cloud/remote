import { useState } from 'react';
import {
  ArrowLeft,
  Menu,
  Pencil,
  Check,
  Plus,
  Minus,
  ChevronUp,
  ChevronDown,
  Power,
  X,
  Trash2,
  Activity,
  GripVertical,
} from 'lucide-react';
import {
  KeycapFinish,
  RemoteButton,
  RemoteProfile,
  TransmissionEvent,
} from '../types/remote';
import { DeviceCategoryIcon, renderRemoteKeyIcon } from './DeviceIcons';
import { KeyEditorPanel } from './KeyEditorPanel';
import { OscilloscopeMonitor } from './OscilloscopeMonitor';
import { formatFrequency } from '../engine/irEngine';

interface ActiveRemoteViewProps {
  remotes: RemoteProfile[];
  remote: RemoteProfile;
  pulseCounter: number;
  lastTx: TransmissionEvent | null;
  txHistory: TransmissionEvent[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackToHome: () => void;
  onSelectRemote: (id: string) => void;
  onOpenAddWizard: () => void;
  onDeleteRemote: (id: string) => void;
  onPressButton: (button: RemoteButton) => void;
  onUpdateAcFan: (delta: -1 | 1) => void;
  onUpdateButton: (updated: RemoteButton) => void;
  onDeleteButton: (buttonId: string) => void;
  onAddCustomButton: () => void;
  onReorderButtons: (sourceId: string, targetId: string) => void;
  onSelectHistoryEvent: (ev: TransmissionEvent) => void;
}

function getFinishClass(finish: KeycapFinish): string {
  switch (finish) {
    case 'red':
      return 'elastomer-key elastomer-key-red text-white';
    case 'emerald':
      return 'elastomer-key elastomer-key-emerald text-white';
    case 'amber':
      return 'elastomer-key elastomer-key-amber text-[#121316] font-semibold';
    case 'slate':
      return 'elastomer-key elastomer-key-slate text-[#E6E8EC]';
    case 'cobalt':
      return 'elastomer-key elastomer-key-cobalt text-white';
    case 'teal':
      return 'elastomer-key elastomer-key-teal text-white';
    case 'charcoal':
    default:
      return 'elastomer-key text-[#E6E8EC]';
  }
}

export function ActiveRemoteView({
  remotes,
  remote,
  pulseCounter,
  lastTx,
  txHistory,
  soundEnabled,
  onToggleSound,
  onBackToHome,
  onSelectRemote,
  onOpenAddWizard,
  onDeleteRemote,
  onPressButton,
  onUpdateAcFan,
  onUpdateButton,
  onDeleteButton,
  onAddCustomButton,
  onReorderButtons,
  onSelectHistoryEvent,
}: ActiveRemoteViewProps) {
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingButtonId, setEditingButtonId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signalSheetOpen, setSignalSheetOpen] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const editingButton =
    remote.buttons.find((b) => b.id === editingButtonId) ?? null;

  const handleKeyTap = (btn: RemoteButton) => {
    if (isEditMode) {
      setEditingButtonId(btn.id);
    } else {
      onPressButton(btn);
    }
  };

  // Drag & Drop handlers for Edit Mode
  const dragProps = (btnId: string) => ({
    draggable: isEditMode,
    onDragStart: (e: React.DragEvent) => {
      if (!isEditMode) return;
      setDraggedId(btnId);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', btnId);
    },
    onDragOver: (e: React.DragEvent) => {
      if (!isEditMode) return;
      e.preventDefault();
      setDragOverId(btnId);
    },
    onDragLeave: () => setDragOverId((prev) => (prev === btnId ? null : prev)),
    onDrop: (e: React.DragEvent) => {
      if (!isEditMode) return;
      e.preventDefault();
      const src = draggedId || e.dataTransfer.getData('text/plain');
      if (src && src !== btnId) onReorderButtons(src, btnId);
      setDraggedId(null);
      setDragOverId(null);
    },
    onDragEnd: () => {
      setDraggedId(null);
      setDragOverId(null);
    },
  });

  // Group remotes by room for the Slide-Over Drawer
  const rooms = Array.from(new Set(remotes.map((r) => r.room)));

  // Categorize buttons cleanly
  const topButtons = remote.buttons.filter((b) => b.section === 'top');
  const dpadUp = remote.buttons.find((b) => b.role === 'up');
  const dpadDown = remote.buttons.find((b) => b.role === 'down');
  const dpadLeft = remote.buttons.find((b) => b.role === 'left');
  const dpadRight = remote.buttons.find((b) => b.role === 'right');
  const dpadOk = remote.buttons.find((b) => b.role === 'ok');
  const chUp = remote.buttons.find((b) => b.role === 'ch_up');
  const chDown = remote.buttons.find((b) => b.role === 'ch_down');
  const volUp = remote.buttons.find((b) => b.role === 'vol_up' || b.role === 'temp_up');
  const volDown = remote.buttons.find((b) => b.role === 'vol_down' || b.role === 'temp_down');
  const utilityButtons = remote.buttons.filter((b) => b.section === 'utility');
  const numpadButtons = remote.buttons.filter((b) => b.section === 'numpad');
  const customButtons = remote.buttons.filter((b) => b.section === 'custom');
  const gridButtons = remote.buttons.filter((b) => b.section === 'grid');

  const isMediaRemote = Boolean(dpadUp && dpadDown && dpadLeft && dpadRight && dpadOk);
  const isAcRemote = remote.deviceType === 'Air Conditioner' && Boolean(remote.acState);

  // AC Circular Temperature Dial Math (16°C to 30°C)
  const acTemp = remote.acState?.temperature ?? 22;
  const acFraction = Math.min(1, Math.max(0, (acTemp - 16) / (30 - 16)));
  const dialRadius = 86;
  const dialCircumference = 2 * Math.PI * dialRadius;
  const arcSpan = dialCircumference * 0.72; // 260-degree precision sweep
  const activeArcLength = arcSpan * acFraction;

  const renderRoundButton = (btn: RemoteButton, sizeClass = 'w-14 h-14', showLabelUnder = false) => {
    const selected = isEditMode && editingButtonId === btn.id;
    const isDrop = isEditMode && dragOverId === btn.id && draggedId !== btn.id;
    return (
      <div key={btn.id} {...dragProps(btn.id)} className="relative flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={() => handleKeyTap(btn)}
          aria-label={btn.label}
          className={`${sizeClass} rounded-full flex flex-col items-center justify-center gap-0.5 select-none ${getFinishClass(
            btn.finish
          )} ${selected ? 'ring-2 ring-[#FF9F1C]' : ''} ${
            isDrop ? 'ring-2 ring-dashed ring-[#FF9F1C]' : ''
          }`}
        >
          {btn.icon ? renderRemoteKeyIcon(btn.icon, 'w-5 h-5') : null}
          {!btn.icon || (!showLabelUnder && (btn.label === 'TV/AV' || btn.label === 'Source' || btn.label === 'EPG')) ? (
            <span className="text-[11px] font-semibold leading-none">{btn.label}</span>
          ) : null}
        </button>
        {showLabelUnder && (
          <span className="text-[11px] font-medium text-[#8C92A0] leading-none select-none">
            {btn.label}
          </span>
        )}
        {isEditMode && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteButton(btn.id);
            }}
            aria-label={`Delete ${btn.label}`}
            className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#121316] border border-[#E63946] text-[#E63946] flex items-center justify-center"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    );
  };

  const renderNumpadButton = (btn: RemoteButton) => {
    const selected = isEditMode && editingButtonId === btn.id;
    const isDrop = isEditMode && dragOverId === btn.id && draggedId !== btn.id;
    return (
      <div
        key={btn.id}
        {...dragProps(btn.id)}
        className={`relative ${btn.colSpan === 2 ? 'col-span-2' : ''}`}
      >
        <button
          type="button"
          onClick={() => handleKeyTap(btn)}
          aria-label={btn.label}
          className={`w-full h-14 rounded-2xl flex items-center justify-center gap-1.5 text-base font-mono font-semibold select-none ${getFinishClass(
            btn.finish
          )} ${selected ? 'ring-2 ring-[#FF9F1C]' : ''} ${
            isDrop ? 'ring-2 ring-dashed ring-[#FF9F1C]' : ''
          }`}
        >
          {btn.icon && renderRemoteKeyIcon(btn.icon, 'w-4 h-4')}
          <span className={btn.icon ? 'text-xs font-sans font-semibold' : ''}>{btn.label}</span>
        </button>
        {isEditMode && (
          <>
            <span className="pointer-events-none absolute top-1.5 left-1.5 text-[#8C92A0]">
              <GripVertical className="w-3 h-3" />
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteButton(btn.id);
              }}
              aria-label={`Delete ${btn.label}`}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#121316] border border-[#E63946] text-[#E63946] flex items-center justify-center"
            >
              <X className="w-3 h-3" />
            </button>
          </>
        )}
      </div>
    );
  };

  const renderTileButton = (btn: RemoteButton) => {
    const selected = isEditMode && editingButtonId === btn.id;
    const isDrop = isEditMode && dragOverId === btn.id && draggedId !== btn.id;
    return (
      <div
        key={btn.id}
        {...dragProps(btn.id)}
        className={`relative ${btn.colSpan === 2 ? 'col-span-2' : ''}`}
      >
        <button
          type="button"
          onClick={() => handleKeyTap(btn)}
          className={`w-full min-h-[64px] px-3 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 select-none ${getFinishClass(
            btn.finish
          )} ${selected ? 'ring-2 ring-[#FF9F1C]' : ''} ${
            isDrop ? 'ring-2 ring-dashed ring-[#FF9F1C]' : ''
          }`}
        >
          {btn.icon && renderRemoteKeyIcon(btn.icon, 'w-4 h-4')}
          <span className="text-xs font-medium leading-tight text-center truncate max-w-full">
            {btn.label}
          </span>
        </button>
        {isEditMode && (
          <>
            <span className="pointer-events-none absolute top-2 left-2 text-[#8C92A0]">
              <GripVertical className="w-3.5 h-3.5" />
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteButton(btn.id);
              }}
              aria-label={`Delete ${btn.label}`}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#121316] border border-[#E63946] text-[#E63946] flex items-center justify-center"
            >
              <X className="w-3 h-3" />
            </button>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-5 pb-28 flex flex-col gap-5 relative">
      {/* Top-Edge IR Emitter Pulse Bar */}
      <div className="w-full h-1 rounded-full bg-[#16181D] overflow-hidden">
        {pulseCounter > 0 && (
          <div
            key={pulseCounter}
            className="ir-pulse-wave h-full w-full bg-[#FF9F1C]"
          />
        )}
      </div>

      {/* Dedicated Remote Header Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBackToHome}
            aria-label="Back to all remotes"
            className="w-10 h-10 rounded-full bg-[#16181D] border border-[#2E323B] hover:border-[#FF9F1C] flex items-center justify-center text-[#E6E8EC] shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open remote switcher drawer"
            className="w-10 h-10 rounded-full bg-[#16181D] border border-[#2E323B] hover:border-[#FF9F1C] flex items-center justify-center text-[#E6E8EC] shrink-0 transition-colors"
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="min-w-0 pl-1">
            <h1 className="text-base sm:text-lg font-semibold text-[#E6E8EC] truncate">
              {remote.name}
            </h1>
            <p className="text-xs font-mono text-[#8C92A0] truncate">
              {remote.modelCode} ·{' '}
              {remote.transport === 'WIFI'
                ? remote.ipAddress ?? 'Wi-Fi'
                : formatFrequency(remote.carrierHz)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSignalSheetOpen(true)}
            title="Inspect live IR waveform & hex signal"
            aria-label="Inspect signal monitor"
            className="h-9 px-2.5 rounded-lg bg-[#16181D] border border-[#2E323B] hover:border-[#FF9F1C] text-xs font-mono tabular-nums text-[#FF9F1C] flex items-center gap-1.5 transition-colors"
          >
            <Activity className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {lastTx ? lastTx.hexCode.slice(0, 8) : 'Signal'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsEditMode((e) => {
                const next = !e;
                if (!next) setEditingButtonId(null);
                return next;
              });
            }}
            className={`h-9 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              isEditMode
                ? 'bg-[#FF9F1C] border-[#FF9F1C] text-[#121316]'
                : 'bg-[#16181D] border-[#2E323B] text-[#E6E8EC] hover:border-[#454B59]'
            }`}
          >
            {isEditMode ? <Check className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
            <span>{isEditMode ? 'Done' : 'Edit'}</span>
          </button>
        </div>
      </div>

      {isEditMode && (
        <div className="px-4 py-2.5 rounded-xl bg-[#16181D] border border-[#FF9F1C]/50 text-xs text-[#E6E8EC] flex items-center justify-between gap-3">
          <span>Tap any key to customize label, color, icon, or hex. Drag keys to reorder.</span>
          <button
            type="button"
            onClick={onAddCustomButton}
            className="px-3 py-1.5 rounded-lg bg-[#FF9F1C] text-[#121316] font-semibold whitespace-nowrap shrink-0"
          >
            + Add Key
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* LAYOUT 1: AIR CONDITIONER REMOTE                                  */}
      {/* ================================================================= */}
      {isAcRemote && remote.acState && (
        <div className="flex flex-col gap-6">
          <div className="chassis-surface border border-[#2E323B] rounded-3xl p-6 sm:p-8 flex flex-col items-center gap-7">
            {/* Circular SVG Temperature Dial */}
            <div className="relative w-56 h-56 flex items-center justify-center">
              <svg viewBox="0 0 210 210" className="w-full h-full -rotate-[220deg]">
                <circle
                  cx="105"
                  cy="105"
                  r={dialRadius}
                  fill="none"
                  stroke="#1E2025"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={`${arcSpan} ${dialCircumference}`}
                />
                <circle
                  cx="105"
                  cy="105"
                  r={dialRadius}
                  fill="none"
                  stroke={remote.acState.power ? '#FF9F1C' : '#3A3F4B'}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={`${activeArcLength} ${dialCircumference}`}
                  className="transition-all duration-200"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] font-mono text-[#8C92A0] tracking-wider">
                  {remote.acState.power ? remote.acState.mode : 'STANDBY'}
                </span>
                <div
                  className={`text-5xl font-bold font-mono tabular-nums mt-0.5 ${
                    remote.acState.power ? 'text-[#FF9F1C]' : 'text-[#525866]'
                  }`}
                >
                  {acTemp}
                </div>
                <span className="text-xs text-[#8C92A0] mt-1">° Celsius</span>
              </div>

              <span className="absolute bottom-4 left-3 text-[11px] font-mono text-[#6E7482]">
                16°C
              </span>
              <span className="absolute bottom-4 right-3 text-[11px] font-mono text-[#6E7482]">
                30°C
              </span>
            </div>

            {/* Temperature Stepper */}
            <div className="recessed-well rounded-full p-2 flex items-center justify-between gap-6 w-full max-w-[260px]">
              <button
                type="button"
                onClick={() => volDown && handleKeyTap(volDown)}
                aria-label="Decrease temperature"
                className="elastomer-key w-11 h-11 rounded-full flex items-center justify-center text-[#E6E8EC] hover:text-[#FF9F1C]"
              >
                <Minus className="w-5 h-5" />
              </button>
              <span className="text-sm font-semibold text-[#E6E8EC]">Temperature</span>
              <button
                type="button"
                onClick={() => volUp && handleKeyTap(volUp)}
                aria-label="Increase temperature"
                className="elastomer-key elastomer-key-amber w-11 h-11 rounded-full flex items-center justify-center text-[#121316]"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            {/* Segmented Fan Speed Card */}
            <div className="w-full bg-[#0D0E11] border border-[#2E323B] rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#E6E8EC]">Fan Speed</span>
                <span className="font-mono text-[#FF9F1C]">
                  {remote.acState.fanAuto
                    ? 'AUTO'
                    : remote.acState.fanLevel === 1
                    ? 'LOW'
                    : remote.acState.fanLevel === 2
                    ? 'MED'
                    : 'HIGH'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3].map((lvl) => (
                  <div
                    key={lvl}
                    className={`h-3.5 rounded-md transition-colors ${
                      remote.acState?.power && (remote.acState?.fanLevel ?? 1) >= lvl
                        ? 'bg-[#FF9F1C]'
                        : 'bg-[#1E2025]'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => onUpdateAcFan(-1)}
                  aria-label="Decrease fan speed"
                  className="w-10 h-9 rounded-lg bg-[#1E2025] border border-[#2E323B] hover:border-[#FF9F1C] flex items-center justify-center text-[#E6E8EC]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateAcFan(1)}
                  aria-label="Increase fan speed"
                  className="w-10 h-9 rounded-lg bg-[#1E2025] border border-[#2E323B] hover:border-[#FF9F1C] flex items-center justify-center text-[#E6E8EC]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Dedicated Separate OFF & ON Power Keys */}
            <div className="grid grid-cols-2 gap-6 w-full max-w-[280px]">
              {topButtons.map((btn) => (
                <div key={btn.id} className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleKeyTap(btn)}
                    className={`w-full h-14 rounded-full flex items-center justify-center ${getFinishClass(
                      btn.finish
                    )}`}
                  >
                    <Power className="w-6 h-6" />
                  </button>
                  <span className="text-xs font-semibold tracking-wider text-[#E6E8EC]">
                    {btn.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Inline 3-Column Lower AC Function Keys */}
          <div className="grid grid-cols-3 gap-3.5">
            {gridButtons.map((btn) => renderTileButton(btn))}
            {customButtons.map((btn) => renderTileButton(btn))}
            {isEditMode && (
              <button
                type="button"
                onClick={onAddCustomButton}
                className="min-h-[64px] rounded-2xl border border-dashed border-[#FF9F1C]/60 text-xs font-semibold text-[#FF9F1C] flex flex-col items-center justify-center gap-1 hover:bg-[#1E2025] transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Key</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* LAYOUT 2: TV / SET TOP BOX / MEDIA REMOTE (100% INLINE, NO MODALS) */}
      {/* ================================================================= */}
      {!isAcRemote && isMediaRemote && dpadUp && dpadDown && dpadLeft && dpadRight && dpadOk && (
        <div className="chassis-surface border border-[#2E323B] rounded-[32px] p-5 sm:p-7 flex flex-col gap-7">
          {/* Top Row: Power (Red) · Fav/EPG · TV/AV */}
          <div className="flex items-center justify-between px-1">
            {topButtons[0] && renderRoundButton(topButtons[0], 'w-14 h-14')}
            {topButtons[1] && renderRoundButton(topButtons[1], 'w-16 h-16')}
            {topButtons[2] && renderRoundButton(topButtons[2], 'w-14 h-14')}
          </div>

          {/* Center Ergonomic Trio: Left CH Rocker · Circular D-Pad · Right VOL Rocker */}
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            {/* Left Vertical CH Column */}
            <div className="recessed-well rounded-full py-2.5 px-1.5 flex flex-col items-center justify-between h-[212px] w-14 shrink-0">
              {chUp && (
                <button
                  type="button"
                  onClick={() => handleKeyTap(chUp)}
                  aria-label="Channel Up"
                  className="elastomer-key w-11 h-14 rounded-full flex items-center justify-center text-[#E6E8EC] hover:text-[#FF9F1C]"
                >
                  <ChevronUp className="w-5 h-5" />
                </button>
              )}
              <span className="text-[11px] font-mono font-semibold text-[#8C92A0] select-none">
                CH
              </span>
              {chDown && (
                <button
                  type="button"
                  onClick={() => handleKeyTap(chDown)}
                  aria-label="Channel Down"
                  className="elastomer-key w-11 h-14 rounded-full flex items-center justify-center text-[#E6E8EC] hover:text-[#FF9F1C]"
                >
                  <ChevronDown className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Large Tactile Circular D-Pad Ring */}
            <div className="recessed-well w-[204px] h-[204px] sm:w-[228px] sm:h-[228px] rounded-full p-2.5 relative flex items-center justify-center shrink-0">
              {/* Up */}
              <button
                type="button"
                onClick={() => handleKeyTap(dpadUp)}
                aria-label="Up"
                className="absolute top-2.5 left-1/2 -translate-x-1/2 w-16 h-11 rounded-full hover:bg-[#1E2025] active:scale-95 flex items-center justify-center text-[#A3A9B5] hover:text-[#FF9F1C] transition-all"
              >
                <span className="w-2 h-2 rounded-full bg-current" />
              </button>
              {/* Down */}
              <button
                type="button"
                onClick={() => handleKeyTap(dpadDown)}
                aria-label="Down"
                className="absolute bottom-2.5 left-1/2 -translate-x-1/2 w-16 h-11 rounded-full hover:bg-[#1E2025] active:scale-95 flex items-center justify-center text-[#A3A9B5] hover:text-[#FF9F1C] transition-all"
              >
                <span className="w-2 h-2 rounded-full bg-current" />
              </button>
              {/* Left */}
              <button
                type="button"
                onClick={() => handleKeyTap(dpadLeft)}
                aria-label="Left"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-11 h-16 rounded-full hover:bg-[#1E2025] active:scale-95 flex items-center justify-center text-[#A3A9B5] hover:text-[#FF9F1C] transition-all"
              >
                <span className="w-2 h-2 rounded-full bg-current" />
              </button>
              {/* Right */}
              <button
                type="button"
                onClick={() => handleKeyTap(dpadRight)}
                aria-label="Right"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-11 h-16 rounded-full hover:bg-[#1E2025] active:scale-95 flex items-center justify-center text-[#A3A9B5] hover:text-[#FF9F1C] transition-all"
              >
                <span className="w-2 h-2 rounded-full bg-current" />
              </button>

              {/* Raised Center OK Core */}
              <button
                type="button"
                onClick={() => handleKeyTap(dpadOk)}
                className={`w-24 h-24 rounded-full flex items-center justify-center text-sm font-semibold tracking-wider ${getFinishClass(
                  dpadOk.finish
                )}`}
              >
                {dpadOk.label}
              </button>
            </div>

            {/* Right Vertical VOL Column */}
            <div className="recessed-well rounded-full py-2.5 px-1.5 flex flex-col items-center justify-between h-[212px] w-14 shrink-0">
              {volUp && (
                <button
                  type="button"
                  onClick={() => handleKeyTap(volUp)}
                  aria-label="Volume Up"
                  className="elastomer-key w-11 h-14 rounded-full flex items-center justify-center text-[#E6E8EC] hover:text-[#FF9F1C]"
                >
                  <Plus className="w-5 h-5" />
                </button>
              )}
              <span className="text-[11px] font-mono font-semibold text-[#8C92A0] select-none">
                VOL
              </span>
              {volDown && (
                <button
                  type="button"
                  onClick={() => handleKeyTap(volDown)}
                  aria-label="Volume Down"
                  className="elastomer-key w-11 h-14 rounded-full flex items-center justify-center text-[#E6E8EC] hover:text-[#FF9F1C]"
                >
                  <Minus className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          {/* Utility Navigation Bank (Orderly 3-column grid: Back · Info · Mute / Menu · Home · Exit) */}
          {utilityButtons.length > 0 && (
            <div className="grid grid-cols-3 gap-y-5 gap-x-3 justify-items-center pt-1">
              {utilityButtons.map((btn) => renderRoundButton(btn, 'w-14 h-14', true))}
            </div>
          )}

          {/* INLINE NUMBER PAD (Arranged orderly at the bottom — NO MODAL) */}
          {numpadButtons.length > 0 && (
            <div className="pt-5 border-t border-[#2E323B]/80 flex flex-col gap-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-mono font-semibold tracking-wider uppercase text-[#8C92A0]">
                  Number Pad
                </span>
                <span className="text-[11px] font-mono text-[#6E7482]">0 – 9</span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {numpadButtons.map((btn) => renderNumpadButton(btn))}
              </div>
            </div>
          )}

          {/* INLINE MEDIA & CUSTOM KEYS (Arranged orderly right below Number Pad — NO MODAL) */}
          {(customButtons.length > 0 || gridButtons.length > 0 || isEditMode) && (
            <div className="pt-5 border-t border-[#2E323B]/80 flex flex-col gap-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-mono font-semibold tracking-wider uppercase text-[#8C92A0]">
                  Media &amp; Custom Keys
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onAddCustomButton();
                    setIsEditMode(true);
                  }}
                  className="text-[11px] font-semibold text-[#FF9F1C] hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom</span>
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[...customButtons, ...gridButtons].map((btn) => renderTileButton(btn))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* LAYOUT 3: SPECIALTY APPLIANCES & IMPORTED FLIPPER REMOTES         */}
      {/* ================================================================= */}
      {!isAcRemote && !isMediaRemote && (
        <div className="chassis-surface border border-[#2E323B] rounded-[32px] p-6 flex flex-col gap-5">
          <div className="grid grid-cols-3 gap-3.5">
            {remote.buttons.map((btn) => renderTileButton(btn))}
            {isEditMode && (
              <button
                type="button"
                onClick={onAddCustomButton}
                className="min-h-[64px] rounded-2xl border border-dashed border-[#FF9F1C]/60 text-xs font-semibold text-[#FF9F1C] flex flex-col items-center justify-center gap-1 hover:bg-[#1E2025] transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Key</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SLIDE-OVER REMOTE SWITCHER DRAWER BY ROOM                         */}
      {/* ================================================================= */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-80 max-w-[85vw] bg-[#121316] border-r border-[#2E323B] h-full flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-[#2E323B] flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#E6E8EC]">My Remotes</h2>
                <p className="text-xs font-mono text-[#8C92A0]">
                  {remotes.length} saved · Unlimited
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenAddWizard();
                  }}
                  aria-label="Add new remote"
                  className="w-9 h-9 rounded-lg bg-[#1E2025] border border-[#2E323B] hover:border-[#FF9F1C] flex items-center justify-center text-[#FF9F1C]"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close drawer"
                  className="w-9 h-9 rounded-lg hover:bg-[#1E2025] flex items-center justify-center text-[#8C92A0]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto py-3 px-3 flex flex-col gap-5">
              {rooms.map((roomName) => {
                const roomRemotes = remotes.filter((r) => r.room === roomName);
                return (
                  <div key={roomName} className="flex flex-col gap-1.5">
                    <div className="px-2 text-xs font-semibold text-[#8C92A0]">{roomName}</div>
                    {roomRemotes.map((item) => {
                      const active = item.id === remote.id;
                      return (
                        <div
                          key={item.id}
                          className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                            active
                              ? 'bg-[#1E2025] border-[#FF9F1C]/80'
                              : 'bg-transparent border-transparent hover:bg-[#181A20]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onSelectRemote(item.id);
                              setDrawerOpen(false);
                              setIsEditMode(false);
                              setEditingButtonId(null);
                            }}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left"
                          >
                            <span
                              className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${
                                active
                                  ? 'border-[#FF9F1C] text-[#FF9F1C] bg-[#121316]'
                                  : 'border-[#2E323B] text-[#8C92A0] bg-[#16181D]'
                              }`}
                            >
                              <DeviceCategoryIcon type={item.deviceType} className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[#E6E8EC] truncate">
                                {item.name}
                              </div>
                              <div className="text-[11px] font-mono text-[#8C92A0] truncate">
                                {item.modelCode}
                              </div>
                            </div>
                          </button>

                          {remotes.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeleteRemote(item.id)}
                              aria-label={`Delete ${item.name}`}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6E7482] hover:text-[#E63946] shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            <div className="px-5 py-3 border-t border-[#2E323B] text-[11px] font-mono text-[#8C92A0]">
              IR Driver: ConsumerIrManager HAL
            </div>
          </aside>
        </div>
      )}

      {/* ================================================================= */}
      {/* EDIT MODE KEY INSPECTOR SHEET (Appears cleanly when editing a key) */}
      {/* ================================================================= */}
      {isEditMode && editingButton && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md relative">
            <button
              type="button"
              onClick={() => setEditingButtonId(null)}
              aria-label="Close key editor"
              className="absolute -top-11 right-0 h-9 px-3 rounded-lg bg-[#1E2025] border border-[#2E323B] text-xs font-medium text-[#E6E8EC] flex items-center gap-1.5"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close Editor</span>
            </button>
            <KeyEditorPanel
              button={editingButton}
              isWifiRemote={remote.transport === 'WIFI'}
              onUpdateButton={onUpdateButton}
              onDeleteButton={(id) => {
                onDeleteButton(id);
                setEditingButtonId(null);
              }}
              onTestButton={onPressButton}
              onAddNewButton={onAddCustomButton}
            />
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* OPTIONAL COLLAPSIBLE HARDWARE SIGNAL OSCILLOSCOPE SHEET           */}
      {/* ================================================================= */}
      {signalSheetOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-xl relative max-h-[85vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSignalSheetOpen(false)}
              className="mb-2 ml-auto h-9 px-3 rounded-lg bg-[#1E2025] border border-[#2E323B] text-xs font-medium text-[#E6E8EC] flex items-center gap-1.5"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close Signal Monitor</span>
            </button>
            <OscilloscopeMonitor
              lastTx={lastTx}
              history={txHistory}
              soundEnabled={soundEnabled}
              onToggleSound={onToggleSound}
              onSelectHistoryEvent={onSelectHistoryEvent}
            />
          </div>
        </div>
      )}
    </div>
  );
}
