import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Search,
  ChevronRight,
  ChevronLeft,
  Power,
  Volume2,
  Play,
  Pause,
  Check,
  X,
  Wifi,
  RefreshCw,
  Plus,
} from 'lucide-react';
import {
  BrandCatalogItem,
  BrandCodeCandidate,
  DeviceType,
  DiscoveredNetworkDevice,
  RemoteProfile,
  TransmissionEvent,
} from '../types/remote';
import {
  ALL_DEVICE_TYPES,
  BRAND_CATALOG,
  DISCOVERABLE_NETWORK_DEVICES,
} from '../data/brandDatabase';
import { DeviceCategoryIcon } from './DeviceIcons';
import { formatFrequency, hexToIrPattern, playTactileClick, triggerHaptic } from '../engine/irEngine';

interface AddRemoteWizardProps {
  soundEnabled: boolean;
  onClose: () => void;
  onEmitSignal: (ev: TransmissionEvent) => void;
  onSaveIrRemote: (payload: {
    name: string;
    room: string;
    brand: string;
    deviceType: DeviceType;
    candidate: BrandCodeCandidate;
  }) => void;
  onSaveWifiRemote: (payload: {
    name: string;
    brand: string;
    deviceType: DeviceType;
    ipAddress: string;
    port: number;
    wifiProtocol: NonNullable<RemoteProfile['wifiProtocol']>;
    room: string;
  }) => void;
}

type WizardStep = 'type' | 'brand' | 'test' | 'wifi';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('');

const ROOM_SUGGESTIONS = [
  'Living Room',
  'Bedroom',
  'Office',
  'Guest Room',
  'Master Bedroom',
];

