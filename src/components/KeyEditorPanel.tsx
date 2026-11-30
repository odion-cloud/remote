import { Trash2, Play, Plus } from 'lucide-react';
import { IrProtocol, KeycapFinish, RemoteButton } from '../types/remote';
import { hexToIrPattern } from '../engine/irEngine';

interface KeyEditorPanelProps {
  button: RemoteButton | null;
  isWifiRemote: boolean;
  onUpdateButton: (updated: RemoteButton) => void;
  onDeleteButton: (buttonId: string) => void;
  onTestButton: (button: RemoteButton) => void;
  onAddNewButton: () => void;
}

const FINISH_OPTIONS: { id: KeycapFinish; label: string; swatch: string }[] = [
  { id: 'charcoal', label: 'Charcoal', swatch: '#1E2025' },
  { id: 'slate', label: 'Slate', swatch: '#323742' },
  { id: 'amber', label: 'Amber', swatch: '#FF9F1C' },
  { id: 'red', label: 'Signal Red', swatch: '#E63946' },
  { id: 'emerald', label: 'Emerald', swatch: '#16A34A' },
  { id: 'cobalt', label: 'Cobalt', swatch: '#2D5BFF' },
  { id: 'teal', label: 'Teal', swatch: '#2A9D8F' },
];

const QUICK_ICONS: { key: string; label: string }[] = [
  { key: '', label: 'None' },
  { key: 'power', label: 'Power' },
  { key: 'volume-x', label: 'Mute' },
  { key: 'home', label: 'Home' },
  { key: 'menu', label: 'Menu' },
  { key: 'play', label: 'Play' },
  { key: 'tv', label: 'HDMI' },
  { key: 'zap', label: 'Macro' },
  { key: 'moon', label: 'Sleep' },
  { key: '🎬', label: '🎬' },
  { key: '🎮', label: '🎮' },
  { key: '🔊', label: '🔊' },
  { key: '💡', label: '💡' },
];

