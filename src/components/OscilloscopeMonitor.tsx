import { useMemo } from 'react';
import { Volume2, VolumeX, Copy, Check } from 'lucide-react';
import { TransmissionEvent } from '../types/remote';
import { formatFrequency } from '../engine/irEngine';
import { useState } from 'react';

interface OscilloscopeMonitorProps {
  lastTx: TransmissionEvent | null;
  history: TransmissionEvent[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelectHistoryEvent?: (ev: TransmissionEvent) => void;
}

export function OscilloscopeMonitor({
  lastTx,
  history,
  soundEnabled,
  onToggleSound,
  onSelectHistoryEvent,
}: OscilloscopeMonitorProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const waveformPath = useMemo(() => {
    if (!lastTx || lastTx.patternMicros.length === 0) return '';
    const pattern = lastTx.patternMicros;
    const totalUs = pattern.reduce((a, b) => a + b, 0);
    if (totalUs <= 0) return '';

    const width = 560;
    const highY = 22;
    const lowY = 82;
    let x = 0;
    const cmds: string[] = [`M 0 ${lowY}`];

    pattern.forEach((durationUs, idx) => {
      const isMark = idx % 2 === 0;
      const y = isMark ? highY : lowY;
      const nextX = Math.min(width, x + (durationUs / totalUs) * width);
      cmds.push(`L ${x.toFixed(1)} ${y}`);
      cmds.push(`L ${nextX.toFixed(1)} ${y}`);
      x = nextX;
    });
    cmds.push(`L ${width} ${lowY}`);
    return cmds.join(' ');
  }, [lastTx]);

  const handleCopyPattern = () => {
    if (!lastTx) return;
    const text =
      lastTx.transport === 'WIFI'
        ? lastTx.wifiPayload ?? lastTx.hexCode
        : `carrierHz=${lastTx.carrierHz}\nhex=${lastTx.hexCode}\npattern=[${lastTx.patternMicros.join(', ')}]`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(lastTx.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <section className="bg-[#121316] border border-[#2E323B] rounded-xl p-5 flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-[#E6E8EC]">Hardware Signal Monitor</h2>
          <p className="text-xs text-[#8C92A0] mt-0.5">
            Live ConsumerIrManager pulse train &amp; LAN packet inspector
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Mute tactile switch sound' : 'Enable tactile switch sound'}
          className="h-9 px-3 rounded-lg border border-[#2E323B] bg-[#1E2025] hover:border-[#454B59] text-xs font-medium text-[#E6E8EC] flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#FF9F1C]" /> : <VolumeX className="w-3.5 h-3.5 text-[#8C92A0]" />}
          <span>{soundEnabled ? 'Click Audio On' : 'Click Audio Off'}</span>
        </button>
      </div>

      {/* Calibrated Oscilloscope Screen */}
      <div className="recessed-well scope-grid rounded-lg p-3 relative overflow-hidden">
        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#8C92A0] mb-2">
          <span>
            {lastTx
              ? `${lastTx.protocol} · ${formatFrequency(lastTx.carrierHz)}`
              : 'Idle · Press any remote key'}
          </span>
          <span>
            {lastTx ? `${lastTx.totalDurationMs.toFixed(2)} ms` : '0.00 ms'}
          </span>
        </div>

        <div className="h-[104px] w-full flex items-center justify-center">
          {lastTx && lastTx.transport === 'IR' && waveformPath ? (
            <svg
              viewBox="0 0 560 104"
              preserveAspectRatio="none"
              className="w-full h-full"
              role="img"
              aria-label={`Infrared pulse train for ${lastTx.buttonLabel}`}
            >
              <line x1="0" y1="82" x2="560" y2="82" stroke="#2E323B" strokeWidth="1" strokeDasharray="3 3" />
              <line x1="0" y1="22" x2="560" y2="22" stroke="#2E323B" strokeWidth="1" strokeDasharray="3 3" />
              <path
                d={waveformPath}
                fill="none"
                stroke="#FF9F1C"
                strokeWidth="1.75"
                strokeLinejoin="miter"
              />
            </svg>
          ) : lastTx && lastTx.transport === 'WIFI' ? (
            <div className="w-full font-mono text-xs text-[#FF9F1C] bg-[#121316]/90 border border-[#2E323B] rounded p-3 overflow-x-auto">
              <div className="text-[#8C92A0] mb-1">HTTP / LAN Packet Dispatched</div>
              <div className="whitespace-nowrap">{lastTx.wifiPayload ?? lastTx.hexCode}</div>
            </div>
          ) : (
            <div className="w-full flex flex-col items-center justify-center gap-1 text-xs font-mono text-[#6E7482]">
              <svg viewBox="0 0 560 40" className="w-full h-10 opacity-40" aria-hidden="true">
                <line x1="0" y1="20" x2="560" y2="20" stroke="#454B59" strokeWidth="1" />
              </svg>
              <span>Awaiting key trigger</span>
            </div>
          )}
        </div>
      </div>

      {/* Precision Telemetry Readout Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 border-t border-[#2E323B]/70">
        <div>
          <div className="text-[11px] text-[#8C92A0]">Key Triggered</div>
          <div className="text-sm font-semibold text-[#E6E8EC] truncate mt-0.5">
            {lastTx ? lastTx.buttonLabel : '—'}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[#8C92A0]">Carrier / Target</div>
          <div className="text-sm font-mono tabular-nums text-[#FF9F1C] truncate mt-0.5">
            {lastTx
              ? lastTx.transport === 'WIFI'
                ? lastTx.ipAddress ?? 'LAN'
                : formatFrequency(lastTx.carrierHz)
              : '38.0 kHz'}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[#8C92A0]">Payload / Hex</div>
          <div className="text-sm font-mono tabular-nums text-[#E6E8EC] truncate mt-0.5">
            {lastTx ? lastTx.hexCode : '—'}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[#8C92A0]">Pulses</div>
          <div className="text-sm font-mono tabular-nums text-[#E6E8EC] mt-0.5">
            {lastTx ? (lastTx.transport === 'WIFI' ? 'TCP/HTTP' : `${lastTx.patternMicros.length} int`) : '0 int'}
          </div>
        </div>
      </div>

      {/* Microsecond Pattern Array Preview */}
      {lastTx && lastTx.patternMicros.length > 0 && (
        <div className="bg-[#0D0E11] border border-[#2E323B] rounded-lg p-3">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-medium text-[#8C92A0]">
              ConsumerIrManager.transmit() microsecond array (µs)
            </span>
            <button
              type="button"
              onClick={handleCopyPattern}
              className="text-[11px] font-medium text-[#FF9F1C] hover:text-[#FFB957] flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              {copiedId === lastTx.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedId === lastTx.id ? 'Copied' : 'Copy Frame'}</span>
            </button>
          </div>
          <p className="font-mono text-[11px] leading-relaxed text-[#A3A9B5] break-all max-h-16 overflow-y-auto tabular-nums">
            [{lastTx.patternMicros.slice(0, 36).join(', ')}
            {lastTx.patternMicros.length > 36 ? `, … (+${lastTx.patternMicros.length - 36} values)` : ''}]
          </p>
        </div>
      )}

      {/* Recent Transmission Log */}
      {history.length > 0 && (
        <div className="border-t border-[#2E323B]/70 pt-3">
          <div className="text-xs font-medium text-[#8C92A0] mb-2">Recent Signals</div>
          <div className="divide-y divide-[#2E323B]/50 max-h-40 overflow-y-auto">
            {history.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectHistoryEvent?.(item)}
                className="w-full py-2 flex items-center justify-between gap-3 text-left hover:bg-[#1E2025]/60 px-2 rounded transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#E6E8EC] truncate">
                    {item.remoteName} · {item.buttonLabel}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-[#8C92A0] truncate">
                    {item.protocol} · {item.hexCode}
                  </div>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[#8C92A0] shrink-0">
                  {new Date(item.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
