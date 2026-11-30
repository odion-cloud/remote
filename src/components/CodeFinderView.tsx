import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Ban,
  Check,
  Database,
  Radio,
  Circle,
  Square,
  X,
} from 'lucide-react';
import {
  DecodedIrSignal,
  ExcludedIrCode,
  IrProtocol,
  KeycapFinish,
  RemoteProfile,
  TransmissionEvent,
} from '../types/remote';
import {
  decodeIrPattern,
  formatFrequency,
  hexToIrPattern,
  parseFlipperIrFile,
  playTactileClick,
  SAMPLE_FLIPPER_IR_FILE,
  SAMPLE_PRONTO_SAMSUNG_POWER,
  triggerHaptic,
} from '../engine/irEngine';

interface CodeFinderViewProps {
  remotes: RemoteProfile[];
  excludedCodes: ExcludedIrCode[];
  soundEnabled: boolean;
  onEmitSignal: (ev: TransmissionEvent) => void;
  onExcludeCode: (entry: Omit<ExcludedIrCode, 'id' | 'excludedAt'>) => void;
  onOpenRcDatabase: () => void;
  onImportFlipperText: (content: string, remoteName: string, room: string) => void;
  onBindSignalToRemote: (params: {
    remoteId: string;
    targetButtonId: string | 'NEW';
    newLabel: string;
    finish: KeycapFinish;
    protocol: Exclude<IrProtocol, 'WIFI_CMD'>;
    carrierHz: number;
    hexCode: string;
  }) => void;
}

type FinderSubMode = 'search' | 'scanner' | 'pronto' | 'flipper';

const HARDWARE_BURSTS: {
  label: string;
  protocol: Exclude<IrProtocol, 'WIFI_CMD'>;
  carrierHz: number;
  hex: string;
}[] = [
  { label: 'Strong STB Power (00FF807F)', protocol: 'NEC', carrierHz: 38000, hex: '00FF807F' },
  { label: 'Samsung32 TV Power (E0E040BF)', protocol: 'SAMSUNG32', carrierHz: 37900, hex: 'E0E040BF' },
  { label: 'Sony TV Power (A90)', protocol: 'SONY', carrierHz: 40000, hex: 'A90' },
  { label: 'LG WebOS Mute (20DF906F)', protocol: 'NEC', carrierHz: 38000, hex: '20DF906F' },
  { label: 'Denon RC5 Power (0C0C)', protocol: 'RC5', carrierHz: 36000, hex: '0C0C' },
];

function toNecBytePair(val: number): string {
  const b = val & 0xff;
  const inv = (~b) & 0xff;
  return `${b.toString(16).padStart(2, '0')}${inv.toString(16).padStart(2, '0')}`.toUpperCase();
}