export function KeyEditorPanel({
  button,
  isWifiRemote,
  onUpdateButton,
  onDeleteButton,
  onTestButton,
  onAddNewButton,
}: KeyEditorPanelProps) {
  if (!button) {
    return (
      <section className="bg-[#121316] border border-[#2E323B] rounded-xl p-5 flex flex-col gap-4">
        <div>
          <h2 className="text-sm font-semibold text-[#E6E8EC]">Key Inspector</h2>
          <p className="text-xs text-[#8C92A0] mt-1">
            Select any key on the remote to edit its label, icon, keycap finish, or bound signal. Drag keys directly on the remote to reorder them.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddNewButton}
          className="h-10 px-4 rounded-lg bg-[#1E2025] hover:bg-[#272A32] border border-[#FF9F1C]/60 text-xs font-semibold text-[#FF9F1C] flex items-center justify-center gap-2 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Custom Key</span>
        </button>
      </section>
    );
  }

  const previewSignal = hexToIrPattern(button.protocol, button.hexCode, button.carrierHz);

  return (
    <section className="bg-[#121316] border border-[#FF9F1C]/60 rounded-xl p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#2E323B]">
        <div>
          <h2 className="text-sm font-semibold text-[#E6E8EC]">Editing Key: {button.label}</h2>
          <p className="text-xs text-[#8C92A0] font-mono mt-0.5">
            Section: {button.section} · {button.protocol}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onTestButton(button)}
            className="h-8 px-3 rounded-lg bg-[#1E2025] border border-[#2E323B] hover:border-[#FF9F1C] text-xs font-medium text-[#FF9F1C] flex items-center gap-1.5 transition-colors"
          >
            <Play className="w-3 h-3" />
            <span>Test</span>
          </button>
          <button
            type="button"
            onClick={() => onDeleteButton(button.id)}
            aria-label="Delete key"
            className="h-8 w-8 rounded-lg bg-[#1E2025] border border-[#2E323B] hover:border-[#E63946] text-[#E63946] flex items-center justify-center transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Label & Width Span */}
      <div className="grid grid-cols-3 gap-3">
        <label className="col-span-2 flex flex-col gap-1">
          <span className="text-xs text-[#8C92A0]">Button Label</span>
          <input
            type="text"
            value={button.label}
            onChange={(e) => onUpdateButton({ ...button, label: e.target.value })}
            className="h-9 px-3 rounded-lg bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-sm text-[#E6E8EC] outline-none"
          />
        </label>
        <div className="flex flex-col gap-1">
          <span className="text-xs text-[#8C92A0]">Key Width</span>
          <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#0D0E11] border border-[#2E323B] rounded-lg h-9">
            <button
              type="button"
              onClick={() => onUpdateButton({ ...button, colSpan: 1 })}
              className={`rounded text-xs font-mono ${
                (button.colSpan ?? 1) === 1
                  ? 'bg-[#1E2025] text-[#FF9F1C]'
                  : 'text-[#8C92A0] hover:text-[#E6E8EC]'
              }`}
            >
              1×
            </button>
            <button
              type="button"
              onClick={() => onUpdateButton({ ...button, colSpan: 2 })}
              className={`rounded text-xs font-mono ${
                button.colSpan === 2
                  ? 'bg-[#1E2025] text-[#FF9F1C]'
                  : 'text-[#8C92A0] hover:text-[#E6E8EC]'
              }`}
            >
              2×
            </button>
          </div>
        </div>
      </div>

      {/* Keycap Finish / Color */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-[#8C92A0]">Elastomer Keycap Finish</span>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {FINISH_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onUpdateButton({ ...button, finish: opt.id })}
              className={`h-9 px-2 rounded-lg border flex items-center justify-center gap-1.5 text-[11px] transition-colors ${
                button.finish === opt.id
                  ? 'border-[#FF9F1C] bg-[#1E2025] text-[#E6E8EC]'
                  : 'border-[#2E323B] bg-[#0D0E11] text-[#8C92A0] hover:text-[#E6E8EC]'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/20"
                style={{ backgroundColor: opt.swatch }}
              />
              <span className="truncate">{opt.label.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Icon or Emoji Picker */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs text-[#8C92A0]">Icon or Custom Emoji</span>
          <input
            type="text"
            value={button.icon ?? ''}
            onChange={(e) => onUpdateButton({ ...button, icon: e.target.value })}
            placeholder="icon key or emoji"
            className="w-28 h-7 px-2 rounded bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-xs font-mono text-[#E6E8EC] outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_ICONS.map((ic) => (
            <button
              key={ic.key || 'none'}
              type="button"
              onClick={() => onUpdateButton({ ...button, icon: ic.key || undefined })}
              className={`px-2 py-1 rounded border text-[11px] transition-colors ${
                (button.icon ?? '') === ic.key
                  ? 'border-[#FF9F1C] bg-[#1E2025] text-[#FF9F1C]'
                  : 'border-[#2E323B] bg-[#0D0E11] text-[#8C92A0] hover:text-[#E6E8EC]'
              }`}
            >
              {ic.label}
            </button>
          ))}
        </div>
      </div>

      {/* Signal Binding (Protocol, Carrier Frequency, Hex/Pronto or Wi-Fi Payload) */}
      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#2E323B]/70">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-[#8C92A0]">Protocol</span>
          <select
            value={button.protocol}
            onChange={(e) => {
              const p = e.target.value as IrProtocol;
              const defaultHz =
                p === 'SONY'
                  ? 40000
                  : p === 'SAMSUNG32'
                  ? 37900
                  : p === 'RC5' || p === 'RC6'
                  ? 36000
                  : p === 'WIFI_CMD'
                  ? 0
                  : 38000;
              onUpdateButton({ ...button, protocol: p, carrierHz: defaultHz });
            }}
            className="h-9 px-2.5 rounded-lg bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-xs font-mono text-[#E6E8EC] outline-none"
          >
            <option value="NEC">NEC (38 kHz)</option>
            <option value="SAMSUNG32">Samsung32 (37.9 kHz)</option>
            <option value="SONY">Sony SIRC (40 kHz)</option>
            <option value="RC5">RC5 (36 kHz)</option>
            <option value="RC6">RC6 (36 kHz)</option>
            <option value="PRONTO">Pronto Raw Hex</option>
            <option value="RAW">Raw Microseconds</option>
            <option value="WIFI_CMD">Wi-Fi / LAN Command</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs text-[#8C92A0]">Carrier Hz</span>
          <input
            type="number"
            disabled={button.protocol === 'WIFI_CMD'}
            value={button.carrierHz}
            onChange={(e) =>
              onUpdateButton({ ...button, carrierHz: Number(e.target.value) || 38000 })
            }
            className="h-9 px-2.5 rounded-lg bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-xs font-mono tabular-nums text-[#E6E8EC] disabled:opacity-40 outline-none"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-xs text-[#8C92A0]">
          {isWifiRemote || button.protocol === 'WIFI_CMD'
            ? 'Wi-Fi / HTTP Command Payload'
            : 'Hex Code or Pronto String'}
        </span>
        <input
          type="text"
          value={button.hexCode}
          onChange={(e) => onUpdateButton({ ...button, hexCode: e.target.value })}
          placeholder={button.protocol === 'WIFI_CMD' ? 'POST /keypress/Home' : '00FF807F'}
          className="h-9 px-3 rounded-lg bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-xs font-mono text-[#FF9F1C] outline-none"
        />
        {previewSignal.error ? (
          <span className="text-[11px] text-[#E63946] mt-0.5">{previewSignal.error}</span>
        ) : (
          <span className="text-[11px] font-mono text-[#8C92A0] mt-0.5">
            {button.protocol === 'WIFI_CMD'
              ? 'Valid LAN endpoint command'
              : `Validated · ${previewSignal.patternMicros.length} pulses · ${previewSignal.totalDurationMs} ms`}
          </span>
        )}
      </label>
    </section>
  );
}
