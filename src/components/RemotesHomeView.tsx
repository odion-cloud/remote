import { useState } from 'react';
import { Power, Plus, MoreVertical, Copy, Trash2, Pencil, Wifi } from 'lucide-react';
import { RemoteProfile } from '../types/remote';
import { DeviceCategoryIcon } from './DeviceIcons';
import { formatFrequency } from '../engine/irEngine';

interface RemotesHomeViewProps {
  remotes: RemoteProfile[];
  onOpenRemote: (id: string) => void;
  onQuickPower: (remote: RemoteProfile) => void;
  onOpenAddWizard: () => void;
  onDuplicateRemote: (id: string) => void;
  onDeleteRemote: (id: string) => void;
  onRenameRemote: (remote: RemoteProfile) => void;
}

export function RemotesHomeView({
  remotes,
  onOpenRemote,
  onQuickPower,
  onOpenAddWizard,
  onDuplicateRemote,
  onDeleteRemote,
  onRenameRemote,
}: RemotesHomeViewProps) {
  const [selectedRoom, setSelectedRoom] = useState<string>('All');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const rooms = ['All', ...Array.from(new Set(remotes.map((r) => r.room)))];
  const visibleRemotes =
    selectedRoom === 'All' ? remotes : remotes.filter((r) => r.room === selectedRoom);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-7 pb-28 flex flex-col gap-6">
      {/* Clean Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#E6E8EC] tracking-tight">IR Remote</h1>
          <p className="text-sm text-[#8C92A0] mt-1 font-mono tabular-nums">
            {remotes.length} saved · Unlimited remotes &amp; custom keys
          </p>
        </div>

        {/* Room Filter Segmented Bar */}
        <div className="flex items-center gap-1 p-1 bg-[#121316] border border-[#2E323B] rounded-xl overflow-x-auto max-w-full">
          {rooms.map((room) => {
            const active = selectedRoom === room;
            return (
              <button
                key={room}
                type="button"
                onClick={() => setSelectedRoom(room)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#1E2025] text-[#FF9F1C]'
                    : 'text-[#8C92A0] hover:text-[#E6E8EC]'
                }`}
              >
                {room}
              </button>
            );
          })}
        </div>
      </div>

      {/* Spacious 2-col Mobile / 3-col Desktop Remote Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {visibleRemotes.map((remote) => (
          <div
            key={remote.id}
            className="relative bg-[#121316] border border-[#2E323B] hover:border-[#454B59] rounded-2xl p-5 flex flex-col justify-between min-h-[156px] transition-all group"
          >
            {/* Top Row: Device Icon + Quick Power Button */}
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => onOpenRemote(remote.id)}
                className="w-12 h-12 rounded-xl bg-[#1A1C21] border border-[#2E323B] group-hover:border-[#FF9F1C]/60 flex items-center justify-center text-[#A8B0BE] group-hover:text-[#FF9F1C] transition-colors"
                aria-label={`Open ${remote.name}`}
              >
                <DeviceCategoryIcon type={remote.deviceType} className="w-6 h-6" />
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickPower(remote);
                  }}
                  title={`Send Power to ${remote.name}`}
                  aria-label={`Power toggle ${remote.name}`}
                  className="elastomer-key w-10 h-10 rounded-full flex items-center justify-center text-[#E6E8EC] hover:text-[#E63946] hover:border-[#E63946]/70 transition-colors"
                >
                  <Power className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenMenuId((prev) => (prev === remote.id ? null : remote.id));
                  }}
                  aria-label={`Options for ${remote.name}`}
                  className="w-8 h-10 rounded-lg flex items-center justify-center text-[#6E7482] hover:text-[#E6E8EC] transition-colors"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Bottom Clickable Remote Identity */}
            <button
              type="button"
              onClick={() => onOpenRemote(remote.id)}
              className="mt-5 text-left focus-visible:outline-none"
            >
              <div className="text-base font-semibold text-[#E6E8EC] truncate group-hover:text-[#FF9F1C] transition-colors">
                {remote.name}
              </div>
              <div className="text-xs text-[#8C92A0] mt-1 flex items-center gap-1.5 truncate">
                {remote.transport === 'WIFI' && (
                  <Wifi className="w-3 h-3 text-[#FF9F1C] shrink-0" />
                )}
                <span className="truncate">
                  {remote.room} ·{' '}
                  {remote.transport === 'WIFI'
                    ? remote.ipAddress ?? 'LAN'
                    : formatFrequency(remote.carrierHz)}
                </span>
              </div>
            </button>

            {/* Context Action Popover */}
            {openMenuId === remote.id && (
              <div
                className="absolute right-4 top-16 z-20 w-40 bg-[#1B1D22] border border-[#3A3F4B] rounded-xl shadow-2xl py-1.5 flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    onRenameRemote(remote);
                  }}
                  className="px-3.5 py-2 text-xs text-left text-[#E6E8EC] hover:bg-[#262932] flex items-center gap-2"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#8C92A0]" />
                  <span>Edit Details</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    onDuplicateRemote(remote.id);
                  }}
                  className="px-3.5 py-2 text-xs text-left text-[#E6E8EC] hover:bg-[#262932] flex items-center gap-2"
                >
                  <Copy className="w-3.5 h-3.5 text-[#8C92A0]" />
                  <span>Duplicate</span>
                </button>
                <button
                  type="button"
                  disabled={remotes.length <= 1}
                  onClick={() => {
                    setOpenMenuId(null);
                    onDeleteRemote(remote.id);
                  }}
                  className="px-3.5 py-2 text-xs text-left text-[#E63946] hover:bg-[#E63946]/10 disabled:opacity-35 flex items-center gap-2"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        ))}

        {/* Clean Add Remote Card */}
        <button
          type="button"
          onClick={onOpenAddWizard}
          className="min-h-[156px] rounded-2xl border border-dashed border-[#2E323B] hover:border-[#FF9F1C] bg-[#121316]/50 hover:bg-[#16181D] p-5 flex flex-col items-center justify-center gap-2.5 text-[#8C92A0] hover:text-[#FF9F1C] transition-colors"
        >
          <span className="w-11 h-11 rounded-full bg-[#1E2025] border border-[#2E323B] flex items-center justify-center">
            <Plus className="w-5 h-5" />
          </span>
          <span className="text-sm font-semibold">Add New Remote</span>
        </button>
      </div>

      {/* Centered Floating Add Action Button (Mobile-style ergonomic anchor) */}
      <div className="fixed bottom-20 sm:bottom-8 left-1/2 -translate-x-1/2 z-20">
        <button
          type="button"
          onClick={onOpenAddWizard}
          aria-label="Add Remote Control"
          className="h-14 px-6 rounded-full bg-[#FF9F1C] hover:bg-[#FFB144] text-[#121316] font-semibold text-sm shadow-2xl shadow-black/70 flex items-center gap-2 active:scale-95 transition-all"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
          <span>Add Remote</span>
        </button>
      </div>
    </div>
  );
}
