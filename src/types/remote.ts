export type DeviceType =
  | 'TV'
  | 'Set Top Box'
  | 'TV Box'
  | 'DVD'
  | 'Air Conditioner'
  | 'Projector'
  | 'Stereo Amplifier'
  | 'Electric Fan'
  | 'SLR Camera'
  | 'Lamp'
  | 'Air Cleaner'
  | 'Water Heater'
  | 'Electric Heater'
  | 'Robot Vacuum'
  | 'Motorized Curtains';

export type TransportMode = 'IR' | 'WIFI';

export type IrProtocol =
  | 'NEC'
  | 'SAMSUNG32'
  | 'SONY'
  | 'RC5'
  | 'RC6'
  | 'PRONTO'
  | 'RAW'
  | 'WIFI_CMD';

export type KeycapFinish = 'charcoal' | 'red' | 'amber' | 'slate' | 'cobalt' | 'teal' | 'emerald';

export type ButtonSection = 'top' | 'dpad' | 'rocker' | 'utility' | 'numpad' | 'grid' | 'custom';

export type WorkspaceTab = 'remotes' | 'finder' | 'settings' | 'blueprint';

export interface RemoteButton {
  id: string;
  label: string;
  subLabel?: string;
  icon?: string;
  finish: KeycapFinish;
  colSpan?: 1 | 2;
  protocol: IrProtocol;
  carrierHz: number;
  hexCode: string;
  role?:
    | 'power'
    | 'power_on'
    | 'power_off'
    | 'mute'
    | 'favorite'
    | 'input'
    | 'vol_up'
    | 'vol_down'
    | 'ch_up'
    | 'ch_down'
    | 'up'
    | 'down'
    | 'left'
    | 'right'
    | 'ok'
    | 'back'
    | 'info'
    | 'menu'
    | 'exit'
    | 'temp_up'
    | 'temp_down'
    | 'ac_mode'
    | 'ac_fan'
    | 'ac_swing'
    | 'standard';
  section: ButtonSection;
}

export interface AcState {
  power: boolean;
  temperature: number; // Celsius 16 - 30
  mode: 'COOL' | 'HEAT' | 'DRY' | 'FAN' | 'AUTO';
  fanLevel: 1 | 2 | 3; // 1=Low, 2=Med, 3=High
  fanAuto: boolean;
  swing: boolean;
  timerHours: number;
}

export interface RemoteProfile {
  id: string;
  name: string;
  brand: string;
  modelCode: string;
  room: string;
  deviceType: DeviceType;
  transport: TransportMode;
  ipAddress?: string;
  port?: number;
  wifiProtocol?: 'Android TV' | 'Roku ECP' | 'Samsung WS' | 'LG WebOS' | 'UPnP/DLNA';
  carrierHz: number;
  createdAt: number;
  order: number;
  acState?: AcState;
  buttons: RemoteButton[];
}

export interface EncodedIrSignal {
  protocol: IrProtocol;
  carrierHz: number;
  hexCode: string;
  patternMicros: number[];
  totalDurationMs: number;
  bitCount: number;
  addressHex?: string;
  commandHex?: string;
  error?: string;
}

export interface DecodedIrSignal {
  id: string;
  timestamp: number;
  source: 'USB-C Receiver' | '3.5mm Audio IR' | 'Built-in Sensor' | 'Manual Input';
  protocol: Exclude<IrProtocol, 'WIFI_CMD'>;
  carrierHz: number;
  addressHex: string;
  commandHex: string;
  fullHex: string;
  patternMicros: number[];
  totalDurationMs: number;
  confidence: number;
  sampleLabel?: string;
}

export interface TransmissionEvent {
  id: string;
  timestamp: number;
  remoteName: string;
  buttonLabel: string;
  transport: TransportMode;
  protocol: IrProtocol;
  carrierHz: number;
  hexCode: string;
  patternMicros: number[];
  totalDurationMs: number;
  ipAddress?: string;
  wifiPayload?: string;
}

export interface BrandCodeCandidate {
  profileId: string;
  modelCode: string;
  profileName: string;
  protocol: Exclude<IrProtocol, 'WIFI_CMD'>;
  carrierHz: number;
  powerHex: string;
  muteHex: string;
  volUpHex: string;
  volDownHex: string;
  chUpHex: string;
  chDownHex: string;
  okHex: string;
  menuHex: string;
  notes: string;
}

export interface BrandCatalogItem {
  id: string;
  brand: string;
  popular?: boolean;
  supportedTypes: DeviceType[];
  candidates: BrandCodeCandidate[];
}

export interface DiscoveredNetworkDevice {
  id: string;
  name: string;
  brand: string;
  deviceType: DeviceType;
  ipAddress: string;
  port: number;
  discoveryMethod: 'mDNS' | 'SSDP / UPnP';
  serviceType: string;
  wifiProtocol: 'Android TV' | 'Roku ECP' | 'Samsung WS' | 'LG WebOS' | 'UPnP/DLNA';
  macAddress: string;
  latencyMs: number;
}

export interface ExcludedIrCode {
  id: string;
  protocol: Exclude<IrProtocol, 'WIFI_CMD'>;
  addressHex: string;
  commandHex: string;
  fullHex: string;
  excludedAt: number;
}

export interface AppSettings {
  screenOrientation: 'Auto' | 'Portrait' | 'Landscape';
  transmitterType: 'Internal ConsumerIrManager' | 'USB-C IR Blaster' | '3.5mm Audio IR';
  hardwareRepeatMode: boolean;
  disableHoldSupport: boolean;
  softwareRepeatDelayMs: number;
  vibrationFeedbackMs: number;
  audioIrSilenceMs: number;
  clickSoundEnabled: boolean;
}
