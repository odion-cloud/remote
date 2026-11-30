import { useEffect, useMemo, useState } from 'react';
import { Radio, Search, Settings, Code2 } from 'lucide-react';
import {
  AcState,
  AppSettings,
  BrandCodeCandidate,
  DeviceType,
  ExcludedIrCode,
  IrProtocol,
  KeycapFinish,
  RemoteButton,
  RemoteProfile,
  TransmissionEvent,
  WorkspaceTab,
} from './types/remote';
import { createInitialRemotes } from './data/brandDatabase';
import { generateTemplateButtons } from './data/templates';
import {
  hexToIrPattern,
  parseFlipperIrFile,
  playTactileClick,
  triggerHaptic,
} from './engine/irEngine';
import { TopBar } from './components/TopBar';
import { RemotesHomeView } from './components/RemotesHomeView';
import { ActiveRemoteView } from './components/ActiveRemoteView';
import { AddRemoteWizard } from './components/AddRemoteWizard';
import { CodeFinderView } from './components/CodeFinderView';
import { SettingsView } from './components/SettingsView';
import { BlueprintView } from './components/BlueprintView';
import { CreateRemoteModal } from './components/CreateRemoteModal';

const STORAGE_KEY = 'monolith_ir_remotes_v2';
const SETTINGS_KEY = 'monolith_ir_settings_v2';
const EXCLUDED_KEY = 'monolith_ir_excluded_v2';

const DEFAULT_SETTINGS: AppSettings = {
  screenOrientation: 'Auto',
  transmitterType: 'Internal ConsumerIrManager',
  hardwareRepeatMode: true,
  disableHoldSupport: false,
  softwareRepeatDelayMs: 120,
  vibrationFeedbackMs: 14,
  audioIrSilenceMs: 40,
  clickSoundEnabled: true,
};

