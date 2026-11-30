import { useState } from 'react';
import {
  Copy,
  Check,
  Download,
  FileCode2,
  Database,
  Cpu,
  Layers,
  Terminal,
} from 'lucide-react';
import { BlueprintFile, KOTLIN_BLUEPRINT_FILES } from '../data/kotlinBlueprint';

export function BlueprintView() {
  const [selectedFile, setSelectedFile] = useState<BlueprintFile>(KOTLIN_BLUEPRINT_FILES[0]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyFile = (file: BlueprintFile) => {
    navigator.clipboard?.writeText(file.code).catch(() => {});
    setCopiedId(file.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleDownloadFile = (file: BlueprintFile) => {
    const blob = new Blob([file.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.filename.split('/').pop() || file.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  /**
   * Generates a real executable POSIX shell script that scaffolds the exact Android Studio
   * project folder structure (`MonolithIR/`) ready to open and build an APK in Android Studio.
   */
  const handleDownloadAndroidProjectScript = () => {
    const lines: string[] = [
      '#!/usr/bin/env bash',
      'set -euo pipefail',
      'PROJECT_DIR="MonolithIR"',
      'mkdir -p "$PROJECT_DIR"',
      'cd "$PROJECT_DIR"',
      '',
    ];

    KOTLIN_BLUEPRINT_FILES.forEach((f) => {
      const dir = f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : '';
      if (dir) {
        lines.push(`mkdir -p "${dir}"`);
      }
      lines.push(`cat <<'MONOLITH_EOF' > "${f.path}"`);
      lines.push(f.code);
      lines.push('MONOLITH_EOF');
      lines.push('');
    });

    lines.push('echo "MonolithIR Android Studio project created in $(pwd)"');
    lines.push('echo "Open this folder in Android Studio to build and install the APK."');

    const blob = new Blob([lines.join('\n')], { type: 'text/x-shellscript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'create-monolith-android-project.sh';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadAllBundle = () => {
    const bundle = KOTLIN_BLUEPRINT_FILES.map(
      (f) =>
        `================================================================================\nFILE: ${f.path}\nDELIVERABLE: ${f.deliverableTitle}\nSUMMARY: ${f.summary}\n================================================================================\n\n${f.code}\n\n`
    ).join('\n');
    const blob = new Blob([bundle], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'monolith-ir-android-kotlin-codebase.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const deliverables = [1, 2, 3, 4] as const;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 pb-28 flex flex-col gap-6">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#2E323B] pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-[#E6E8EC] tracking-tight">
            Android Studio Kotlin &amp; Jetpack Compose Project
          </h1>
          <p className="text-sm text-[#8C92A0] mt-1">
            Complete Gradle + Kotlin codebase with ConsumerIrManager (NEC, Samsung32, Sony, RC5/RC6, Pronto, Raw, 3.5mm Audio IR), Flipper-IRDB .ir parser, Roku ECP / Samsung Tizen WSS / LG webOS SSAP, Room SQLite, and inline Compose UI.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadAndroidProjectScript}
            className="h-10 px-4 rounded-xl bg-[#FF9F1C] hover:bg-[#FFB144] text-xs font-semibold text-[#121316] flex items-center gap-2 whitespace-nowrap transition-colors"
          >
            <Terminal className="w-4 h-4" />
            <span>Export Android Studio Project (.sh)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadAllBundle}
            className="h-10 px-4 rounded-xl bg-[#1E2025] hover:bg-[#272A32] border border-[#2E323B] hover:border-[#FF9F1C] text-xs font-semibold text-[#E6E8EC] flex items-center gap-2 whitespace-nowrap transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>All Source (.txt)</span>
          </button>
        </div>
      </div>

      {/* System Architecture Overview Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#121316] border border-[#2E323B] rounded-xl p-4 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#FF9F1C]">
            <Cpu className="w-4 h-4" />
            <span>Real IR + Flipper-IRDB + 3.5mm Audio</span>
          </div>
          <p className="text-xs text-[#A3A9B5] leading-relaxed">
            <span className="font-mono text-[#E6E8EC]">IrSignalEngine.kt</span> clamps carrier Hz to the handset HAL, encodes true <span className="font-mono text-[#E6E8EC]">Samsung32 (4500/4500)</span>, NEC, SIRC, RC5/RC6, Pronto &amp; Raw, and imports real Flipper <span className="font-mono text-[#E6E8EC]">.ir</span> files.
          </p>
        </div>

        <div className="bg-[#121316] border border-[#2E323B] rounded-xl p-4 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#FF9F1C]">
            <Layers className="w-4 h-4" />
            <span>Real Smart TV LAN Clients</span>
          </div>
          <p className="text-xs text-[#A3A9B5] leading-relaxed">
            <span className="font-mono text-[#E6E8EC]">SmartTvNetworkClient.kt</span> pairs <span className="font-mono text-[#E6E8EC]">NsdManager</span> + <span className="font-mono text-[#E6E8EC]">MulticastLock</span> SSDP with live Roku ECP HTTP, Samsung Tizen <span className="font-mono text-[#E6E8EC]">wss://:8002</span>, and LG webOS <span className="font-mono text-[#E6E8EC]">wss://:3001</span>.
          </p>
        </div>

        <div className="bg-[#121316] border border-[#2E323B] rounded-xl p-4 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#FF9F1C]">
            <Database className="w-4 h-4" />
            <span>Inline Compose UI &amp; Room SQLite</span>
          </div>
          <p className="text-xs text-[#A3A9B5] leading-relaxed">
            Unlimited 1:N remotes &amp; buttons in Room with <span className="font-mono text-[#E6E8EC]">RemoteControlScreen.kt</span> placing D-Pad, CH/VOL rockers, 0–9 Number Pad, and Extra/Custom keys cleanly inline with zero button modals.
          </p>
        </div>
      </div>

      {/* Interactive Kotlin Codebase Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left File Tree grouped by Deliverable */}
        <aside className="lg:col-span-4 bg-[#121316] border border-[#2E323B] rounded-xl p-4 flex flex-col gap-4">
          {deliverables.map((delivNum) => {
            const files = KOTLIN_BLUEPRINT_FILES.filter((f) => f.deliverable === delivNum);
            return (
              <div key={delivNum} className="flex flex-col gap-1.5">
                <div className="text-xs font-semibold text-[#8C92A0] px-2">
                  {files[0]?.deliverableTitle}
                </div>
                {files.map((file) => {
                  const active = selectedFile.id === file.id;
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => setSelectedFile(file)}
                      className={`w-full px-3 py-2.5 rounded-lg border text-left transition-colors ${
                        active
                          ? 'bg-[#1E2025] border-[#FF9F1C] text-[#E6E8EC]'
                          : 'bg-[#0D0E11]/60 border-transparent hover:border-[#2E323B] text-[#A3A9B5] hover:text-[#E6E8EC]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <FileCode2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active ? 'text-[#FF9F1C]' : 'text-[#8C92A0]'
                          }`}
                        />
                        <span className="text-xs font-mono font-medium truncate">
                          {file.filename}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#8C92A0] mt-1 line-clamp-2 leading-snug">
                        {file.summary}
                      </p>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </aside>

        {/* Right Code Viewer */}
        <section className="lg:col-span-8 bg-[#121316] border border-[#2E323B] rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#2E323B] bg-[#16181D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-mono text-[#FF9F1C] truncate">{selectedFile.path}</div>
              <div className="text-xs text-[#8C92A0] mt-0.5">{selectedFile.summary}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopyFile(selectedFile)}
                className="h-8 px-3 rounded-lg bg-[#1E2025] border border-[#2E323B] hover:border-[#FF9F1C] text-xs font-medium text-[#E6E8EC] flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                {copiedId === selectedFile.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#FF9F1C]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleDownloadFile(selectedFile)}
                className="h-8 px-3 rounded-lg bg-[#1E2025] border border-[#2E323B] hover:border-[#454B59] text-xs font-medium text-[#E6E8EC] flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
            </div>
          </div>

          <div className="bg-[#0D0E11] p-4 overflow-x-auto max-h-[680px] overflow-y-auto">
            <pre className="font-mono text-xs leading-relaxed text-[#DCE0E8] tabular-nums">
              {selectedFile.code.split('\n').map((line, idx) => (
                <div key={idx} className="flex gap-4 hover:bg-[#16181D]/80 px-1 rounded">
                  <span className="select-none w-8 text-right text-[#4E5463] shrink-0">
                    {idx + 1}
                  </span>
                  <span className="whitespace-pre">{line}</span>
                </div>
              ))}
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
