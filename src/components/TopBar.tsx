import { WorkspaceTab } from '../types/remote';
import { Plus } from 'lucide-react';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenAddWizard: () => void;
}

const NAV_ITEMS: { id: WorkspaceTab; label: string }[] = [
  { id: 'remotes', label: 'Remotes' },
  { id: 'finder', label: 'Code Finder' },
  { id: 'settings', label: 'Settings' },
  { id: 'blueprint', label: 'Blueprint' },
];

export function TopBar({ activeTab, onSelectTab, onOpenAddWizard }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-14 bg-[#121316]/95 backdrop-blur-md border-b border-[#2E323B]">
      <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('remotes')}
          className="text-base sm:text-lg font-bold tracking-tight text-[#E6E8EC] whitespace-nowrap shrink-0 hover:text-[#FF9F1C] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9F1C] rounded"
        >
          Monolith IR
        </button>

        {/* Zone 2: 4 clean single-line text navigation links */}
        <nav className="hidden sm:flex items-center gap-7" aria-label="Primary workspaces">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative h-14 flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:text-[#FF9F1C] ${
                  isActive ? 'text-[#E6E8EC]' : 'text-[#8C92A0] hover:text-[#E6E8EC]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#FF9F1C]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenAddWizard}
            className="px-4 py-2 text-xs font-semibold text-[#121316] bg-[#FF9F1C] hover:bg-[#FFB144] active:translate-y-px rounded-lg transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9F1C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#121316]"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Add Remote</span>
          </button>
        </div>
      </div>
    </header>
  );
}
