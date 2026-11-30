import React from 'react';
import { Home, Package, ShoppingBag, Store, Warehouse } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { TabId } from '../types/game';

interface NavTabItem {
  id: TabId;
  matchTabs: TabId[];
  label: string;
  icon: React.FC<{ className?: string }>;
}

const MOBILE_TABS: NavTabItem[] = [
  { id: TabId.HOME, matchTabs: [TabId.HOME], label: 'Çiftlik', icon: Home },
  { id: TabId.MARKET, matchTabs: [TabId.MARKET], label: 'Pazar', icon: ShoppingBag },
  { id: TabId.HOUSING, matchTabs: [TabId.HOUSING], label: 'Kümes/Ahır', icon: Warehouse },
  {
    id: TabId.WAREHOUSE,
    matchTabs: [TabId.FEED, TabId.WAREHOUSE, TabId.UPGRADES],
    label: 'Ambarlar',
    icon: Package,
  },
  { id: TabId.DELI, matchTabs: [TabId.DELI], label: 'Şarküteri', icon: Store },
];

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab, metrics } = useGame();

  return (
    <nav
      aria-label="Mobil gezinme çubuğu"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FCFBF6]/95 backdrop-blur-md border-t-2 border-[#D7E0CB] shadow-[0_-4px_16px_rgba(33,52,32,0.08)] pb-safe"
    >
      <div className="grid grid-cols-5 h-16">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.matchTabs.includes(activeTab);

          let badgeText: string | null = null;
          let isWarning = false;
          if (tab.id === TabId.WAREHOUSE) {
            if (metrics.totalAnimals > 0 && metrics.pauseReason === 'no_feed') {
              badgeText = '!';
              isWarning = true;
            } else if (metrics.warehouseUsed > 0) {
              badgeText = metrics.warehouseUsed > 99 ? '99+' : String(metrics.warehouseUsed);
            }
          } else if (tab.id === TabId.HOUSING && metrics.readyOffspringCount > 0) {
            badgeText = String(metrics.readyOffspringCount);
          }

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-h-[44px] px-1 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1F7A4C] ${
                isActive ? 'text-[#1F7A4C]' : 'text-[#5D6D5F] hover:text-[#1B2A1E]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-9 h-[3px] bg-[#1F7A4C] rounded-b-full"
                />
              )}

              <div
                className={`relative flex items-center justify-center w-10 h-7 rounded-xl transition-colors duration-150 ${
                  isActive ? 'bg-[#E2F3E9]' : ''
                }`}
              >
                <Icon className={`w-[20px] h-[20px] ${isActive ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
                {badgeText && (
                  <span
                    className={`absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-mono font-semibold flex items-center justify-center leading-none shadow-xs ${
                      isWarning ? 'bg-[#DC2626] text-white' : 'bg-[#D97706] text-white'
                    }`}
                  >
                    {badgeText}
                  </span>
                )}
              </div>

              <span
                className={`text-[11px] leading-tight mt-0.5 whitespace-nowrap truncate max-w-full ${
                  isActive ? 'font-bold' : 'font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
