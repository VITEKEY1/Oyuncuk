import React from 'react';
import { ClipboardList, Coins, Moon, RotateCcw, Sparkles, Sun, Volume2, VolumeX } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useGame } from '../context/GameContext';
import { TabId } from '../types/game';
import { FarmCrestEmblem } from './farmTheme';

interface TopBarProps {
  onOpenReset: () => void;
}

const DESKTOP_NAV: { id: TabId; label: string }[] = [
  { id: TabId.HOME, label: 'Çiftlik' },
  { id: TabId.MARKET, label: 'Pazar' },
  { id: TabId.HOUSING, label: 'Kümes & Ahır' },
  { id: TabId.FEED, label: 'Yem' },
  { id: TabId.WAREHOUSE, label: 'Ambar' },
  { id: TabId.UPGRADES, label: 'Geliştirme' },
  { id: TabId.DELI, label: 'Şarküteri' },
  { id: TabId.QUESTS, label: 'Görevler' },
  { id: TabId.ECONOMY, label: 'Ekonomi' },
  { id: TabId.ACHIEVEMENTS, label: 'Başarımlar' },
  { id: TabId.PROFILE, label: 'Profil' },
];

export const TopBar: React.FC<TopBarProps> = ({ onOpenReset }) => {
  const {
    state,
    activeTab,
    setActiveTab,
    toggleSound,
    themeMode,
    toggleTheme,
    claimableQuestCount,
    farmerProgress,
    equippedTitle,
    xpPopup,
  } = useGame();

  const isProgressTab =
    activeTab === TabId.QUESTS ||
    activeTab === TabId.ECONOMY ||
    activeTab === TabId.ACHIEVEMENTS ||
    activeTab === TabId.PROFILE;

  return (
    <header className="sticky top-0 z-30 bg-[#FCFBF6]/92 backdrop-blur-md border-b-2 border-[#D7E0CB] shadow-[0_2px_10px_rgba(33,52,32,0.06)] pt-safe">
      <div className="max-w-6xl mx-auto h-14 px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-3">
        {/* Zone 1: Brand Emblem + Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab(TabId.HOME)}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-[#1B2A1E] whitespace-nowrap shrink-0 min-h-[44px] flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F7A4C] rounded-md"
        >
          <FarmCrestEmblem className="w-7 h-7 shrink-0" />
          <span className="hidden xs:inline sm:inline">Bereket Çiftliği</span>
          <span className="xs:hidden sm:hidden">Bereket</span>
        </button>

        {/* Zone 2: Desktop Single-Line Navigation Links */}
        <nav
          className="hidden md:flex items-center gap-2 lg:gap-2.5 overflow-x-auto no-scrollbar"
          aria-label="Ana menü"
        >
          {DESKTOP_NAV.map((item) => {
            const isActive = activeTab === item.id;
            const showQuestDot = item.id === TabId.QUESTS && claimableQuestCount > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative py-2 text-xs lg:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F7A4C] rounded-sm inline-flex items-center gap-1 ${
                  isActive
                    ? 'text-[#1F7A4C] font-semibold'
                    : 'text-[#526354] hover:text-[#1B2A1E]'
                }`}
              >
                <span>{item.label}</span>
                {showQuestDot && (
                  <span className="min-w-[15px] h-[15px] px-1 rounded-full bg-[#D97706] text-white text-[9px] font-mono font-bold inline-flex items-center justify-center leading-none">
                    {claimableQuestCount}
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[1px] h-[3px] bg-[#1F7A4C] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Tactile Oyun Altını HUD + Utility Controls */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <div
            className="flex items-center gap-1.5 bg-gradient-to-b from-[#FFF7DA] to-[#FDE7A2] border border-[#DFAF3E] shadow-[0_2px_0_0_#CE9E30] px-2.5 sm:px-3 py-1.5 rounded-xl mr-0.5"
            aria-label={`Oyun Altını Bakiyesi: ${state.gold}`}
          >
            <Coins className="w-4 h-4 text-[#B77204] shrink-0" aria-hidden="true" />
            <span className="font-mono text-xs sm:text-sm font-bold text-[#6F4300] tabular-nums whitespace-nowrap">
              {state.gold.toLocaleString('tr-TR')}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab(TabId.QUESTS)}
            aria-label="Görevler, Ekonomi, Başarımlar ve Profil"
            title="Görevler, Ekonomi, Başarımlar ve Profil"
            className={`md:hidden relative min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-[#1F7A4C] ${
              isProgressTab
                ? 'bg-[#E2F3E9] text-[#1F7A4C]'
                : 'text-[#526354] hover:bg-[#EAEFE4]'
            }`}
          >
            <ClipboardList className="w-4 h-4" aria-hidden="true" />
            {claimableQuestCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[14px] h-3.5 px-0.5 rounded-full bg-[#D97706] text-white text-[9px] font-mono font-bold flex items-center justify-center leading-none">
                {claimableQuestCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={themeMode === 'night' ? 'Gündüz moduna geç' : 'Gece moduna geç'}
            title={themeMode === 'night' ? 'Gündüz moduna geç' : 'Gece moduna geç'}
            className="min-w-[38px] sm:min-w-[40px] min-h-[38px] sm:min-h-[40px] flex items-center justify-center rounded-xl text-[#526354] hover:text-[#1B2A1E] hover:bg-[#EAEFE4] transition-colors focus-visible:outline-2 focus-visible:outline-[#1F7A4C]"
          >
            {themeMode === 'night' ? (
              <Sun className="w-4 h-4 text-[#FCD34D]" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleSound}
            aria-label={state.soundEnabled ? 'Sesi kapat' : 'Sesi aç'}
            title={state.soundEnabled ? 'Sesi kapat' : 'Sesi aç'}
            className="min-w-[38px] sm:min-w-[40px] min-h-[38px] sm:min-h-[40px] flex items-center justify-center rounded-xl text-[#526354] hover:text-[#1B2A1E] hover:bg-[#EAEFE4] transition-colors focus-visible:outline-2 focus-visible:outline-[#1F7A4C]"
          >
            {state.soundEnabled ? (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenReset}
            aria-label="Oyunu sıfırla"
            title="Oyunu sıfırla"
            className="min-w-[38px] sm:min-w-[40px] min-h-[38px] sm:min-h-[40px] flex items-center justify-center rounded-xl text-[#526354] hover:text-[#B42318] hover:bg-[#FEE4E2]/70 transition-colors focus-visible:outline-2 focus-visible:outline-[#1F7A4C]"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Slim Farmer Level & XP Progress Strip */}
      <div className="border-t border-[#E4EBDA] bg-[#F5F8F0]">
        <div className="max-w-6xl mx-auto px-3 sm:px-5 h-7 flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab(TabId.PROFILE)}
            aria-label={`Çiftçi Profili — Seviye ${farmerProgress.level} (${farmerProgress.currentLevelXp} / ${farmerProgress.xpForNextLevel} XP)`}
            className="flex-1 min-w-0 flex items-center gap-2 sm:gap-3 text-left group focus-visible:outline-2 focus-visible:outline-[#1F7A4C] rounded-sm"
          >
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1F7A4C] whitespace-nowrap shrink-0 tabular-nums">
              <Sparkles className="w-3 h-3 text-[#C47F08] shrink-0" aria-hidden="true" />
              <span>
                Seviye {farmerProgress.level} — {farmerProgress.currentLevelXp.toLocaleString('tr-TR')} /{' '}
                {farmerProgress.xpForNextLevel.toLocaleString('tr-TR')} XP
              </span>
            </span>

            {equippedTitle && (
              <span className="hidden sm:inline text-[11px] font-medium text-[#5A6B5C] truncate">
                · {equippedTitle.name}
              </span>
            )}

            <div className="flex-1 min-w-[48px] max-w-xs h-1.5 rounded-full bg-[#E5ECD9] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1F7A4C] transition-[width] duration-300"
                style={{ width: `${farmerProgress.percent}%` }}
              />
            </div>
          </button>

          <div className="relative shrink-0 min-w-[54px] flex justify-end">
            <AnimatePresence>
              {xpPopup && (
                <motion.span
                  key={xpPopup.id}
                  initial={{ opacity: 0, y: 6, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.94 }}
                  transition={{ duration: 0.22 }}
                  className="font-mono text-[11px] font-bold text-[#1F7A4C] bg-[#E1F2E7] border border-[#9FD3B1] px-1.5 py-0.5 rounded-md tabular-nums whitespace-nowrap"
                >
                  +{xpPopup.amount} XP
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
};