export function CodeFinderView({
  remotes,
  excludedCodes,
  soundEnabled,
  onEmitSignal,
  onExcludeCode,
  onOpenRcDatabase,
  onImportFlipperText,
  onBindSignalToRemote,
}: CodeFinderViewProps) {
  const [subMode, setSubMode] = useState<FinderSubMode>('search');

  // IrCode Finder Search Mode
  const [addressByte, setAddressByte] = useState(0); // 0 -> 00FF
  const [commandByte, setCommandByte] = useState(128); // 128 -> 807F (Strong Power!)
  const [autoRunning, setAutoRunning] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);

  // Save Target state
  const [targetRemoteId, setTargetRemoteId] = useState(remotes[0]?.id ?? '');
  const [targetButtonId, setTargetButtonId] = useState<string>('NEW');
  const [newKeyLabel, setNewKeyLabel] = useState('Power');
  const [newKeyFinish, setNewKeyFinish] = useState<KeycapFinish>('amber');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Learning Scanner Mode
  const [receiverSource, setReceiverSource] =
    useState<DecodedIrSignal['source']>('USB-C Receiver');
  const [isListening, setIsListening] = useState(false);
  const [capturedSignal, setCapturedSignal] = useState<DecodedIrSignal | null>(null);

  // Manual Hex / Pronto Mode
  const [manualProto, setManualProto] = useState<Exclude<IrProtocol, 'WIFI_CMD'>>('NEC');
  const [manualCarrierHz, setManualCarrierHz] = useState(38000);
  const [manualInput, setManualInput] = useState('00FF807F');

  // Flipper-IRDB (.ir) Importer Mode
  const [flipperName, setFlipperName] = useState('Samsung QLED (Flipper-IRDB)');
  const [flipperRoom, setFlipperRoom] = useState('Living Room');
  const [flipperText, setFlipperText] = useState(SAMPLE_FLIPPER_IR_FILE);
  const flipperFileRef = useRef<HTMLInputElement | null>(null);

  const autoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (autoTimerRef.current) window.clearInterval(autoTimerRef.current);
    };
  }, []);

  const addressHex = toNecBytePair(addressByte);
  const commandHex = toNecBytePair(commandByte);
  const fullSearchHex = `${addressHex}${commandHex}`;

  const isExcluded = excludedCodes.some(
    (e) => e.fullHex === fullSearchHex || (e.addressHex === addressHex && e.commandHex === '*')
  );

  const searchSignal = useMemo(
    () => hexToIrPattern('NEC', fullSearchHex, 38000),
    [fullSearchHex]
  );

  const manualSignal = useMemo(
    () => hexToIrPattern(manualProto, manualInput, manualCarrierHz),
    [manualProto, manualInput, manualCarrierHz]
  );

  const flipperPreview = useMemo(
    () => parseFlipperIrFile(flipperText, flipperName),
    [flipperText, flipperName]
  );

  const fireSearchCode = (addr: number, cmd: number) => {
    const hex = `${toNecBytePair(addr)}${toNecBytePair(cmd)}`;
    const encoded = hexToIrPattern('NEC', hex, 38000);
    if (soundEnabled) playTactileClick('standard');
    triggerHaptic(12);
    setPulseCount((c) => c + 1);
    onEmitSignal({
      id: `cf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      remoteName: 'IR Code Finder',
      buttonLabel: `0x${hex}`,
      transport: 'IR',
      protocol: 'NEC',
      carrierHz: 38000,
      hexCode: hex,
      patternMicros: encoded.patternMicros,
      totalDurationMs: encoded.totalDurationMs,
    });
  };

  const toggleAutoTest = () => {
    if (autoRunning) {
      if (autoTimerRef.current) window.clearInterval(autoTimerRef.current);
      autoTimerRef.current = null;
      setAutoRunning(false);
      return;
    }
    setAutoRunning(true);
    let currentCmd = commandByte;
    fireSearchCode(addressByte, currentCmd);
    autoTimerRef.current = window.setInterval(() => {
      currentCmd = (currentCmd + 1) & 0xff;
      setCommandByte(currentCmd);
      fireSearchCode(addressByte, currentCmd);
    }, 1500);
  };

  const handleStepAddress = (delta: number) => {
    if (autoRunning) toggleAutoTest();
    const next = (addressByte + delta + 256) & 0xff;
    setAddressByte(next);
  };

  const handleStepCommand = (delta: number) => {
    if (autoRunning) toggleAutoTest();
    const next = (commandByte + delta + 256) & 0xff;
    setCommandByte(next);
    fireSearchCode(addressByte, next);
  };

  const handleExcludeCurrent = () => {
    onExcludeCode({
      protocol: 'NEC',
      addressHex,
      commandHex,
      fullHex: fullSearchHex,
    });
    setStatusNotice(`Excluded ${fullSearchHex} from future sweeps.`);
    handleStepCommand(1);
  };

  const selectedRemote = remotes.find((r) => r.id === targetRemoteId) ?? remotes[0];

  const handleConfirmBind = (
    protocol: Exclude<IrProtocol, 'WIFI_CMD'>,
    carrierHz: number,
    hexCode: string
  ) => {
    if (!selectedRemote) return;
    onBindSignalToRemote({
      remoteId: selectedRemote.id,
      targetButtonId,
      newLabel: newKeyLabel.trim() || `Key ${hexCode.slice(0, 6)}`,
      finish: newKeyFinish,
      protocol,
      carrierHz,
      hexCode,
    });
    setSaveDialogOpen(false);
    setStatusNotice(`Saved ${protocol} (${hexCode.slice(0, 12)}) to ${selectedRemote.name}.`);
  };

  const renderMiniWave = (pattern: number[]) => {
    if (!pattern.length) return null;
    const total = pattern.reduce((a, b) => a + b, 0);
    if (!total) return null;
    let x = 0;
    const cmds = ['M 0 38'];
    pattern.forEach((us, i) => {
      const y = i % 2 === 0 ? 10 : 38;
      const nx = Math.min(480, x + (us / total) * 480);
      cmds.push(`L ${x.toFixed(1)} ${y}`, `L ${nx.toFixed(1)} ${y}`);
      x = nx;
    });
    cmds.push('L 480 38');
    return (
      <svg viewBox="0 0 480 48" preserveAspectRatio="none" className="w-full h-12">
        <path d={cmds.join(' ')} fill="none" stroke="#FF9F1C" strokeWidth="1.6" />
      </svg>
    );
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 pb-28 flex flex-col gap-6">
      {/* Header & Clean Sub-Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#E6E8EC] tracking-tight">Search</h1>
          <p className="text-xs text-[#8C92A0] mt-0.5">
            Direct IR address &amp; command sweeper, receiver scanner, and Pronto converter
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#121316] border border-[#2E323B] rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSubMode('search')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              subMode === 'search'
                ? 'bg-[#1E2025] text-[#FF9F1C]'
                : 'text-[#8C92A0] hover:text-[#E6E8EC]'
            }`}
          >
            Code Finder
          </button>
          <button
            type="button"
            onClick={() => setSubMode('scanner')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              subMode === 'scanner'
                ? 'bg-[#1E2025] text-[#FF9F1C]'
                : 'text-[#8C92A0] hover:text-[#E6E8EC]'
            }`}
          >
            IR Scanner
          </button>
          <button
            type="button"
            onClick={() => setSubMode('pronto')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              subMode === 'pronto'
                ? 'bg-[#1E2025] text-[#FF9F1C]'
                : 'text-[#8C92A0] hover:text-[#E6E8EC]'
            }`}
          >
            Hex / Pronto
          </button>
          <button
            type="button"
            onClick={() => setSubMode('flipper')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              subMode === 'flipper'
                ? 'bg-[#1E2025] text-[#FF9F1C]'
                : 'text-[#8C92A0] hover:text-[#E6E8EC]'
            }`}
          >
            Flipper .ir
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SUB-MODE 1: IR CODE FINDER (Screenshot 5 Ergonomics)              */}
      {/* ================================================================= */}
      {subMode === 'search' && (
        <div className="flex flex-col gap-6">
          {/* Top-Edge Emitter Flash */}
          <div className="w-full h-1 rounded-full bg-[#16181D] overflow-hidden">
            {pulseCount > 0 && (
              <div key={pulseCount} className="ir-pulse-wave h-full w-full bg-[#FF9F1C]" />
            )}
          </div>

          {/* Dual Large Readout Cards (Screenshot 5) */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#121316] border border-[#2E323B] rounded-2xl p-6 text-center">
              <div className="text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-[#E6E8EC]">
                {addressHex} <span className="text-lg text-[#8C92A0]">({addressByte})</span>
              </div>
              <div className="text-xs text-[#8C92A0] mt-2">device / address</div>
            </div>

            <div className="bg-[#121316] border border-[#2E323B] rounded-2xl p-6 text-center">
              <div className="text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-[#FF9F1C]">
                {commandHex} <span className="text-lg text-[#8C92A0]">({commandByte})</span>
              </div>
              <div className="text-xs text-[#8C92A0] mt-2">
                command {isExcluded ? '· excluded' : ''}
              </div>
            </div>
          </div>

          {/* Compact Live Waveform Strip */}
          <div className="recessed-well scope-grid rounded-xl px-4 py-2.5 flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#8C92A0]">
              <span>NEC 38.0 kHz · 0x{fullSearchHex}</span>
              <span>{searchSignal.totalDurationMs} ms</span>
            </div>
            {renderMiniWave(searchSignal.patternMicros)}
          </div>

          {/* < DEVICE / ADDRESS > Steppers (Screenshot 5) */}
          <div className="grid grid-cols-2 gap-4 pt-2">
            <button
              type="button"
              onClick={() => handleStepAddress(-1)}
              className="h-11 rounded-xl bg-[#121316] border border-[#2E323B] hover:border-[#FF9F1C] text-xs font-mono font-semibold text-[#A3A9B5] hover:text-[#FF9F1C] flex items-center justify-center gap-2 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>DEVICE / ADDRESS</span>
            </button>
            <button
              type="button"
              onClick={() => handleStepAddress(1)}
              className="h-11 rounded-xl bg-[#121316] border border-[#2E323B] hover:border-[#FF9F1C] text-xs font-mono font-semibold text-[#A3A9B5] hover:text-[#FF9F1C] flex items-center justify-center gap-2 transition-colors"
            >
              <span>DEVICE / ADDRESS</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Large Centered < [ TEST ] > Command Trigger */}
          <div className="flex items-center justify-center gap-8 sm:gap-12 py-3">
            <button
              type="button"
              onClick={() => handleStepCommand(-1)}
              aria-label="Previous command"
              className="w-14 h-14 rounded-2xl bg-[#16181D] border border-[#2E323B] hover:border-[#FF9F1C] flex items-center justify-center text-[#E6E8EC] transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={() => fireSearchCode(addressByte, commandByte)}
              className="elastomer-key elastomer-key-red w-32 h-32 rounded-3xl flex flex-col items-center justify-center gap-1 text-white"
            >
              <span className="text-base font-bold tracking-wider">TEST</span>
              <span className="text-[11px] font-mono opacity-85">0x{commandHex}</span>
            </button>

            <button
              type="button"
              onClick={() => handleStepCommand(1)}
              aria-label="Next command"
              className="w-14 h-14 rounded-2xl bg-[#16181D] border border-[#2E323B] hover:border-[#FF9F1C] flex items-center justify-center text-[#E6E8EC] transition-colors"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* 4 Spacious Action Buttons (Screenshot 5) */}
          <div className="grid grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={onOpenRcDatabase}
              className="h-12 rounded-2xl bg-[#1E2025] border border-[#2E323B] hover:border-[#577BFF] text-xs font-semibold tracking-wide text-[#E6E8EC] flex items-center justify-center gap-2 transition-colors"
            >
              <Database className="w-4 h-4 text-[#577BFF]" />
              <span>RC DATABASE</span>
            </button>

            <button
              type="button"
              onClick={toggleAutoTest}
              className={`h-12 rounded-2xl border text-xs font-semibold tracking-wide flex items-center justify-center gap-2 transition-colors ${
                autoRunning
                  ? 'bg-[#E63946] border-[#E63946] text-white'
                  : 'bg-[#1E2025] border-[#2E323B] hover:border-[#E63946] text-[#E6E8EC]'
              }`}
            >
              {autoRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 text-[#E63946]" />}
              <span>{autoRunning ? 'STOP AUTO TEST' : 'AUTO TEST'}</span>
            </button>

            <button
              type="button"
              onClick={handleExcludeCurrent}
              className="h-12 rounded-2xl bg-[#1E2025] border border-[#2E323B] hover:border-[#FF9F1C] text-xs font-semibold tracking-wide text-[#E6E8EC] flex items-center justify-center gap-2 transition-colors"
            >
              <Ban className="w-4 h-4 text-[#FF9F1C]" />
              <span>EXCLUDE</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (autoRunning) toggleAutoTest();
                setNewKeyLabel(`Key ${commandHex}`);
                setSaveDialogOpen(true);
              }}
              className="h-12 rounded-2xl bg-[#16A34A] hover:bg-[#19B854] text-xs font-semibold tracking-wide text-white flex items-center justify-center gap-2 transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>SAVE</span>
            </button>
          </div>

          {statusNotice && (
            <p className="text-xs text-center text-[#FF9F1C] font-medium">{statusNotice}</p>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-MODE 2: IR RECEIVER / LEARNING SCANNER                        */}
      {/* ================================================================= */}
      {subMode === 'scanner' && (
        <div className="bg-[#121316] border border-[#2E323B] rounded-2xl p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#E6E8EC]">IR Learning Receiver</h2>
              <p className="text-xs text-[#8C92A0] mt-0.5">
                Capture &amp; decode raw signals from USB-C, 3.5mm, or built-in IR sensors.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsListening((l) => !l)}
              className={`h-10 px-4 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 ${
                isListening
                  ? 'bg-[#E63946] text-white'
                  : 'bg-[#1E2025] border border-[#2E323B] hover:border-[#E63946] text-[#E6E8EC]'
              }`}
            >
              {isListening ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Circle className="w-3.5 h-3.5 text-[#E63946] fill-current" />
                  <span>Listen</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#0D0E11] border border-[#2E323B] rounded-xl">
            {(['USB-C Receiver', '3.5mm Audio IR', 'Built-in Sensor'] as const).map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setReceiverSource(src)}
                className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${
                  receiverSource === src
                    ? 'bg-[#1E2025] text-[#FF9F1C]'
                    : 'text-[#8C92A0] hover:text-[#E6E8EC]'
                }`}
              >
                {src}
              </button>
            ))}
          </div>

          <div className="recessed-well scope-grid rounded-xl p-4">
            <div className="flex justify-between text-[11px] font-mono mb-2">
              <span className={isListening ? 'text-[#E63946]' : 'text-[#8C92A0]'}>
                {isListening
                  ? `ARMED · ${receiverSource.toUpperCase()}`
                  : capturedSignal
                  ? `DECODED · ${capturedSignal.protocol} · ${formatFrequency(capturedSignal.carrierHz)}`
                  : 'READY · Tap a transmitter burst below'}
              </span>
              <span className="text-[#8C92A0]">
                {capturedSignal ? `${capturedSignal.totalDurationMs} ms` : '0.00 ms'}
              </span>
            </div>
            {capturedSignal ? (
              renderMiniWave(capturedSignal.patternMicros)
            ) : (
              <div className="h-12 flex items-center justify-center text-xs font-mono text-[#6E7482]">
                {isListening ? 'Waiting for incoming infrared carrier...' : 'No signal captured'}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {HARDWARE_BURSTS.map((b) => (
              <button
                key={b.label}
                type="button"
                onClick={() => {
                  const enc = hexToIrPattern(b.protocol, b.hex, b.carrierHz);
                  const dec = decodeIrPattern(enc.patternMicros, enc.carrierHz, receiverSource, b.label);
                  if (soundEnabled) playTactileClick('capture');
                  triggerHaptic(18);
                  setCapturedSignal(dec);
                  setIsListening(false);
                  setNewKeyLabel(b.label.split('(')[0].trim());
                }}
                className="elastomer-key h-9 px-3 rounded-lg text-xs font-medium text-[#E6E8EC] flex items-center gap-1.5"
              >
                <Radio className="w-3.5 h-3.5 text-[#FF9F1C]" />
                <span>{b.label}</span>
              </button>
            ))}
          </div>

          {capturedSignal && (
            <div className="bg-[#0D0E11] border border-[#FF9F1C]/40 rounded-xl p-4 flex flex-col gap-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
                <div>
                  <div className="text-[10px] font-sans text-[#8C92A0]">Protocol</div>
                  <div className="text-sm text-[#E6E8EC]">{capturedSignal.protocol}</div>
                </div>
                <div>
                  <div className="text-[10px] font-sans text-[#8C92A0]">Address</div>
                  <div className="text-sm text-[#E6E8EC]">{capturedSignal.addressHex}</div>
                </div>
                <div>
                  <div className="text-[10px] font-sans text-[#8C92A0]">Command</div>
                  <div className="text-sm text-[#E6E8EC]">{capturedSignal.commandHex}</div>
                </div>
                <div>
                  <div className="text-[10px] font-sans text-[#8C92A0]">Full Hex</div>
                  <div className="text-sm font-semibold text-[#FF9F1C]">{capturedSignal.fullHex}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSaveDialogOpen(true)}
                className="h-10 rounded-xl bg-[#FF9F1C] hover:bg-[#FFB144] text-[#121316] text-xs font-semibold"
              >
                Save Decoded Key to Remote
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-MODE 3: MANUAL HEX / PRONTO CONVERTER                         */}
      {/* ================================================================= */}
      {subMode === 'pronto' && (
        <div className="bg-[#121316] border border-[#2E323B] rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#E6E8EC]">Manual Hex &amp; Pronto Code</h2>
              <p className="text-xs text-[#8C92A0] mt-0.5">
                Enter raw Hex or Pronto strings to test and bind directly to any button.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setManualProto('PRONTO');
                setManualInput(SAMPLE_PRONTO_SAMSUNG_POWER);
              }}
              className="text-xs font-medium text-[#FF9F1C] hover:underline whitespace-nowrap shrink-0"
            >
              Load Sample Pronto
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-[#8C92A0]">Protocol</span>
              <select
                value={manualProto}
                onChange={(e) => {
                  const p = e.target.value as Exclude<IrProtocol, 'WIFI_CMD'>;
                  setManualProto(p);
                  if (p === 'SONY') {
                    setManualCarrierHz(40000);
                    if (manualInput.length > 5) setManualInput('A90');
                  } else if (p === 'RC5' || p === 'RC6') {
                    setManualCarrierHz(36000);
                    if (manualInput.length > 4) setManualInput('0C0C');
                  } else if (p === 'SAMSUNG32') {
                    setManualCarrierHz(37900);
                    if (manualInput.includes(' ')) setManualInput('E0E040BF');
                  } else if (p === 'NEC') {
                    setManualCarrierHz(38000);
                    if (manualInput.includes(' ')) setManualInput('00FF807F');
                  } else if (p === 'RAW') {
                    setManualCarrierHz(38000);
                    if (!manualInput.includes(' ')) setManualInput('9000 4500 562 562 562 1687 562 562');
                  }
                }}
                className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] text-xs font-mono text-[#E6E8EC] outline-none"
              >
                <option value="NEC">NEC (38 kHz)</option>
                <option value="SAMSUNG32">Samsung32 (37.9 kHz)</option>
                <option value="SONY">Sony SIRC (40 kHz)</option>
                <option value="RC5">RC5 (36 kHz)</option>
                <option value="RC6">RC6 (36 kHz)</option>
                <option value="PRONTO">Pronto Raw Hex</option>
                <option value="RAW">Raw Microseconds</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-[#8C92A0]">Carrier Hz</span>
              <input
                type="number"
                disabled={manualProto === 'PRONTO'}
                value={manualProto === 'PRONTO' ? manualSignal.carrierHz : manualCarrierHz}
                onChange={(e) => setManualCarrierHz(Number(e.target.value) || 38000)}
                className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] text-xs font-mono tabular-nums text-[#E6E8EC] disabled:opacity-50 outline-none"
              />
            </label>
          </div>

          <textarea
            rows={manualProto === 'PRONTO' ? 4 : 2}
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            className="p-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-xs font-mono text-[#FF9F1C] outline-none resize-none"
          />

          {manualSignal.error ? (
            <p className="text-xs text-[#E63946]">{manualSignal.error}</p>
          ) : (
            <div className="recessed-well scope-grid rounded-xl p-3">
              <div className="flex justify-between text-[11px] font-mono text-[#8C92A0] mb-1">
                <span>
                  {formatFrequency(manualSignal.carrierHz)} · {manualSignal.patternMicros.length} pulses
                </span>
                <span>{manualSignal.totalDurationMs} ms</span>
              </div>
              {renderMiniWave(manualSignal.patternMicros)}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={Boolean(manualSignal.error)}
              onClick={() => {
                if (soundEnabled) playTactileClick('standard');
                triggerHaptic(12);
                onEmitSignal({
                  id: `pronto-${Date.now()}`,
                  timestamp: Date.now(),
                  remoteName: 'Hex / Pronto Lab',
                  buttonLabel: manualProto,
                  transport: 'IR',
                  protocol: manualProto,
                  carrierHz: manualSignal.carrierHz,
                  hexCode: manualSignal.hexCode,
                  patternMicros: manualSignal.patternMicros,
                  totalDurationMs: manualSignal.totalDurationMs,
                });
              }}
              className="h-11 rounded-xl bg-[#1E2025] border border-[#2E323B] hover:border-[#FF9F1C] text-xs font-semibold text-[#E6E8EC] disabled:opacity-40"
            >
              Test Fire Signal
            </button>
            <button
              type="button"
              disabled={Boolean(manualSignal.error)}
              onClick={() => {
                setNewKeyLabel(`${manualProto} Key`);
                setSaveDialogOpen(true);
              }}
              className="h-11 rounded-xl bg-[#FF9F1C] hover:bg-[#FFB144] text-xs font-semibold text-[#121316] disabled:opacity-40"
            >
              Save to Remote
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-MODE 4: FLIPPER-IRDB (.ir) FILE IMPORTER                      */}
      {/* ================================================================= */}
      {subMode === 'flipper' && (
        <div className="bg-[#121316] border border-[#2E323B] rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#E6E8EC]">Flipper-IRDB (.ir) Importer</h2>
              <p className="text-xs text-[#8C92A0] mt-0.5">
                Import real Flipper Zero .ir remote files (parsed NEC, Samsung32, SIRC, RC5/RC6, or raw pulse arrays).
              </p>
            </div>
            <button
              type="button"
              onClick={() => flipperFileRef.current?.click()}
              className="h-9 px-3 rounded-xl bg-[#1E2025] border border-[#2E323B] hover:border-[#FF9F1C] text-xs font-semibold text-[#FF9F1C] whitespace-nowrap shrink-0"
            >
              Load .ir File
            </button>
            <input
              ref={flipperFileRef}
              type="file"
              accept=".ir,.txt,text/plain"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  setFlipperText(String(reader.result || ''));
                  setFlipperName(file.name.replace(/\.ir$/i, '').replace(/[_-]+/g, ' '));
                };
                reader.readAsText(file);
                e.target.value = '';
              }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-[#8C92A0]">Remote Name</span>
              <input
                type="text"
                value={flipperName}
                onChange={(e) => setFlipperName(e.target.value)}
                className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-sm text-[#E6E8EC] outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-[#8C92A0]">Room</span>
              <input
                type="text"
                value={flipperRoom}
                onChange={(e) => setFlipperRoom(e.target.value)}
                className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-sm text-[#E6E8EC] outline-none"
              />
            </label>
          </div>

          <textarea
            rows={9}
            value={flipperText}
            onChange={(e) => setFlipperText(e.target.value)}
            placeholder="Paste Flipper-IRDB .ir contents here..."
            className="p-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-xs font-mono text-[#DCE0E8] outline-none resize-y"
          />

          {flipperPreview.error ? (
            <p className="text-xs text-[#E63946]">{flipperPreview.error}</p>
          ) : (
            <div className="bg-[#0D0E11] border border-[#2E323B] rounded-xl p-3.5 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[#FF9F1C]">
                  Parsed {flipperPreview.entries.length} real IR buttons
                </span>
                <span className="text-[#8C92A0]">
                  {flipperPreview.entries[0]?.protocol} ·{' '}
                  {formatFrequency(flipperPreview.entries[0]?.carrierHz || 38000)}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {flipperPreview.entries.map((entry, idx) => (
                  <span
                    key={`${entry.name}-${idx}`}
                    className="px-2 py-0.5 rounded bg-[#1E2025] border border-[#2E323B] text-[11px] font-mono text-[#E6E8EC]"
                  >
                    {entry.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={flipperPreview.entries.length === 0}
            onClick={() =>
              onImportFlipperText(
                flipperText,
                flipperName.trim() || 'Flipper Imported Remote',
                flipperRoom.trim() || 'Living Room'
              )
            }
            className="h-11 rounded-xl bg-[#FF9F1C] hover:bg-[#FFB144] text-xs font-semibold text-[#121316] disabled:opacity-40"
          >
            Create Working Remote ({flipperPreview.entries.length} Buttons)
          </button>
        </div>
      )}

      {/* Save Working Code to Any Remote Modal */}
      {saveDialogOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#121316] border border-[#2E323B] rounded-2xl p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#E6E8EC]">Save Code to Remote</h2>
              <button
                type="button"
                onClick={() => setSaveDialogOpen(false)}
                className="w-8 h-8 rounded-full bg-[#1E2025] flex items-center justify-center text-[#8C92A0]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[#8C92A0]">Target Remote</span>
              <select
                value={selectedRemote?.id ?? ''}
                onChange={(e) => {
                  setTargetRemoteId(e.target.value);
                  setTargetButtonId('NEW');
                }}
                className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] text-sm text-[#E6E8EC] outline-none"
              >
                {remotes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.room})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[#8C92A0]">Button Slot</span>
              <select
                value={targetButtonId}
                onChange={(e) => setTargetButtonId(e.target.value)}
                className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] text-sm text-[#E6E8EC] outline-none"
              >
                <option value="NEW">+ Append as New Custom Key</option>
                {selectedRemote?.buttons.map((b) => (
                  <option key={b.id} value={b.id}>
                    Overwrite "{b.label}"
                  </option>
                ))}
              </select>
            </label>

            {targetButtonId === 'NEW' && (
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-[#8C92A0]">Key Label</span>
                  <input
                    type="text"
                    value={newKeyLabel}
                    onChange={(e) => setNewKeyLabel(e.target.value)}
                    className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] text-sm text-[#E6E8EC] outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-[#8C92A0]">Finish</span>
                  <select
                    value={newKeyFinish}
                    onChange={(e) => setNewKeyFinish(e.target.value as KeycapFinish)}
                    className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] text-sm text-[#E6E8EC] outline-none"
                  >
                    <option value="amber">Amber</option>
                    <option value="charcoal">Charcoal</option>
                    <option value="red">Signal Red</option>
                    <option value="emerald">Emerald</option>
                    <option value="slate">Slate</option>
                  </select>
                </label>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                if (subMode === 'scanner' && capturedSignal) {
                  handleConfirmBind(
                    capturedSignal.protocol,
                    capturedSignal.carrierHz,
                    capturedSignal.fullHex
                  );
                } else if (subMode === 'pronto') {
                  handleConfirmBind(manualProto, manualSignal.carrierHz, manualInput.trim());
                } else {
                  handleConfirmBind('NEC', 38000, fullSearchHex);
                }
              }}
              className="h-11 rounded-xl bg-[#FF9F1C] hover:bg-[#FFB144] text-sm font-semibold text-[#121316]"
            >
              Confirm &amp; Save
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
