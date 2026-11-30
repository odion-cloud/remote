import { useRef } from 'react';
import { Download, Upload, Trash2, Code2, ChevronRight } from 'lucide-react';
import { AppSettings, ExcludedIrCode } from '../types/remote';

interface SettingsViewProps {
  settings: AppSettings;
  remoteCount: number;
  excludedCodes: ExcludedIrCode[];
  onUpdateSettings: (next: AppSettings) => void;
  onRemoveExcludedCode: (id: string) => void;
  onClearExcludedCodes: () => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onImportBackup: (file: File) => void;
  onImportFlipperFile: (file: File) => void;
  onOpenBlueprint: () => void;
}

export function SettingsView({
  settings,
  remoteCount,
  excludedCodes,
  onUpdateSettings,
  onRemoveExcludedCode,
  onClearExcludedCodes,
  onExportJson,
  onExportCsv,
  onImportBackup,
  onImportFlipperFile,
  onOpenBlueprint,
}: SettingsViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const irFileRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 pb-28 flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#E6E8EC] tracking-tight">Settings</h1>
        <p className="text-xs text-[#8C92A0] mt-1">
          Configure ConsumerIrManager transmitter timings, haptics, backups, and excluded codes
        </p>
      </div>

      {/* General Group (Screenshot 8) */}
      <section className="bg-[#121316] border border-[#2E323B] rounded-2xl overflow-hidden">
        <div className="px-5 pt-4 pb-2 text-xs font-semibold text-[#FF9F1C]">General</div>
        <div className="divide-y divide-[#2E323B]/70">
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[#E6E8EC]">Screen orientation</div>
              <div className="text-xs text-[#8C92A0]">Lock remote canvas orientation</div>
            </div>
            <select
              value={settings.screenOrientation}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  screenOrientation: e.target.value as AppSettings['screenOrientation'],
                })
              }
              className="h-9 px-3 rounded-lg bg-[#0D0E11] border border-[#2E323B] text-xs text-[#E6E8EC] outline-none"
            >
              <option value="Auto">Auto</option>
              <option value="Portrait">Portrait</option>
              <option value="Landscape">Landscape</option>
            </select>
          </div>

          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[#E6E8EC]">Tactile click audio</div>
              <div className="text-xs text-[#8C92A0]">Subtle mechanical elastomer press tone</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.clickSoundEnabled}
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  clickSoundEnabled: !settings.clickSoundEnabled,
                })
              }
              className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                settings.clickSoundEnabled ? 'bg-[#FF9F1C]' : 'bg-[#2E323B]'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-[#121316] transition-transform ${
                  settings.clickSoundEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* IR Transmitter Group (Screenshots 8 & 9) */}
      <section className="bg-[#121316] border border-[#2E323B] rounded-2xl overflow-hidden">
        <div className="px-5 pt-4 pb-2 text-xs font-semibold text-[#FF9F1C]">IR transmitter</div>
        <div className="divide-y divide-[#2E323B]/70">
          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium text-[#E6E8EC]">IR transmitter type</div>
              <div className="text-xs text-[#8C92A0]">Hardware driver routed by IrSignalEngine</div>
            </div>
            <select
              value={settings.transmitterType}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  transmitterType: e.target.value as AppSettings['transmitterType'],
                })
              }
              className="h-9 px-3 rounded-lg bg-[#0D0E11] border border-[#2E323B] text-xs text-[#E6E8EC] outline-none"
            >
              <option value="Internal ConsumerIrManager">Internal ConsumerIrManager</option>
              <option value="USB-C IR Blaster">USB-C IR Blaster</option>
              <option value="3.5mm Audio IR">3.5mm Audio IR</option>
            </select>
          </div>

          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[#E6E8EC]">Hardware repeat mode</div>
              <div className="text-xs text-[#8C92A0]">Working only with internal IR</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.hardwareRepeatMode}
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  hardwareRepeatMode: !settings.hardwareRepeatMode,
                })
              }
              className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                settings.hardwareRepeatMode ? 'bg-[#FF9F1C]' : 'bg-[#2E323B]'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-[#121316] transition-transform ${
                  settings.hardwareRepeatMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[#E6E8EC]">Disable hold support</div>
              <div className="text-xs text-[#8C92A0]">Send single discrete burst on long press</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.disableHoldSupport}
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  disableHoldSupport: !settings.disableHoldSupport,
                })
              }
              className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                settings.disableHoldSupport ? 'bg-[#FF9F1C]' : 'bg-[#2E323B]'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-[#121316] transition-transform ${
                  settings.disableHoldSupport ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[#E6E8EC]">Software repeat delay (ms)</div>
              <div className="text-xs text-[#8C92A0]">Interval between repeated frames</div>
            </div>
            <input
              type="number"
              min={40}
              max={1000}
              step={10}
              value={settings.softwareRepeatDelayMs}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  softwareRepeatDelayMs: Number(e.target.value) || 120,
                })
              }
              className="w-24 h-9 px-3 rounded-lg bg-[#0D0E11] border border-[#2E323B] text-xs font-mono tabular-nums text-[#FF9F1C] text-right outline-none"
            />
          </div>

          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[#E6E8EC]">Vibration feedback time (ms)</div>
              <div className="text-xs text-[#8C92A0]">Haptic pulse duration per key tap</div>
            </div>
            <input
              type="number"
              min={0}
              max={100}
              step={2}
              value={settings.vibrationFeedbackMs}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  vibrationFeedbackMs: Number(e.target.value) || 0,
                })
              }
              className="w-24 h-9 px-3 rounded-lg bg-[#0D0E11] border border-[#2E323B] text-xs font-mono tabular-nums text-[#FF9F1C] text-right outline-none"
            />
          </div>

          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[#E6E8EC]">Silence duration (ms)</div>
              <div className="text-xs text-[#8C92A0]">Only for 3.5mm audio IR</div>
            </div>
            <input
              type="number"
              min={0}
              max={500}
              step={10}
              value={settings.audioIrSilenceMs}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  audioIrSilenceMs: Number(e.target.value) || 0,
                })
              }
              className="w-24 h-9 px-3 rounded-lg bg-[#0D0E11] border border-[#2E323B] text-xs font-mono tabular-nums text-[#FF9F1C] text-right outline-none"
            />
          </div>
        </div>
      </section>

      {/* Remotes Backup Group (Screenshot 9) */}
      <section className="bg-[#121316] border border-[#2E323B] rounded-2xl overflow-hidden">
        <div className="px-5 pt-4 pb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-[#FF9F1C]">Remotes Backup</span>
          <span className="text-xs font-mono text-[#8C92A0]">{remoteCount} saved</span>
        </div>
        <div className="divide-y divide-[#2E323B]/70">
          <button
            type="button"
            onClick={onExportJson}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-[#17191F] text-left transition-colors"
          >
            <div>
              <div className="text-sm font-medium text-[#E6E8EC]">Save to JSON</div>
              <div className="text-xs text-[#8C92A0]">Full backup of all remotes, rooms &amp; custom layouts</div>
            </div>
            <Download className="w-4 h-4 text-[#FF9F1C]" />
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-[#17191F] text-left transition-colors"
          >
            <div>
              <div className="text-sm font-medium text-[#E6E8EC]">Save to CSV</div>
              <div className="text-xs text-[#8C92A0]">Spreadsheet-ready table of all button hex codes</div>
            </div>
            <Download className="w-4 h-4 text-[#8C92A0]" />
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-[#17191F] text-left transition-colors"
          >
            <div>
              <div className="text-sm font-medium text-[#E6E8EC]">Restore from JSON</div>
              <div className="text-xs text-[#8C92A0]">Import remotes from a previously saved backup</div>
            </div>
            <Upload className="w-4 h-4 text-[#8C92A0]" />
          </button>

          <button
            type="button"
            onClick={() => irFileRef.current?.click()}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-[#17191F] text-left transition-colors"
          >
            <div>
              <div className="text-sm font-medium text-[#E6E8EC]">Import Flipper-IRDB (.ir)</div>
              <div className="text-xs text-[#8C92A0]">
                Create a complete working remote from any Flipper Zero .ir file
              </div>
            </div>
            <Upload className="w-4 h-4 text-[#FF9F1C]" />
          </button>

          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportBackup(file);
                e.target.value = '';
              }
            }}
          />
          <input
            ref={irFileRef}
            type="file"
            accept=".ir,.txt,text/plain"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportFlipperFile(file);
                e.target.value = '';
              }
            }}
          />
        </div>
      </section>

      {/* Excluded IR Codes List */}
      {excludedCodes.length > 0 && (
        <section className="bg-[#121316] border border-[#2E323B] rounded-2xl overflow-hidden">
          <div className="px-5 pt-4 pb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#FF9F1C]">
              Excluded IR Codes ({excludedCodes.length})
            </span>
            <button
              type="button"
              onClick={onClearExcludedCodes}
              className="text-xs text-[#E63946] hover:underline"
            >
              Clear All
            </button>
          </div>
          <div className="divide-y divide-[#2E323B]/70">
            {excludedCodes.map((code) => (
              <div key={code.id} className="px-5 py-3 flex items-center justify-between">
                <div className="font-mono text-xs text-[#E6E8EC]">
                  {code.protocol} · 0x{code.fullHex}
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveExcludedCode(code.id)}
                  aria-label={`Remove excluded code ${code.fullHex}`}
                  className="text-[#8C92A0] hover:text-[#E63946]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Android Kotlin Codebase Shortcut */}
      <button
        type="button"
        onClick={onOpenBlueprint}
        className="w-full p-5 rounded-2xl bg-[#121316] border border-[#2E323B] hover:border-[#FF9F1C] flex items-center justify-between text-left transition-colors group"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#1E2025] border border-[#2E323B] flex items-center justify-center text-[#FF9F1C]">
            <Code2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-[#E6E8EC] group-hover:text-[#FF9F1C] transition-colors">
              Android Kotlin &amp; Jetpack Compose Blueprint
            </div>
            <div className="text-xs text-[#8C92A0]">
              View Room SQLite entities, IrSignalEngine.kt, NsdManager &amp; Compose UI
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#8C92A0]" />
      </button>
    </div>
  );
}
