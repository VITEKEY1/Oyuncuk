import React from 'react';
import { BarChart3, ClipboardList, Trophy, User } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { TabId } from '../types/game';

export const ProgressSubNav: React.FC = () => {
  const { activeTab, setActiveTab, claimableQuestCount, farmerProgress } = useGame();

  const items = [
    {
      id: TabId.QUESTS,
      label: 'Günlük Görevler',
      icon: ClipboardList,
      badge: claimableQuestCount > 0 ? String(claimableQuestCount) : null,
      badgeTone: 'amber' as const,
    },
    {
      id: TabId.ECONOMY,
      label: 'Ekonomi',
      icon: BarChart3,
      badge: null,
      badgeTone: 'amber' as const,
    },
    {
      id: TabId.ACHIEVEMENTS,
      label: 'Başarımlar',
      icon: Trophy,
      badge: null,
      badgeTone: 'amber' as const,
    },
    {
      id: TabId.PROFILE,
      label: 'Çiftçi Profili',
      icon: User,
      badge: `Sv.${farmerProgress.level}`,
      badgeTone: 'emerald' as const,
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-[#E5ECD9] rounded-2xl border border-[#D2DEC5] shadow-inner">
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`relative min-h-[44px] px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
              active
                ? 'bg-[#FFFDF8] text-[#1F7A4C] font-semibold shadow-xs'
                : 'text-[#4F6151] hover:text-[#1B2A1E]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
            {item.badge !== null && (
              <span
                className={`min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-mono font-bold inline-flex items-center justify-center leading-none shrink-0 ${
                  item.badgeTone === 'emerald'
                    ? 'bg-[#1F7A4C] text-white'
                    : 'bg-[#D97706] text-white'
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
