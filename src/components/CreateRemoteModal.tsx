import { useState } from 'react';
import { X } from 'lucide-react';
import { DeviceType, IrProtocol, RemoteProfile, TransportMode } from '../types/remote';
import { ALL_DEVICE_TYPES } from '../data/brandDatabase';

interface CreateRemoteModalProps {
  existingRemote?: RemoteProfile | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    name: string;
    brand: string;
    room: string;
    deviceType: DeviceType;
    transport: TransportMode;
    protocol: IrProtocol;
    carrierHz: number;
    ipAddress?: string;
    port?: number;
    wifiProtocol?: RemoteProfile['wifiProtocol'];
  }) => void;
}

const PROTOCOLS: Exclude<IrProtocol, 'WIFI_CMD'>[] = [
  'NEC',
  'SAMSUNG32',
  'SONY',
  'RC5',
  'RC6',
  'PRONTO',
  'RAW',
];

export function CreateRemoteModal({ existingRemote, onClose, onSave }: CreateRemoteModalProps) {
  const [name, setName] = useState(existingRemote?.name ?? '');
  const [brand, setBrand] = useState(existingRemote?.brand ?? 'Samsung');
  const [room, setRoom] = useState(existingRemote?.room ?? 'Living Room');
  const [deviceType, setDeviceType] = useState<DeviceType>(existingRemote?.deviceType ?? 'TV');
  const [transport, setTransport] = useState<TransportMode>(existingRemote?.transport ?? 'IR');
  const [protocol, setProtocol] = useState<Exclude<IrProtocol, 'WIFI_CMD'>>(
    existingRemote?.buttons[0]?.protocol && existingRemote.buttons[0].protocol !== 'WIFI_CMD'
      ? existingRemote.buttons[0].protocol
      : 'NEC'
  );
  const [carrierHz, setCarrierHz] = useState<number>(existingRemote?.carrierHz || 38000);
  const [ipAddress, setIpAddress] = useState(existingRemote?.ipAddress ?? '192.168.1.100');
  const [port, setPort] = useState<number>(existingRemote?.port ?? 8060);
  const [wifiProtocol, setWifiProtocol] = useState<NonNullable<RemoteProfile['wifiProtocol']>>(
    existingRemote?.wifiProtocol ?? 'Roku ECP'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = name.trim() || `${brand.trim() || 'Custom'} ${deviceType}`;
    onSave({
      id: existingRemote?.id,
      name: finalName,
      brand: brand.trim() || 'Custom',
      room: room.trim() || 'General',
      deviceType,
      transport,
      protocol: transport === 'WIFI' ? 'WIFI_CMD' : protocol,
      carrierHz: transport === 'WIFI' ? 0 : carrierHz,
      ipAddress: transport === 'WIFI' ? ipAddress.trim() : undefined,
      port: transport === 'WIFI' ? port : undefined,
      wifiProtocol: transport === 'WIFI' ? wifiProtocol : undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="remote-modal-title"
    >
      <div className="w-full max-w-lg bg-[#121316] border border-[#2E323B] rounded-2xl overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-[#2E323B] flex items-center justify-between">
          <h2 id="remote-modal-title" className="text-base font-semibold text-[#E6E8EC]">
            {existingRemote ? 'Edit Remote Details' : 'Create Custom Remote'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#8C92A0] hover:text-[#E6E8EC] hover:bg-[#1E2025] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[#8C92A0]">Remote Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Living Room TV"
                className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-sm text-[#E6E8EC] outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[#8C92A0]">Room</span>
              <input
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="e.g. Living Room"
                className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-sm text-[#E6E8EC] outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[#8C92A0]">Brand</span>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-sm text-[#E6E8EC] outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[#8C92A0]">Device Type</span>
              <select
                value={deviceType}
                onChange={(e) => setDeviceType(e.target.value as DeviceType)}
                className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-sm text-[#E6E8EC] outline-none"
              >
                {ALL_DEVICE_TYPES.map((item) => (
                  <option key={item.type} value={item.type}>
                    {item.type}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-[#0D0E11] border border-[#2E323B] rounded-xl">
            <button
              type="button"
              onClick={() => setTransport('IR')}
              className={`h-8 text-xs font-semibold rounded-lg transition-colors ${
                transport === 'IR'
                  ? 'bg-[#1E2025] text-[#FF9F1C]'
                  : 'text-[#8C92A0] hover:text-[#E6E8EC]'
              }`}
            >
              Infrared (IR)
            </button>
            <button
              type="button"
              onClick={() => setTransport('WIFI')}
              className={`h-8 text-xs font-semibold rounded-lg transition-colors ${
                transport === 'WIFI'
                  ? 'bg-[#1E2025] text-[#FF9F1C]'
                  : 'text-[#8C92A0] hover:text-[#E6E8EC]'
              }`}
            >
              Wi-Fi / LAN
            </button>
          </div>

          {transport === 'IR' ? (
            <div className="grid grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#8C92A0]">IR Protocol</span>
                <select
                  value={protocol}
                  onChange={(e) => {
                    const p = e.target.value as Exclude<IrProtocol, 'WIFI_CMD'>;
                    setProtocol(p);
                    if (p === 'SONY') setCarrierHz(40000);
                    else if (p === 'RC5' || p === 'RC6') setCarrierHz(36000);
                    else setCarrierHz(38000);
                  }}
                  className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-sm text-[#E6E8EC] outline-none"
                >
                  {PROTOCOLS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#8C92A0]">Carrier Hz</span>
                <input
                  type="number"
                  step={1000}
                  value={carrierHz}
                  onChange={(e) => setCarrierHz(Number(e.target.value) || 38000)}
                  className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] focus:border-[#FF9F1C] text-sm font-mono tabular-nums text-[#E6E8EC] outline-none"
                />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              <input
                type="text"
                value={ipAddress}
                onChange={(e) => setIpAddress(e.target.value)}
                placeholder="192.168.1.42"
                className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] text-xs font-mono text-[#E6E8EC] outline-none"
              />
              <input
                type="number"
                value={port}
                onChange={(e) => setPort(Number(e.target.value) || 8060)}
                className="h-10 px-3 rounded-xl bg-[#0D0E11] border border-[#2E323B] text-xs font-mono text-[#E6E8EC] outline-none"
              />
              <select
                value={wifiProtocol}
                onChange={(e) =>
                  setWifiProtocol(e.target.value as NonNullable<RemoteProfile['wifiProtocol']>)
                }
                className="h-10 px-2.5 rounded-xl bg-[#0D0E11] border border-[#2E323B] text-xs text-[#E6E8EC] outline-none"
              >
                <option value="Roku ECP">Roku ECP</option>
                <option value="Android TV">Android TV</option>
                <option value="Samsung WS">Samsung WS</option>
                <option value="LG WebOS">LG WebOS</option>
                <option value="UPnP/DLNA">UPnP/DLNA</option>
              </select>
            </div>
          )}

          <div className="pt-3 border-t border-[#2E323B] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#A3A9B5] hover:text-[#E6E8EC] rounded-xl border border-[#2E323B] bg-[#1E2025]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-[#121316] bg-[#FF9F1C] hover:bg-[#FFB144] rounded-xl"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