export function AddRemoteWizard({
  soundEnabled,
  onClose,
  onEmitSignal,
  onSaveIrRemote,
  onSaveWifiRemote,
}: AddRemoteWizardProps) {
  const [step, setStep] = useState<WizardStep>('type');
  const [selectedType, setSelectedType] = useState<DeviceType>('TV');
  const [brandSearch, setBrandSearch] = useState('');
  const [showAllBrands, setShowAllBrands] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<BrandCatalogItem | null>(null);

  // Step 3: Guided Hardware Test state
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [testAction, setTestAction] = useState<'power' | 'volume'>('power');
  const [hasTestedOnce, setHasTestedOnce] = useState(false);
  const [autoTesting, setAutoTesting] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);

  // Name Your Device modal (Screenshot 17)
  const [nameModalOpen, setNameModalOpen] = useState(false);
  const [customDeviceName, setCustomDeviceName] = useState('');
  const [selectedRoom, setSelectedRoom] = useState('Living Room');

  // Wi-Fi mDNS / SSDP Pairing Step
  const [scanningLan, setScanningLan] = useState(false);
  const [lanDevices, setLanDevices] = useState<DiscoveredNetworkDevice[]>(
    DISCOVERABLE_NETWORK_DEVICES
  );
  const [manualName, setManualName] = useState('');
  const [manualIp, setManualIp] = useState('192.168.1.120');
  const [manualPort, setManualPort] = useState(8060);
  const [manualProto, setManualProto] =
    useState<NonNullable<RemoteProfile['wifiProtocol']>>('Android TV');

  const autoTimerRef = useRef<number | null>(null);
  const letterRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    return () => {
      if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
    };
  }, []);

  const stopAutoTest = () => {
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    setAutoTesting(false);
  };

  // Filtered Brand Lists for Step 2
  const matchingBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    return BRAND_CATALOG.filter((item) => {
      const typeMatch = showAllBrands || item.supportedTypes.includes(selectedType);
      const queryMatch = !q || item.brand.toLowerCase().includes(q);
      return typeMatch && queryMatch;
    }).sort((a, b) => a.brand.localeCompare(b.brand));
  }, [brandSearch, selectedType, showAllBrands]);

  const popularBrands = useMemo(
    () => matchingBrands.filter((b) => b.popular).slice(0, 8),
    [matchingBrands]
  );

  const groupedByLetter = useMemo(() => {
    const map = new Map<string, BrandCatalogItem[]>();
    matchingBrands.forEach((item) => {
      const ch = item.brand.charAt(0).toUpperCase();
      const key = /[A-Z]/.test(ch) ? ch : '#';
      const arr = map.get(key) ?? [];
      arr.push(item);
      map.set(key, arr);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [matchingBrands]);

  const activeCandidate: BrandCodeCandidate | null =
    selectedBrand?.candidates[candidateIdx] ?? selectedBrand?.candidates[0] ?? null;

  const fireTestPulse = (cand: BrandCodeCandidate, action: 'power' | 'volume') => {
    const hex = action === 'power' ? cand.powerHex : cand.volUpHex;
    const encoded = hexToIrPattern(cand.protocol, hex, cand.carrierHz);
    if (soundEnabled) playTactileClick(action === 'power' ? 'power' : 'standard');
    triggerHaptic(16);
    setPulseCount((c) => c + 1);
    setHasTestedOnce(true);

    onEmitSignal({
      id: `wiz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      remoteName: `${selectedBrand?.brand ?? 'Test'} ${selectedType}`,
      buttonLabel: `${cand.modelCode} · ${action === 'power' ? 'Power' : 'Volume +'}`,
      transport: 'IR',
      protocol: cand.protocol,
      carrierHz: encoded.carrierHz,
      hexCode: encoded.hexCode,
      patternMicros: encoded.patternMicros,
      totalDurationMs: encoded.totalDurationMs,
    });
  };

  const runAutoLoop = (brand: BrandCatalogItem, idx: number) => {
    if (idx >= brand.candidates.length) {
      setAutoTesting(false);
      return;
    }
    setCandidateIdx(idx);
    fireTestPulse(brand.candidates[idx], testAction);
    autoTimerRef.current = window.setTimeout(() => {
      if (idx + 1 < brand.candidates.length) {
        runAutoLoop(brand, idx + 1);
      } else {
        setAutoTesting(false);
      }
    }, 1500);
  };

  const handleToggleAutoTest = () => {
    if (!selectedBrand) return;
    if (autoTesting) {
      stopAutoTest();
    } else {
      setAutoTesting(true);
      runAutoLoop(selectedBrand, candidateIdx);
    }
  };

  const handleDoesNotRespond = () => {
    if (!selectedBrand) return;
    stopAutoTest();
    const nextIdx = (candidateIdx + 1) % selectedBrand.candidates.length;
    setCandidateIdx(nextIdx);
    setHasTestedOnce(false);
  };

  const handleOpenNameModal = () => {
    if (!selectedBrand) return;
    stopAutoTest();
    setCustomDeviceName(`${selectedBrand.brand} ${selectedType}`);
    setSelectedRoom('Living Room');
    setNameModalOpen(true);
  };

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBrand || !activeCandidate) return;
    onSaveIrRemote({
      name: customDeviceName.trim() || `${selectedBrand.brand} ${selectedType}`,
      room: selectedRoom,
      brand: selectedBrand.brand,
      deviceType: selectedType,
      candidate: activeCandidate,
    });
  };

  const handleBack = () => {
    stopAutoTest();
    if (step === 'type') onClose();
    else if (step === 'brand' || step === 'wifi') setStep('type');
    else if (step === 'test') setStep('brand');
  };

  const handleScanLan = () => {
    setScanningLan(true);
    setLanDevices([]);
    DISCOVERABLE_NETWORK_DEVICES.forEach((dev, i) => {
      window.setTimeout(() => {
        setLanDevices((prev) => [...prev, dev]);
        if (i === DISCOVERABLE_NETWORK_DEVICES.length - 1) setScanningLan(false);
      }, 360 * (i + 1));
    });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-24 flex flex-col gap-6">
      {/* Step Header Bar */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#2E323B]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Go back"
            className="w-10 h-10 rounded-full bg-[#1E2025] border border-[#2E323B] hover:border-[#FF9F1C] flex items-center justify-center text-[#E6E8EC] transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-semibold text-[#E6E8EC]">
              {step === 'type' && 'Select Device Type'}
              {step === 'brand' && `Select ${selectedType} Brand`}
              {step === 'test' && `${selectedBrand?.brand ?? ''} ${selectedType}`}
              {step === 'wifi' && 'Wi-Fi / Smart TV Discovery'}
            </h1>
            <p className="text-xs text-[#8C92A0] mt-0.5">
              {step === 'type' && 'Step 1 of 3 · Choose your appliance category or pair over Wi-Fi'}
              {step === 'brand' && `Step 2 of 3 · ${matchingBrands.length} brands available`}
              {step === 'test' && 'Step 3 of 3 · Point top of phone at device and tap to test'}
              {step === 'wifi' && 'Discover Android TV, Roku, Samsung & LG over mDNS / SSDP'}
            </p>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* STEP 1: SELECT DEVICE TYPE (15 Categories + Wi-Fi Smart TV)        */}
      {/* ================================================================= */}
      {step === 'type' && (
        <div className="flex flex-col gap-5">
          {/* Wi-Fi Smart TV Shortcut Row */}
          <button
            type="button"
            onClick={() => setStep('wifi')}
            className="w-full p-4 rounded-2xl bg-[#121316] border border-[#2E323B] hover:border-[#FF9F1C] flex items-center justify-between gap-4 text-left transition-colors group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#1E2025] border border-[#2E323B] flex items-center justify-center text-[#FF9F1C]">
                <Wifi className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[#E6E8EC] group-hover:text-[#FF9F1C] transition-colors">
                  Pair Smart TV / Box via Wi-Fi
                </div>
                <div className="text-xs text-[#8C92A0] mt-0.5">
                  Auto-discover over local network (mDNS / SSDP) or enter manual IP
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#8C92A0] shrink-0" />
          </button>

          {/* Spacious 15-Category Grid (Screenshot 10) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {ALL_DEVICE_TYPES.map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => {
                  setSelectedType(item.type);
                  setBrandSearch('');
                  setShowAllBrands(false);
                  setStep('brand');
                }}
                className="bg-[#121316] border border-[#2E323B] hover:border-[#FF9F1C] hover:bg-[#17191F] rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-2.5 min-h-[118px] transition-all group"
              >
                <div className="w-11 h-11 rounded-xl bg-[#1A1C22] border border-[#2E323B] group-hover:border-[#FF9F1C]/60 flex items-center justify-center text-[#A8B0BE] group-hover:text-[#FF9F1C] transition-colors">
                  <DeviceCategoryIcon type={item.type} className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#E6E8EC]">{item.type}</div>
                  <div className="text-[11px] text-[#7E8594] mt-0.5 line-clamp-1">
                    {item.subtitle}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* STEP 2: SELECT DEVICE BRAND (Popular + A-Z List + A-Z Index Rail) */}
      {/* ================================================================= */}
      {step === 'brand' && (
        <div className="flex flex-col gap-5 relative">
          {/* Search Input + Show All Toggle */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8C92A0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={brandSearch}
                onChange={(e) => setBrandSearch(e.target.value)}
                placeholder="Search for device brands (e.g. Haier, Sony, GOtv, Strong)..."
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#121316] border border-[#2E323B] focus:border-[#FF9F1C] text-sm text-[#E6E8EC] outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAllBrands((s) => !s)}
              className={`h-11 px-4 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                showAllBrands
                  ? 'bg-[#1E2025] border-[#FF9F1C] text-[#FF9F1C]'
                  : 'bg-[#121316] border-[#2E323B] text-[#A3A9B5] hover:text-[#E6E8EC]'
              }`}
            >
              {showAllBrands ? 'Showing All Brands' : `All Brands (${BRAND_CATALOG.length})`}
            </button>
          </div>

          <div className="flex gap-3 items-start">
            {/* Main Brand List Column */}
            <div className="flex-1 min-w-0 flex flex-col gap-6">
              {/* Popular Brands Section (Screenshot 12) */}
              {!brandSearch.trim() && popularBrands.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-[#8C92A0] mb-2.5 px-1">
                    Popular Brands
                  </div>
                  <div className="bg-[#121316] border border-[#2E323B] rounded-2xl divide-y divide-[#2E323B]/70 overflow-hidden">
                    {popularBrands.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedBrand(item);
                          setCandidateIdx(0);
                          setHasTestedOnce(false);
                          setTestAction('power');
                          setStep('test');
                        }}
                        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#1A1C22] text-left transition-colors"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="w-10 h-10 rounded-full bg-[#1E2025] border border-[#2E323B] flex items-center justify-center text-xs font-bold font-mono text-[#FF9F1C] shrink-0">
                            {item.brand.slice(0, 2).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#E6E8EC] truncate">
                              {item.brand}
                            </div>
                            <div className="text-xs text-[#8C92A0] font-mono">
                              {item.candidates.length} code{' '}
                              {item.candidates.length === 1 ? 'set' : 'sets'} ·{' '}
                              {formatFrequency(item.candidates[0].carrierHz)}
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#6E7482] shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Alphabetical A-Z Directory (Screenshot 3) */}
              <div className="flex flex-col gap-4">
                {groupedByLetter.length === 0 ? (
                  <div className="bg-[#121316] border border-[#2E323B] rounded-2xl p-8 text-center flex flex-col items-center gap-3">
                    <p className="text-sm text-[#8C92A0]">
                      No brand named "{brandSearch}" found for {selectedType}.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAllBrands(true)}
                      className="h-9 px-4 rounded-lg bg-[#1E2025] border border-[#FF9F1C] text-xs font-semibold text-[#FF9F1C]"
                    >
                      Search across all categories
                    </button>
                  </div>
                ) : (
                  groupedByLetter.map(([letter, items]) => (
                    <div
                      key={letter}
                      ref={(el) => {
                        letterRefs.current[letter] = el;
                      }}
                    >
                      <div className="text-xs font-mono font-semibold text-[#FF9F1C] mb-2 px-1">
                        {letter}
                      </div>
                      <div className="bg-[#121316] border border-[#2E323B] rounded-2xl divide-y divide-[#2E323B]/70 overflow-hidden">
                        {items.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSelectedBrand(item);
                              setCandidateIdx(0);
                              setHasTestedOnce(false);
                              setTestAction('power');
                              setStep('test');
                            }}
                            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#1A1C22] text-left transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-[#E6E8EC] truncate">
                                {item.brand}
                              </div>
                              <div className="text-[11px] font-mono text-[#7C8290] mt-0.5">
                                {item.candidates.map((c) => c.modelCode).join(' · ')}
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#6E7482] shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Interactive Vertical A-Z Index Rail (Screenshot 3) */}
            <div
              className="sticky top-20 flex flex-col items-center py-2 px-1 rounded-xl bg-[#121316] border border-[#2E323B] select-none shrink-0"
              aria-label="Alphabetical quick jump"
            >
              {ALPHABET.map((letter) => {
                const exists = groupedByLetter.some(([l]) => l === letter);
                return (
                  <button
                    key={letter}
                    type="button"
                    disabled={!exists}
                    onClick={() => {
                      letterRefs.current[letter]?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                      });
                    }}
                    className={`w-6 h-5 text-[10px] font-mono font-semibold flex items-center justify-center rounded transition-colors ${
                      exists
                        ? 'text-[#FF9F1C] hover:bg-[#1E2025]'
                        : 'text-[#3C414E] cursor-default'
                    }`}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* STEP 3: GUIDED HARDWARE TEST (Screenshots 6, 7, 13, 14, 17)       */}
      {/* ================================================================= */}
      {step === 'test' && selectedBrand && activeCandidate && (
        <div className="flex flex-col gap-6 items-center">
          {/* Instruction Card */}
          <div className="w-full bg-[#121316] border border-[#2E323B] rounded-2xl p-5 relative overflow-hidden">
            {/* Top-edge emitter flash */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-[#0D0E11]">
              {pulseCount > 0 && (
                <div
                  key={pulseCount}
                  className="ir-pulse-wave h-full w-full bg-[#FF9F1C]"
                />
              )}
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#E6E8EC]">
                  Point <span className="text-[#FF9F1C]">Top</span> of Phone at Device and Tap Button
                </h2>
                <p className="text-xs text-[#8C92A0] mt-1">
                  Ensure clear line of sight to the {selectedBrand.brand} infrared receiver sensor.
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleAutoTest}
                className={`h-9 px-3.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  autoTesting
                    ? 'bg-[#E63946] border-[#E63946] text-white'
                    : 'bg-[#1E2025] border-[#2E323B] hover:border-[#FF9F1C] text-[#FF9F1C]'
                }`}
              >
                {autoTesting ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{autoTesting ? 'Pause Auto-Test' : 'Auto-Test (1.5s)'}</span>
              </button>
            </div>
          </div>

          {/* Model Code Chips (Screenshot 13 & 14) */}
          <div className="w-full flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-[#8C92A0]">
              <span>Select Model Code</span>
              <span className="font-mono tabular-nums">
                Testing code set {candidateIdx + 1} / {selectedBrand.candidates.length}
              </span>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {selectedBrand.candidates.map((cand, i) => (
                <button
                  key={cand.profileId}
                  type="button"
                  onClick={() => {
                    stopAutoTest();
                    setCandidateIdx(i);
                    setHasTestedOnce(false);
                  }}
                  className={`px-4 py-2 rounded-xl border text-xs font-mono font-medium whitespace-nowrap shrink-0 transition-colors ${
                    i === candidateIdx
                      ? 'bg-[#FF9F1C] border-[#FF9F1C] text-[#121316] font-semibold'
                      : 'bg-[#121316] border-[#2E323B] text-[#A3A9B5] hover:text-[#E6E8EC]'
                  }`}
                >
                  {cand.modelCode}
                </button>
              ))}
            </div>
          </div>

          {/* Big Centered Tactile Hardware Test Stage */}
          <div className="w-full bg-[#121316] border border-[#2E323B] rounded-3xl py-10 px-6 flex flex-col items-center gap-6">
            {/* Switch between Power and Volume+ test */}
            <div className="flex items-center gap-1 p-1 bg-[#0D0E11] border border-[#2E323B] rounded-lg">
              <button
                type="button"
                onClick={() => setTestAction('power')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  testAction === 'power'
                    ? 'bg-[#1E2025] text-[#FF9F1C]'
                    : 'text-[#8C92A0] hover:text-[#E6E8EC]'
                }`}
              >
                Power Key
              </button>
              <button
                type="button"
                onClick={() => setTestAction('volume')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  testAction === 'volume'
                    ? 'bg-[#1E2025] text-[#FF9F1C]'
                    : 'text-[#8C92A0] hover:text-[#E6E8EC]'
                }`}
              >
                Volume + Key
              </button>
            </div>

            <div className="flex items-center justify-center gap-8 sm:gap-14">
              <button
                type="button"
                disabled={selectedBrand.candidates.length <= 1}
                onClick={() => {
                  stopAutoTest();
                  setCandidateIdx(
                    (prev) =>
                      (prev - 1 + selectedBrand.candidates.length) %
                      selectedBrand.candidates.length
                  );
                }}
                aria-label="Previous code set"
                className="w-12 h-12 rounded-full bg-[#1A1C22] border border-[#2E323B] hover:border-[#FF9F1C] disabled:opacity-30 flex items-center justify-center text-[#E6E8EC] transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              {/* Giant Tactile Circle Trigger */}
              <div className="recessed-well p-3 rounded-full">
                <button
                  type="button"
                  onClick={() => fireTestPulse(activeCandidate, testAction)}
                  aria-label={`Test ${testAction} signal`}
                  className={`w-32 h-32 rounded-full flex flex-col items-center justify-center gap-1.5 transition-all ${
                    testAction === 'power'
                      ? hasTestedOnce
                        ? 'elastomer-key elastomer-key-emerald text-white'
                        : 'elastomer-key elastomer-key-red text-white'
                      : 'elastomer-key elastomer-key-amber text-[#121316]'
                  }`}
                >
                  {testAction === 'power' ? (
                    <Power className="w-11 h-11 stroke-[2.2]" />
                  ) : (
                    <Volume2 className="w-11 h-11 stroke-[2.2]" />
                  )}
                </button>
              </div>

              <button
                type="button"
                disabled={selectedBrand.candidates.length <= 1}
                onClick={() => {
                  stopAutoTest();
                  setCandidateIdx((prev) => (prev + 1) % selectedBrand.candidates.length);
                }}
                aria-label="Next code set"
                className="w-12 h-12 rounded-full bg-[#1A1C22] border border-[#2E323B] hover:border-[#FF9F1C] disabled:opacity-30 flex items-center justify-center text-[#E6E8EC] transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="text-center">
              <div className="text-sm font-medium text-[#E6E8EC]">
                {hasTestedOnce ? 'Does Device Respond?' : 'Tap the button above to test'}
              </div>
              <div className="text-xs font-mono tabular-nums text-[#8C92A0] mt-1">
                {activeCandidate.protocol} · {formatFrequency(activeCandidate.carrierHz)} · 0x
                {testAction === 'power' ? activeCandidate.powerHex : activeCandidate.volUpHex}
              </div>
            </div>

            {/* Clean No / Yes Confirmation Row (Screenshots 2 & 13) */}
            <div className="w-full max-w-sm grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={handleDoesNotRespond}
                className="h-12 rounded-xl bg-[#1E2025] border border-[#2E323B] hover:border-[#E63946] text-sm font-semibold text-[#E6E8EC] flex items-center justify-center gap-2 transition-colors"
              >
                <X className="w-4 h-4 text-[#E63946]" />
                <span>No, Try Next</span>
              </button>
              <button
                type="button"
                onClick={handleOpenNameModal}
                className="h-12 rounded-xl bg-[#FF9F1C] hover:bg-[#FFB144] text-sm font-semibold text-[#121316] flex items-center justify-center gap-2 transition-colors"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>Yes, Save</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* WI-FI / SMART TV DISCOVERY STEP (mDNS / SSDP + Manual IP)         */}
      {/* ================================================================= */}
      {step === 'wifi' && (
        <div className="flex flex-col gap-6">
          <section className="bg-[#121316] border border-[#2E323B] rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#E6E8EC]">Discovered on Local Wi-Fi</h2>
                <p className="text-xs text-[#8C92A0] mt-0.5">
                  mDNS &amp; SSDP/UPnP scan results on subnet 192.168.1.0/24
                </p>
              </div>
              <button
                type="button"
                onClick={handleScanLan}
                disabled={scanningLan}
                className="h-9 px-3.5 rounded-lg bg-[#1E2025] border border-[#2E323B] hover:border-[#FF9F1C] text-xs font-semibold text-[#E6E8EC] flex items-center gap-2"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#FF9F1C] ${scanningLan ? 'animate-spin' : ''}`} />
                <span>{scanningLan ? 'Scanning...' : 'Rescan'}</span>
              </button>
            </div>

            <div className="divide-y divide-[#2E323B]/70 border border-[#2E323B] rounded-xl overflow-hidden">
              {lanDevices.length === 0 ? (
                <div className="p-8 text-center text-xs font-mono text-[#8C92A0]">
                  Broadcasting SSDP M-SEARCH (239.255.255.250:1900)...
                </div>
              ) : (
                lanDevices.map((dev) => (
                  <div
                    key={dev.id}
                    className="px-4 py-3.5 bg-[#121316] hover:bg-[#181A20] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#E6E8EC] truncate">{dev.name}</div>
                      <div className="text-xs font-mono tabular-nums text-[#8C92A0] mt-0.5">
                        {dev.ipAddress}:{dev.port} · {dev.wifiProtocol} · {dev.discoveryMethod}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveWifiRemote({
                          name: dev.name,
                          brand: dev.brand,
                          deviceType: dev.deviceType,
                          ipAddress: dev.ipAddress,
                          port: dev.port,
                          wifiProtocol: dev.wifiProtocol,
                          room: 'Living Room',
                        })
                      }
                      className="h-9 px-3.5 rounded-lg bg-[#FF9F1C] text-[#121316] text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      Pair Device
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Manual IP Fallback */}
          <section className="bg-[#121316] border border-[#2E323B] rounded-2xl p-5">
            <h2 className="text-base font-semibold text-[#E6E8EC]">Manual IP Address</h2>
            <p className="text-xs text-[#8C92A0] mt-0.5 mb-4">
              Enter a static LAN IP address if your TV or box is on another VLAN.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!manualIp.trim()) return;
                onSaveWifiRemote({
                  name: manualName.trim() || `${manualProto} (${manualIp.trim()})`,
                  brand: manualProto.split(' ')[0],
                  deviceType: 'TV',
                  ipAddress: manualIp.trim(),
                  port: manualPort || 8060,
                  wifiProtocol: manualProto,
                  room: 'Living Room',
                });
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              <input
                type="text"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="Device Name (e.g. Living Room Roku)"
                className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-sm text-[#E6E8EC] outline-none"
              />
              <select
                value={manualProto}
                onChange={(e) =>
                  setManualProto(e.target.value as NonNullable<RemoteProfile['wifiProtocol']>)
                }
                className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-sm text-[#E6E8EC] outline-none"
              >
                <option value="Android TV">Android TV</option>
                <option value="Roku ECP">Roku ECP</option>
                <option value="Samsung WS">Samsung WS</option>
                <option value="LG WebOS">LG WebOS</option>
                <option value="UPnP/DLNA">UPnP/DLNA</option>
              </select>
              <input
                type="text"
                value={manualIp}
                onChange={(e) => setManualIp(e.target.value)}
                placeholder="192.168.1.120"
                className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-sm font-mono tabular-nums text-[#E6E8EC] outline-none"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  value={manualPort}
                  onChange={(e) => setManualPort(Number(e.target.value) || 8060)}
                  placeholder="8060"
                  className="w-24 h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-sm font-mono tabular-nums text-[#E6E8EC] outline-none"
                />
                <button
                  type="submit"
                  className="flex-1 h-10 rounded-xl bg-[#FF9F1C] hover:bg-[#FFB144] text-[#121316] text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add IP Remote</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* NAME YOUR DEVICE MODAL (Screenshot 17)                            */}
      {/* ================================================================= */}
      {nameModalOpen && selectedBrand && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#121316] border border-[#2E323B] rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-[#E6E8EC]">
                Name Your {selectedType}
              </h2>
              <button
                type="button"
                onClick={() => setNameModalOpen(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-[#1E2025] flex items-center justify-center text-[#8C92A0] hover:text-[#E6E8EC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmSave} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#8C92A0]">Remote Name</span>
                <input
                  type="text"
                  value={customDeviceName}
                  onChange={(e) => setCustomDeviceName(e.target.value)}
                  placeholder={`e.g. Living Room ${selectedType}`}
                  className="h-11 px-3.5 rounded-xl bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-sm text-[#E6E8EC] outline-none"
                />
              </label>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-[#8C92A0]">Quick room suggestions</span>
                <div className="flex flex-wrap gap-2">
                  {ROOM_SUGGESTIONS.map((room) => (
                    <button
                      key={room}
                      type="button"
                      onClick={() => {
                        setSelectedRoom(room);
                        setCustomDeviceName(`${room} ${selectedBrand.brand}`);
                      }}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                        selectedRoom === room
                          ? 'bg-[#1E2025] border-[#FF9F1C] text-[#FF9F1C]'
                          : 'bg-[#0D0E11] border-[#2E323B] text-[#A3A9B5] hover:text-[#E6E8EC]'
                      }`}
                    >
                      {room}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setNameModalOpen(false)}
                  className="h-11 rounded-xl bg-[#1E2025] border border-[#2E323B] text-sm font-medium text-[#A3A9B5] hover:text-[#E6E8EC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-11 rounded-xl bg-[#FF9F1C] hover:bg-[#FFB144] text-sm font-semibold text-[#121316]"
                >
                  Save Remote
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