function loadStoredRemotes(): RemoteProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialRemotes();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as RemoteProfile[];
  } catch {
    // Fallback cleanly
  }
  return createInitialRemotes();
}

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadExcluded(): ExcludedIrCode[] {
  try {
    const raw = localStorage.getItem(EXCLUDED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const AC_MODES: AcState['mode'][] = ['COOL', 'HEAT', 'DRY', 'FAN', 'AUTO'];

export default function App() {
  const [remotes, setRemotes] = useState<RemoteProfile[]>(() => loadStoredRemotes());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [excludedCodes, setExcludedCodes] = useState<ExcludedIrCode[]>(() => loadExcluded());

  // Clean screen router: Remotes Home vs Active Remote vs Add Remote Wizard vs Code Finder vs Settings vs Blueprint
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('remotes');
  const [openRemoteId, setOpenRemoteId] = useState<string | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);

  const [pulseCounter, setPulseCounter] = useState(0);
  const [lastTx, setLastTx] = useState<TransmissionEvent | null>(null);
  const [txHistory, setTxHistory] = useState<TransmissionEvent[]>([]);

  const [editingMetaRemote, setEditingMetaRemote] = useState<RemoteProfile | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(remotes));
    } catch {
      // Ignore storage limits
    }
  }, [remotes]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage limits
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(EXCLUDED_KEY, JSON.stringify(excludedCodes));
    } catch {
      // Ignore storage limits
    }
  }, [excludedCodes]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const activeRemote = useMemo(
    () => (openRemoteId ? remotes.find((r) => r.id === openRemoteId) ?? null : null),
    [remotes, openRemoteId]
  );

  const recordTransmission = (ev: TransmissionEvent) => {
    setLastTx(ev);
    setTxHistory((prev) => [ev, ...prev].slice(0, 30));
    setPulseCounter((c) => c + 1);
  };

  const fireRemoteButton = (targetRemote: RemoteProfile, button: RemoteButton) => {
    if (settings.clickSoundEnabled) {
      playTactileClick(
        button.role === 'power' || button.role === 'power_off' || button.role === 'power_on'
          ? 'power'
          : 'standard'
      );
    }
    if (settings.vibrationFeedbackMs > 0) {
      triggerHaptic(settings.vibrationFeedbackMs);
    }

    // Interactive AC hardware state synchronization
    if (targetRemote.deviceType === 'Air Conditioner' && targetRemote.acState) {
      setRemotes((prev) =>
        prev.map((rem) => {
          if (rem.id !== targetRemote.id || !rem.acState) return rem;
          const st = { ...rem.acState };
          if (button.role === 'power_off') st.power = false;
          else if (button.role === 'power_on') st.power = true;
          else if (button.role === 'power') st.power = !st.power;
          else if (button.role === 'temp_up') {
            st.power = true;
            st.temperature = Math.min(30, st.temperature + 1);
          } else if (button.role === 'temp_down') {
            st.power = true;
            st.temperature = Math.max(16, st.temperature - 1);
          } else if (button.role === 'ac_mode') {
            st.power = true;
            if (button.label.toLowerCase().includes('auto')) {
              st.mode = 'AUTO';
            } else {
              const nextIdx = (AC_MODES.indexOf(st.mode) + 1) % AC_MODES.length;
              st.mode = AC_MODES[nextIdx];
            }
          } else if (button.role === 'ac_fan') {
            st.power = true;
            st.fanAuto = false;
            if (button.label.toLowerCase().includes('med')) {
              st.fanLevel = 2;
            } else {
              st.fanLevel = st.fanLevel === 3 ? 1 : ((st.fanLevel + 1) as 1 | 2 | 3);
            }
          } else if (button.role === 'ac_swing') {
            st.power = true;
            st.swing = !st.swing;
          }
          return { ...rem, acState: st };
        })
      );
    }

    if (targetRemote.transport === 'WIFI' || button.protocol === 'WIFI_CMD') {
      const ip = targetRemote.ipAddress ?? '192.168.1.74';
      const port = targetRemote.port ?? 8060;
      const endpoint = button.hexCode.startsWith('POST ')
        ? button.hexCode.slice(5)
        : `/keypress/${encodeURIComponent(button.label)}`;

      recordTransmission({
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        remoteName: targetRemote.name,
        buttonLabel: button.label,
        transport: 'WIFI',
        protocol: 'WIFI_CMD',
        carrierHz: 0,
        hexCode: button.hexCode,
        patternMicros: [],
        totalDurationMs: 4.1,
        ipAddress: `${ip}:${port}`,
        wifiPayload: `POST http://${ip}:${port}${endpoint} [${targetRemote.wifiProtocol ?? 'LAN HTTP'}]`,
      });
      return;
    }

    const encoded = hexToIrPattern(
      button.protocol,
      button.hexCode,
      button.carrierHz || targetRemote.carrierHz
    );
    recordTransmission({
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      remoteName: targetRemote.name,
      buttonLabel: button.label,
      transport: 'IR',
      protocol: encoded.protocol,
      carrierHz: encoded.carrierHz,
      hexCode: encoded.hexCode,
      patternMicros: encoded.patternMicros,
      totalDurationMs: encoded.totalDurationMs,
    });
  };

  const handleQuickPower = (remote: RemoteProfile) => {
    const pwrBtn =
      remote.buttons.find(
        (b) => b.role === 'power' || b.role === 'power_on' || b.role === 'power_off'
      ) ?? remote.buttons[0];
    if (pwrBtn) {
      fireRemoteButton(remote, pwrBtn);
      showToast(`Sent Power to ${remote.name}`);
    }
  };

  const handleUpdateAcFan = (delta: -1 | 1) => {
    if (!activeRemote || !activeRemote.acState) return;
    const nextLvl = Math.min(3, Math.max(1, activeRemote.acState.fanLevel + delta)) as 1 | 2 | 3;
    setRemotes((prev) =>
      prev.map((r) =>
        r.id === activeRemote.id && r.acState
          ? { ...r, acState: { ...r.acState, power: true, fanAuto: false, fanLevel: nextLvl } }
          : r
      )
    );
    const fanBtn = activeRemote.buttons.find((b) => b.role === 'ac_fan') ?? activeRemote.buttons[0];
    if (fanBtn) fireRemoteButton(activeRemote, { ...fanBtn, label: `Fan Level ${nextLvl}` });
  };

  // Wizard Save Handlers
  const handleSaveIrFromWizard = (payload: {
    name: string;
    room: string;
    brand: string;
    deviceType: DeviceType;
    candidate: BrandCodeCandidate;
  }) => {
    const newRemote: RemoteProfile = {
      id: `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: payload.name,
      brand: payload.brand,
      modelCode: payload.candidate.modelCode,
      room: payload.room,
      deviceType: payload.deviceType,
      transport: 'IR',
      carrierHz: payload.candidate.carrierHz,
      createdAt: Date.now(),
      order: remotes.length,
      acState:
        payload.deviceType === 'Air Conditioner'
          ? {
              power: true,
              temperature: 22,
              mode: 'COOL',
              fanLevel: 2,
              fanAuto: false,
              swing: false,
              timerHours: 0,
            }
          : undefined,
      buttons: generateTemplateButtons(
        payload.deviceType,
        'IR',
        payload.candidate.protocol,
        payload.candidate.carrierHz,
        payload.candidate
      ),
    };
    setRemotes((prev) => [...prev, newRemote]);
    setWizardOpen(false);
    setActiveTab('remotes');
    setOpenRemoteId(newRemote.id);
    showToast(`Saved "${newRemote.name}"`);
  };

  const handleSaveWifiFromWizard = (payload: {
    name: string;
    brand: string;
    deviceType: DeviceType;
    ipAddress: string;
    port: number;
    wifiProtocol: NonNullable<RemoteProfile['wifiProtocol']>;
    room: string;
  }) => {
    const newRemote: RemoteProfile = {
      id: `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: payload.name,
      brand: payload.brand,
      modelCode: payload.wifiProtocol,
      room: payload.room,
      deviceType: payload.deviceType,
      transport: 'WIFI',
      ipAddress: payload.ipAddress,
      port: payload.port,
      wifiProtocol: payload.wifiProtocol,
      carrierHz: 0,
      createdAt: Date.now(),
      order: remotes.length,
      buttons: generateTemplateButtons(payload.deviceType, 'WIFI', 'WIFI_CMD', 0),
    };
    setRemotes((prev) => [...prev, newRemote]);
    setWizardOpen(false);
    setActiveTab('remotes');
    setOpenRemoteId(newRemote.id);
    showToast(`Paired Wi-Fi remote "${newRemote.name}"`);
  };

  // Remote CRUD
  const handleDuplicateRemote = (id: string) => {
    const src = remotes.find((r) => r.id === id);
    if (!src) return;
    const cloned: RemoteProfile = {
      ...src,
      id: `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${src.name} (Copy)`,
      createdAt: Date.now(),
      order: remotes.length,
      buttons: src.buttons.map((b, i) => ({
        ...b,
        id: `btn-${Date.now().toString(36)}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      })),
    };
    setRemotes((prev) => [...prev, cloned]);
    showToast(`Duplicated "${src.name}"`);
  };

  const handleDeleteRemote = (id: string) => {
    if (remotes.length <= 1) return;
    const remaining = remotes.filter((r) => r.id !== id);
    setRemotes(remaining);
    if (openRemoteId === id) {
      setOpenRemoteId(remaining[0]?.id ?? null);
    }
    showToast('Remote deleted');
  };

  const handleSaveEditedMeta = (payload: {
    id?: string;
    name: string;
    brand: string;
    room: string;
    deviceType: DeviceType;
    transport: 'IR' | 'WIFI';
    protocol: IrProtocol;
    carrierHz: number;
    ipAddress?: string;
    port?: number;
    wifiProtocol?: RemoteProfile['wifiProtocol'];
  }) => {
    if (!payload.id) return;
    setRemotes((prev) =>
      prev.map((r) =>
        r.id === payload.id
          ? {
              ...r,
              name: payload.name,
              brand: payload.brand,
              room: payload.room,
              deviceType: payload.deviceType,
              transport: payload.transport,
              carrierHz: payload.carrierHz,
              ipAddress: payload.ipAddress,
              port: payload.port,
              wifiProtocol: payload.wifiProtocol,
            }
          : r
      )
    );
    setEditingMetaRemote(null);
    showToast(`Updated "${payload.name}"`);
  };

  // Active Remote Edit Mode Handlers
  const handleUpdateButton = (updated: RemoteButton) => {
    if (!activeRemote) return;
    setRemotes((prev) =>
      prev.map((r) =>
        r.id === activeRemote.id
          ? { ...r, buttons: r.buttons.map((b) => (b.id === updated.id ? updated : b)) }
          : r
      )
    );
  };

  const handleDeleteButton = (buttonId: string) => {
    if (!activeRemote) return;
    setRemotes((prev) =>
      prev.map((r) =>
        r.id === activeRemote.id
          ? { ...r, buttons: r.buttons.filter((b) => b.id !== buttonId) }
          : r
      )
    );
  };

  const handleAddCustomButton = () => {
    if (!activeRemote) return;
    const isWifi = activeRemote.transport === 'WIFI';
    const newBtn: RemoteButton = {
      id: `btn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: `Custom ${activeRemote.buttons.length + 1}`,
      finish: 'charcoal',
      colSpan: 1,
      protocol: isWifi ? 'WIFI_CMD' : 'NEC',
      carrierHz: isWifi ? 0 : activeRemote.carrierHz || 38000,
      hexCode: isWifi ? 'POST /keypress/Home' : '00FF807F',
      role: 'standard',
      section: activeRemote.deviceType === 'Air Conditioner' ? 'grid' : 'custom',
    };
    setRemotes((prev) =>
      prev.map((r) =>
        r.id === activeRemote.id ? { ...r, buttons: [...r.buttons, newBtn] } : r
      )
    );
    showToast(`Added "${newBtn.label}"`);
  };

  const handleReorderButtons = (sourceId: string, targetId: string) => {
    if (!activeRemote || sourceId === targetId) return;
    setRemotes((prev) =>
      prev.map((rem) => {
        if (rem.id !== activeRemote.id) return rem;
        const srcIdx = rem.buttons.findIndex((b) => b.id === sourceId);
        const dstIdx = rem.buttons.findIndex((b) => b.id === targetId);
        if (srcIdx === -1 || dstIdx === -1) return rem;
        const copy = [...rem.buttons];
        const srcBtn = copy[srcIdx];
        const dstBtn = copy[dstIdx];
        if (srcBtn.section !== dstBtn.section) {
          copy[srcIdx] = { ...dstBtn, section: srcBtn.section, role: srcBtn.role };
          copy[dstIdx] = { ...srcBtn, section: dstBtn.section, role: dstBtn.role };
        } else {
          const [moved] = copy.splice(srcIdx, 1);
          copy.splice(dstIdx, 0, moved);
        }
        return { ...rem, buttons: copy };
      })
    );
  };

  const handleBindSignalToRemote = (params: {
    remoteId: string;
    targetButtonId: string | 'NEW';
    newLabel: string;
    finish: KeycapFinish;
    protocol: Exclude<IrProtocol, 'WIFI_CMD'>;
    carrierHz: number;
    hexCode: string;
  }) => {
    setRemotes((prev) =>
      prev.map((rem) => {
        if (rem.id !== params.remoteId) return rem;
        if (params.targetButtonId === 'NEW') {
          const added: RemoteButton = {
            id: `btn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            label: params.newLabel,
            finish: params.finish,
            colSpan: 1,
            protocol: params.protocol,
            carrierHz: params.carrierHz,
            hexCode: params.hexCode,
            role: 'standard',
            section: rem.deviceType === 'Air Conditioner' ? 'grid' : 'custom',
          };
          return { ...rem, buttons: [...rem.buttons, added] };
        }
        return {
          ...rem,
          buttons: rem.buttons.map((b) =>
            b.id === params.targetButtonId
              ? {
                  ...b,
                  protocol: params.protocol,
                  carrierHz: params.carrierHz,
                  hexCode: params.hexCode,
                }
              : b
          ),
        };
      })
    );
    showToast(`Saved ${params.protocol} key to remote`);
  };

  // JSON & CSV Backup Export / Import (Screenshot 9)
  const handleExportJson = () => {
    const envelope = {
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      remotes,
    };
    const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `monolith-ir-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${remotes.length} remotes to JSON`);
  };

  const handleExportCsv = () => {
    const rows = ['remote_name,room,brand,device_type,button_label,protocol,carrier_hz,hex_or_payload'];
    remotes.forEach((r) => {
      r.buttons.forEach((b) => {
        rows.push(
          [
            `"${r.name.replace(/"/g, '""')}"`,
            `"${r.room.replace(/"/g, '""')}"`,
            `"${r.brand.replace(/"/g, '""')}"`,
            `"${r.deviceType}"`,
            `"${b.label.replace(/"/g, '""')}"`,
            b.protocol,
            b.carrierHz,
            `"${b.hexCode.replace(/"/g, '""')}"`,
          ].join(',')
        );
      });
    });
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `monolith-ir-remotes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${remotes.length} remotes to CSV`);
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incoming: RemoteProfile[] = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.remotes)
          ? parsed.remotes
          : [];
        if (incoming.length === 0) {
          showToast('Backup file contained no valid remotes');
          return;
        }
        setRemotes(incoming);
        setOpenRemoteId(null);
        showToast(`Restored ${incoming.length} remotes`);
      } catch {
        showToast('Invalid JSON backup file');
      }
    };
    reader.readAsText(file);
  };

  const handleImportFlipperText = (content: string, remoteName: string, room = 'Living Room') => {
    const parsed = parseFlipperIrFile(content, remoteName);
    if (parsed.error || parsed.entries.length === 0) {
      showToast(parsed.error || 'No valid IR signals found in .ir file');
      return;
    }

    const mappedButtons: RemoteButton[] = parsed.entries.map((entry, idx) => {
      const k = entry.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const id = `flp-${Date.now().toString(36)}-${idx}`;
      let role: RemoteButton['role'] = 'standard';
      let section: RemoteButton['section'] = 'custom';
      let finish: RemoteButton['finish'] = 'charcoal';
      let icon: string | undefined;

      if (k === 'power' || k === 'pwr') {
        role = 'power';
        section = 'top';
        finish = 'red';
        icon = 'power';
      } else if (k === 'source' || k === 'input' || k === 'tvav' || k === 'av') {
        role = 'input';
        section = 'top';
        finish = 'slate';
        icon = 'log-in';
      } else if (k === 'fav' || k === 'epg' || k === 'guide') {
        role = 'favorite';
        section = 'top';
        finish = 'slate';
        icon = 'star';
      } else if (k === 'volup' || k === 'volumeup') {
        role = 'vol_up';
        section = 'rocker';
        icon = 'plus';
      } else if (k === 'voldn' || k === 'voldown' || k === 'volumedown') {
        role = 'vol_down';
        section = 'rocker';
        icon = 'minus';
      } else if (k === 'chnext' || k === 'chup' || k === 'channelup') {
        role = 'ch_up';
        section = 'rocker';
        icon = 'chevron-up';
      } else if (k === 'chprev' || k === 'chdown' || k === 'chdn' || k === 'channeldown') {
        role = 'ch_down';
        section = 'rocker';
        icon = 'chevron-down';
      } else if (k === 'up') {
        role = 'up';
        section = 'dpad';
        icon = 'chevron-up';
      } else if (k === 'down' || k === 'dn') {
        role = 'down';
        section = 'dpad';
        icon = 'chevron-down';
      } else if (k === 'left') {
        role = 'left';
        section = 'dpad';
        icon = 'chevron-left';
      } else if (k === 'right') {
        role = 'right';
        section = 'dpad';
        icon = 'chevron-right';
      } else if (k === 'ok' || k === 'select' || k === 'enter') {
        role = 'ok';
        section = 'dpad';
        finish = 'amber';
      } else if (k === 'back' || k === 'return') {
        role = 'back';
        section = 'utility';
        icon = 'corner-up-left';
      } else if (k === 'info') {
        role = 'info';
        section = 'utility';
        icon = 'info';
      } else if (k === 'mute') {
        role = 'mute';
        section = 'utility';
        icon = 'volume-x';
      } else if (k === 'menu' || k === 'settings') {
        role = 'menu';
        section = 'utility';
        icon = 'menu';
      } else if (k === 'home' || k === 'smart') {
        role = 'standard';
        section = 'utility';
        finish = 'slate';
        icon = 'home';
      } else if (k === 'exit') {
        role = 'exit';
        section = 'utility';
        icon = 'x';
      } else if (/^[0-9]$/.test(k)) {
        role = 'standard';
        section = 'numpad';
      }

      return {
        id,
        label: entry.name.replace(/_/g, ' '),
        icon,
        finish,
        protocol: entry.protocol,
        carrierHz: entry.carrierHz,
        hexCode: entry.hexCode,
        role,
        section,
      };
    });

    const first = parsed.entries[0];
    const newRemote: RemoteProfile = {
      id: `rem-flp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: remoteName || parsed.remoteName,
      brand: remoteName.split(/\s+/)[0] || 'Flipper-IRDB',
      modelCode: `Flipper ${first.protocol}`,
      room,
      deviceType: 'TV',
      transport: 'IR',
      carrierHz: first.carrierHz || 38000,
      createdAt: Date.now(),
      order: remotes.length,
      buttons: mappedButtons,
    };

    setRemotes((prev) => [...prev, newRemote]);
    setActiveTab('remotes');
    setOpenRemoteId(newRemote.id);
    showToast(`Imported "${newRemote.name}" (${mappedButtons.length} keys)`);
  };

  const handleImportFlipperFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      handleImportFlipperText(
        String(reader.result || ''),
        file.name.replace(/\.ir$/i, '').replace(/[_-]+/g, ' '),
        'Living Room'
      );
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-[#0D0E11] text-[#E6E8EC] flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setWizardOpen(false);
          if (tab === 'remotes') setOpenRemoteId(null);
          setActiveTab(tab);
        }}
        onOpenAddWizard={() => {
          setActiveTab('remotes');
          setOpenRemoteId(null);
          setWizardOpen(true);
        }}
      />

      <main className="flex-1">
        {wizardOpen ? (
          <AddRemoteWizard
            soundEnabled={settings.clickSoundEnabled}
            onClose={() => setWizardOpen(false)}
            onEmitSignal={recordTransmission}
            onSaveIrRemote={handleSaveIrFromWizard}
            onSaveWifiRemote={handleSaveWifiFromWizard}
          />
        ) : activeTab === 'remotes' && activeRemote ? (
          <ActiveRemoteView
            remotes={remotes}
            remote={activeRemote}
            pulseCounter={pulseCounter}
            lastTx={lastTx}
            txHistory={txHistory}
            soundEnabled={settings.clickSoundEnabled}
            onToggleSound={() =>
              setSettings((s) => ({ ...s, clickSoundEnabled: !s.clickSoundEnabled }))
            }
            onBackToHome={() => setOpenRemoteId(null)}
            onSelectRemote={(id) => setOpenRemoteId(id)}
            onOpenAddWizard={() => {
              setOpenRemoteId(null);
              setWizardOpen(true);
            }}
            onDeleteRemote={handleDeleteRemote}
            onPressButton={(btn) => fireRemoteButton(activeRemote, btn)}
            onUpdateAcFan={handleUpdateAcFan}
            onUpdateButton={handleUpdateButton}
            onDeleteButton={handleDeleteButton}
            onAddCustomButton={handleAddCustomButton}
            onReorderButtons={handleReorderButtons}
            onSelectHistoryEvent={(ev) => setLastTx(ev)}
          />
        ) : activeTab === 'remotes' ? (
          <RemotesHomeView
            remotes={remotes}
            onOpenRemote={(id) => setOpenRemoteId(id)}
            onQuickPower={handleQuickPower}
            onOpenAddWizard={() => setWizardOpen(true)}
            onDuplicateRemote={handleDuplicateRemote}
            onDeleteRemote={handleDeleteRemote}
            onRenameRemote={(rem) => setEditingMetaRemote(rem)}
          />
        ) : activeTab === 'finder' ? (
          <CodeFinderView
            remotes={remotes}
            excludedCodes={excludedCodes}
            soundEnabled={settings.clickSoundEnabled}
            onEmitSignal={recordTransmission}
            onExcludeCode={(entry) =>
              setExcludedCodes((prev) => [
                {
                  ...entry,
                  id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  excludedAt: Date.now(),
                },
                ...prev,
              ])
            }
            onOpenRcDatabase={() => {
              setActiveTab('remotes');
              setWizardOpen(true);
            }}
            onImportFlipperText={handleImportFlipperText}
            onBindSignalToRemote={handleBindSignalToRemote}
          />
        ) : activeTab === 'settings' ? (
          <SettingsView
            settings={settings}
            remoteCount={remotes.length}
            excludedCodes={excludedCodes}
            onUpdateSettings={setSettings}
            onRemoveExcludedCode={(id) =>
              setExcludedCodes((prev) => prev.filter((c) => c.id !== id))
            }
            onClearExcludedCodes={() => setExcludedCodes([])}
            onExportJson={handleExportJson}
            onExportCsv={handleExportCsv}
            onImportBackup={handleImportBackup}
            onImportFlipperFile={handleImportFlipperFile}
            onOpenBlueprint={() => setActiveTab('blueprint')}
          />
        ) : (
          <BlueprintView />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (Natural Thumb Zone, <= 15% mobile viewport cap) */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-[#121316]/95 backdrop-blur-md border-t border-[#2E323B] grid grid-cols-4 items-center"
      >
        {[
          { id: 'remotes' as WorkspaceTab, label: 'Remotes', Icon: Radio },
          { id: 'finder' as WorkspaceTab, label: 'Search', Icon: Search },
          { id: 'settings' as WorkspaceTab, label: 'Settings', Icon: Settings },
          { id: 'blueprint' as WorkspaceTab, label: 'Blueprint', Icon: Code2 },
        ].map(({ id, label, Icon }) => {
          const active = !wizardOpen && activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setWizardOpen(false);
                if (id === 'remotes') setOpenRemoteId(null);
                setActiveTab(id);
              }}
              className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-[#FF9F1C]' : 'text-[#8C92A0]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-none">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Edit Remote Details Modal */}
      {editingMetaRemote && (
        <CreateRemoteModal
          existingRemote={editingMetaRemote}
          onClose={() => setEditingMetaRemote(null)}
          onSave={handleSaveEditedMeta}
        />
      )}

      {/* Quiet Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 sm:bottom-6 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#1E2025] border border-[#FF9F1C] text-xs font-medium text-[#E6E8EC] shadow-2xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
