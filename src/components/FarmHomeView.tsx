import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpCircle,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Coins,
  Compass,
  History,
  Package,
  Play,
  ShoppingBag,
  Store,
  Trophy,
  User,
  Warehouse,
  Wheat,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { FARM_ASSETS, HOUSING_CATALOG } from '../economy/config';
import { formatDuration } from '../economy/engine';
import { HousingType, TabId, TransactionType } from '../types/game';
import { FarmDecorationProp, FarmSignPlaque } from './FarmerVisuals';
import { GameImage } from './GameImage';
import { HOUSING_THEME, WarmWindowLights } from './farmTheme';

export const FarmHomeView: React.FC = () => {
  const {
    state,
    metrics,
    setActiveTab,
    unlockedAchievementCount,
    totalAchievementCount,
    claimableQuestCount,
    starterSteps,
    showStarterGuide,
    claimStarterReward,
    dismissStarter,
    farmerProgress,
    equippedTitle,
    equippedSign,
    equippedDecoration,
    themeMode,
  } = useGame();

  const primaryHeroAction = (() => {
    if (metrics.totalAnimals === 0) {
      return { label: 'Hayvan Pazarına Git', tab: TabId.MARKET };
    }
    if (metrics.pauseReason === 'no_feed') {
      return { label: 'Yem Ambarına Git', tab: TabId.FEED };
    }
    if (metrics.pauseReason === 'warehouse_full') {
      return { label: 'Ambarı Boşalt / Sat', tab: TabId.WAREHOUSE };
    }
    if (metrics.warehouseUsed > 0) {
      return { label: `Üretim Ambarı (${metrics.warehouseUsed})`, tab: TabId.WAREHOUSE };
    }
    return { label: 'Kümes ve Ahırı Gör', tab: TabId.HOUSING };
  })();

  const formatTime = (timestamp: number) =>
    new Date(timestamp).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  const feedFillPct =
    metrics.feedCapacity > 0
      ? Math.min(100, Math.round((metrics.usableFeedStock / metrics.feedCapacity) * 100))
      : 0;
  const warehouseFillPct =
    metrics.warehouseCapacity > 0
      ? Math.min(100, Math.round((metrics.warehouseUsed / metrics.warehouseCapacity) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Scenic Hero Farm Panorama */}
      <section className="relative rounded-3xl overflow-hidden border-2 border-[#C8D7BD] bg-[#243827] shadow-[0_6px_0_0_#D5DFCA]">
        <div className="relative aspect-[16/10] sm:aspect-[21/9] w-full">
          <GameImage
            src={FARM_ASSETS.heroPanorama}
            alt="Bereket Çiftliği genel görünümü"
            className="w-full h-full"
            fallbackLabel="Bereket Çiftliği"
          />

          {/* Subtle animated clouds in Day mode or subtle moonlight + warm windows in Night mode */}
          {themeMode === 'night' ? (
            <WarmWindowLights active />
          ) : (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-3 flex justify-between px-6 sm:px-12 opacity-60 animate-farm-cloud"
            >
              <svg viewBox="0 0 120 44" className="w-24 sm:w-32 h-auto">
                <path
                  d="M20 34 Q10 34 10 25 Q10 17 18 16 Q22 6 35 6 Q48 6 53 15 Q63 14 67 22 Q74 23 74 30 Q74 34 66 34 Z"
                  fill="#FFFFFF"
                  opacity="0.75"
                />
              </svg>
              <svg viewBox="0 0 120 44" className="w-20 sm:w-28 h-auto hidden sm:block">
                <path
                  d="M28 34 Q18 34 18 26 Q18 19 26 18 Q31 9 43 9 Q55 9 60 17 Q70 17 74 24 Q80 25 80 30 Q80 34 72 34 Z"
                  fill="#FFFDF5"
                  opacity="0.65"
                />
              </svg>
            </div>
          )}

          <div
            aria-hidden="true"
            className={`absolute inset-0 bg-gradient-to-t ${
              themeMode === 'night'
                ? 'from-[#0B1124]/92 via-[#121A34]/45 to-transparent'
                : 'from-[#132015]/90 via-[#18291B]/40 to-transparent'
            }`}
          />

          {/* Equipped Farm Sign & Courtyard Decoration */}
          <div className="pointer-events-none absolute top-3.5 left-4 right-4 sm:top-4 sm:left-6 sm:right-6 flex items-start justify-between gap-2">
            <FarmSignPlaque
              signId={equippedSign?.id ?? 'sign_default'}
              titleName={equippedTitle?.name}
              themeMode={themeMode}
            />
            <FarmDecorationProp
              decorationId={equippedDecoration?.id ?? null}
              themeMode={themeMode}
            />
          </div>

          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-xs font-semibold text-[#FCE8A6] tracking-wide">
                Oyun İçi Sanal Ekonomi · Gerçek Para İçermez
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white leading-tight [text-wrap:balance] drop-shadow-xs">
                Çiftliğini Kur, Üret ve Şarküteride İşle
              </h1>
              <p className="mt-1.5 text-sm text-white/90 leading-relaxed">
                {metrics.totalAnimals === 0
                  ? 'Kümes, ağıl, arılık ve ahır bölümleriyle çiftliğini büyütmeye Hayvan Pazarından başla.'
                  : metrics.isProducing
                    ? `${metrics.totalAnimals} hayvan aktif üretimde. Saatte tahmini +${metrics.netGoldPerHour} altın net verim sağlanıyor.`
                    : metrics.pauseReason === 'no_feed'
                      ? state.feedPreference === 'standard' && state.premiumFeedStock > 0
                        ? 'Normal Yem tükendiği için üretim durdu. Normal Yem alın veya Kaliteli Yeme geçin.'
                        : 'Yem Ambarı boşaldığı için üretim durdu. Yem alarak üretimi devam ettir.'
                      : 'Üretim Ambarı dolu. Ürünleri satarak veya Şarküteride işleyerek yer aç.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab(primaryHeroAction.tab)}
              className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#1F7A4C] hover:bg-[#19633D] border border-[#2F9E66] shadow-[0_3px_0_0_#134E30] active:translate-y-[1px] active:shadow-[0_1px_0_0_#134E30] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
            >
              <span>{primaryHeroAction.label}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 4 Tactile Game Resource HUD Cards */}
      <section aria-label="Çiftlik özeti" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setActiveTab(TabId.WAREHOUSE)}
          className="text-left bg-[#FFFDF8] rounded-2xl border border-[#E5D3A7] shadow-[0_3px_0_0_#E6D9B8] p-4 hover:border-[#D4B36A] active:translate-y-[1px] transition-all"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#6F5829]">
            <span>Oyun Altını</span>
            <span className="w-7 h-7 rounded-xl bg-[#FEF3C7] border border-[#F2D58B] flex items-center justify-center shrink-0">
              <Coins className="w-4 h-4 text-[#B77204]" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#1B2A1E] tabular-nums">
            {state.gold.toLocaleString('tr-TR')}
          </p>
          <p className="mt-1 text-xs text-[#6B6352] tabular-nums">
            Toplam kazanç: {state.totalGoldEarned.toLocaleString('tr-TR')}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab(TabId.HOUSING)}
          className="text-left bg-[#FAFDF9] rounded-2xl border border-[#C9DEC9] shadow-[0_3px_0_0_#D2E2D2] p-4 hover:border-[#9EC6A2] active:translate-y-[1px] transition-all"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#3C5C43]">
            <span>Toplam Hayvan</span>
            <span className="w-7 h-7 rounded-xl bg-[#E1F2E7] border border-[#B8DFC6] flex items-center justify-center shrink-0">
              <Warehouse className="w-4 h-4 text-[#1F7A4C]" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#1B2A1E] tabular-nums">
            {metrics.totalAnimals}
          </p>
          <p className="mt-1 text-xs text-[#4C6651] tabular-nums">
            {metrics.isProducing ? `Net +${metrics.netGoldPerHour} altın/sa` : 'Kümes, ağıl, arılık, ahır'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab(TabId.FEED)}
          className="text-left bg-[#FFFDF8] rounded-2xl border border-[#E6D4B5] shadow-[0_3px_0_0_#E5D7BF] p-4 hover:border-[#D6B47B] active:translate-y-[1px] transition-all"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#6F532A]">
            <span className="truncate pr-1">
              {state.feedPreference === 'premium' ? 'Yem Ambarı · Kaliteli' : 'Yem Ambarı · Normal'}
            </span>
            <span className="w-7 h-7 rounded-xl bg-[#FDEFD9] border border-[#EED09D] flex items-center justify-center shrink-0">
              <Wheat className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#1B2A1E] tabular-nums">
            {metrics.usableFeedStock.toFixed(1)}
            <span className="text-xs font-normal text-[#6B6352]"> / {metrics.feedCapacity}</span>
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#EFE7D6] overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width] duration-200 ${
                metrics.pauseReason === 'no_feed' ? 'bg-[#DC2626]' : 'bg-[#D97706]'
              }`}
              style={{ width: `${feedFillPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-[#6B5A42] tabular-nums truncate">
            {metrics.totalAnimals > 0
              ? metrics.pauseReason !== 'no_feed'
                ? state.feedPreference === 'premium'
                  ? `${metrics.activeFeedType === 'premium' ? 'Kaliteli · ' : 'Normal (yedek) · '}${formatDuration(metrics.estimatedFeedSecondsLeft)}`
                  : state.premiumFeedStock > 0
                    ? `Normal · ${formatDuration(metrics.estimatedFeedSecondsLeft)} (+${state.premiumFeedStock.toFixed(1)} Kaliteli)`
                    : `Normal · ${formatDuration(metrics.estimatedFeedSecondsLeft)}`
                : state.feedPreference === 'standard' && state.premiumFeedStock > 0
                  ? `Normal tükendi (${state.premiumFeedStock.toFixed(1)} Kaliteli)`
                  : 'Yem tükendi'
              : state.feedPreference === 'standard' && state.premiumFeedStock > 0
                ? `Normal (+${state.premiumFeedStock.toFixed(1)} Kaliteli)`
                : 'Birim hazır yem'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab(TabId.WAREHOUSE)}
          className="text-left bg-[#FAFDF9] rounded-2xl border border-[#CBDCC9] shadow-[0_3px_0_0_#D5E1D4] p-4 hover:border-[#9CC39A] active:translate-y-[1px] transition-all"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#3C5C43]">
            <span>Üretim Ambarı</span>
            <span className="w-7 h-7 rounded-xl bg-[#E1F2E7] border border-[#B8DFC6] flex items-center justify-center shrink-0">
              <Package className="w-4 h-4 text-[#1F7A4C]" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#1B2A1E] tabular-nums">
            {metrics.warehouseUsed}
            <span className="text-xs font-normal text-[#5A6B5C]"> / {metrics.warehouseCapacity}</span>
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#E3ECE2] overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width] duration-200 ${
                warehouseFillPct >= 95 ? 'bg-[#B42318]' : 'bg-[#1F7A4C]'
              }`}
              style={{ width: `${warehouseFillPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-[#4C6651] tabular-nums">
            Değer: {metrics.warehouseTotalValueGold.toLocaleString('tr-TR')} Altın
          </p>
        </button>
      </section>

      {/* First 30 Minutes Guided Starter Milestones (New Players Only) */}
      {showStarterGuide && (
        <section
          aria-label="İlk 30 Dakika Başlangıç Rehberi"
          className="bg-[#FFFDF8] rounded-3xl border border-[#D7E0CB] shadow-[0_4px_0_0_#DCE4D2] p-5 sm:p-6 space-y-4"
        >
          {(() => {
            const claimedCount = starterSteps.filter((s) => s.claimed).length;
            const allClaimed = claimedCount === starterSteps.length;
            const fastRemaining = state.starter?.fastCyclesRemaining ?? 0;
            const fastActive = state.starter?.fastBoostActivated && fastRemaining > 0;
            const nextOpenStepId = starterSteps.find((s) => !s.claimed)?.definition.id ?? null;

            return (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E8EEE1]">
                  <div className="flex items-start gap-3">
                    <span className="w-9 h-9 rounded-xl bg-[#E1F2E7] border border-[#B8DFC6] text-[#1F7A4C] flex items-center justify-center shrink-0">
                      <Compass className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
                        İlk 30 Dakika Başlangıç Rehberi
                      </h2>
                      <p className="text-xs text-[#5A6B5C]">
                        {!state.starter?.fastBoostActivated
                          ? 'İlk tavuklarını aldığında ilk 5 kümes hasadı 3 dakikalık hızlı başlangıç süresiyle çalışır.'
                          : fastActive
                            ? `Hızlı İlk Hasat Aktif · Kalan ${fastRemaining} kümes döngüsü (3 dk/döngü), ardından normal süreye geçer.`
                            : 'Adımları tamamlayarak ek altın ve Çiftçi XP kazan.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-start sm:self-auto shrink-0">
                    <span className="font-mono text-xs font-bold text-[#1F7A4C] tabular-nums">
                      {claimedCount}/{starterSteps.length} Tamamlandı
                    </span>
                    {allClaimed && (
                      <button
                        type="button"
                        onClick={dismissStarter}
                        className="min-h-[36px] px-3 py-1 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#4F6151] whitespace-nowrap"
                      >
                        Rehberi Gizle
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {starterSteps.map((step) => {
                    const { definition } = step;
                    const canClaim = step.completed && !step.claimed;
                    const isCurrent = definition.id === nextOpenStepId && !canClaim;

                    return (
                      <div
                        key={definition.id}
                        className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
                          step.claimed
                            ? 'bg-[#F8FCF9] border-[#B8DFC6] opacity-85'
                            : canClaim
                              ? 'bg-[#FEF9E3] border-[#EED083]'
                              : isCurrent
                                ? 'bg-[#FAFDF9] border-[#9FD3B1]'
                                : 'bg-white border-[#E4EBDA]'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-mono font-bold text-[#5A6B5C] tabular-nums">
                              0{definition.order} · {step.progress}/{step.target}{' '}
                              {definition.unitLabel}
                            </span>
                            {step.claimed ? (
                              <span className="inline-flex items-center gap-1 font-bold text-[#1F7A4C]">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Alındı</span>
                              </span>
                            ) : (
                              <span className="font-mono font-semibold text-[#8A5600] tabular-nums">
                                +{definition.rewardGold} Altın · +{definition.rewardXp} XP
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-sm font-bold text-[#1B2A1E]">
                            {definition.title}
                          </h3>
                          <p className="text-xs text-[#5A6B5C] leading-snug">
                            {definition.description}
                          </p>
                        </div>

                        {!step.claimed && (
                          <div className="pt-1">
                            {canClaim ? (
                              <button
                                type="button"
                                onClick={() => claimStarterReward(definition.id)}
                                className="min-h-[38px] w-full px-3 py-1.5 rounded-xl bg-[#1F7A4C] hover:bg-[#19633D] shadow-[0_2px_0_0_#134E30] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                              >
                                <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Ödülü Al (+{definition.rewardGold} Altın)</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setActiveTab(definition.targetTab)}
                                className="min-h-[38px] w-full px-3 py-1.5 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#1B2A1E] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                              >
                                <span>{definition.actionLabel}</span>
                                <ArrowRight className="w-3.5 h-3.5 text-[#1F7A4C]" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            );
          })()}
        </section>
      )}

      {/* Main Split: Visual Farm Courtyard & Quick Yards + Farm Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-[#FFFDF8] rounded-3xl border border-[#D7E0CB] shadow-[0_4px_0_0_#DCE4D2] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
                Çiftlik Yerleşkesi ve Üretim Durumu
              </h2>
              <p className="text-xs text-[#5A6B5C]">
                Binalara dokunarak hayvanları ve üretimi yönet
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${
                metrics.isProducing
                  ? 'text-[#1F7A4C]'
                  : metrics.pauseReason === 'no_feed' || metrics.pauseReason === 'warehouse_full'
                    ? 'text-[#B42318]'
                    : 'text-[#5A6B5C]'
              }`}
            >
              {metrics.isProducing ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  Aktif Üretim
                </>
              ) : metrics.pauseReason === 'no_feed' ? (
                <>
                  <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  Yem Bitti
                </>
              ) : metrics.pauseReason === 'warehouse_full' ? (
                <>
                  <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  Ambar Dolu
                </>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  Hayvan Yok
                </>
              )}
            </span>
          </div>

          {/* 4 Illustrated Distinct Farm Buildings */}
          <div className="grid grid-cols-2 gap-3.5">
            {Object.values(HousingType).map((hType) => {
              const def = HOUSING_CATALOG[hType];
              const theme = HOUSING_THEME[hType];
              const usage = metrics.housingUsage[hType];
              const pct = usage.capacity > 0 ? Math.round((usage.used / usage.capacity) * 100) : 0;

              return (
                <button
                  key={hType}
                  type="button"
                  onClick={() => setActiveTab(TabId.HOUSING)}
                  className={`group text-left rounded-2xl overflow-hidden border ${theme.borderColor} ${theme.tintBg} shadow-[0_2px_0_0_rgba(33,52,32,0.08)] hover:shadow-[0_4px_0_0_rgba(33,52,32,0.12)] active:translate-y-[1px] transition-all`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <GameImage
                      src={theme.imageUrl}
                      alt={theme.imageAlt}
                      className="w-full h-full"
                      imgClassName="group-hover:scale-[1.03] transition-transform duration-200"
                      fallbackLabel={def.name}
                    />
                    <WarmWindowLights active={themeMode === 'night'} />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 px-3 py-2 flex items-end justify-between gap-2">
                      <span className="font-display text-sm sm:text-base font-bold text-white leading-none">
                        {def.name}
                      </span>
                      <span className="font-mono text-xs font-bold text-[#FEF3C7] tabular-nums">
                        {usage.used}/{usage.capacity}
                      </span>
                    </div>
                  </div>
                  <div className={`px-3 py-2.5 ${theme.headerBg}`}>
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#4F6151] mb-1.5">
                      <span className="truncate">{theme.label}</span>
                      <span
                        className="font-mono tabular-nums"
                        style={{ color: themeMode === 'night' ? '#FDE68A' : theme.accentColor }}
                      >
                        %{pct}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-black/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-[width] duration-200"
                        style={{
                          width: `${Math.min(100, pct)}%`,
                          backgroundColor: theme.barColor,
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* All Core Farm Sections Quick Access */}
          <div className="pt-3 border-t border-[#E8EEE1]">
            <p className="text-xs font-semibold text-[#5A6B5C] mb-3">Çiftlik Bölümleri</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab(TabId.MARKET)}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#1B2A1E] flex items-center gap-2 transition-colors shadow-[0_2px_0_0_#E3EAD9]"
              >
                <ShoppingBag className="w-4 h-4 text-[#1F7A4C] shrink-0" aria-hidden="true" />
                <span className="truncate">Hayvan Pazarı</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab(TabId.HOUSING)}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#1B2A1E] flex items-center gap-2 transition-colors shadow-[0_2px_0_0_#E3EAD9]"
              >
                <Warehouse className="w-4 h-4 text-[#1F7A4C] shrink-0" aria-hidden="true" />
                <span className="truncate">Kümes & Ahır</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab(TabId.FEED)}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#E5D5B5] bg-white hover:bg-[#FDF6E8] text-xs font-semibold text-[#1B2A1E] flex items-center gap-2 transition-colors shadow-[0_2px_0_0_#EAE0CA]"
              >
                <Wheat className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />
                <span className="truncate">Yem Ambarı</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab(TabId.WAREHOUSE)}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#1B2A1E] flex items-center gap-2 transition-colors shadow-[0_2px_0_0_#E3EAD9]"
              >
                <Package className="w-4 h-4 text-[#1F7A4C] shrink-0" aria-hidden="true" />
                <span className="truncate">Üretim Ambarı</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab(TabId.UPGRADES)}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#1B2A1E] flex items-center gap-2 transition-colors shadow-[0_2px_0_0_#E3EAD9]"
              >
                <ArrowUpCircle className="w-4 h-4 text-[#1F7A4C] shrink-0" aria-hidden="true" />
                <span className="truncate">Depo Geliştirme</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab(TabId.DELI)}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#E5D5B5] bg-white hover:bg-[#FDF6E8] text-xs font-semibold text-[#1B2A1E] flex items-center gap-2 transition-colors shadow-[0_2px_0_0_#EAE0CA]"
              >
                <Store className="w-4 h-4 text-[#C47F08] shrink-0" aria-hidden="true" />
                <span className="truncate">Şarküteri</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab(TabId.QUESTS)}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#1B2A1E] flex items-center justify-between gap-2 transition-colors shadow-[0_2px_0_0_#E3EAD9]"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <ClipboardList className="w-4 h-4 text-[#1F7A4C] shrink-0" aria-hidden="true" />
                  <span className="truncate">Günlük Görevler</span>
                </span>
                {claimableQuestCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#D97706] text-white text-[10px] font-mono font-bold inline-flex items-center justify-center shrink-0">
                    {claimableQuestCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab(TabId.ECONOMY)}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#1B2A1E] flex items-center gap-2 transition-colors shadow-[0_2px_0_0_#E3EAD9]"
              >
                <BarChart3 className="w-4 h-4 text-[#1F7A4C] shrink-0" aria-hidden="true" />
                <span className="truncate">Ekonomi Raporu</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab(TabId.ACHIEVEMENTS)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E5D3A7] bg-gradient-to-r from-[#FFFDF7] to-[#FEF7DF] hover:from-[#FEF9E6] hover:to-[#FDEEC3] text-xs font-semibold text-[#1B2A1E] flex items-center justify-between gap-2 transition-colors shadow-[0_2px_0_0_#E6D9B8]"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Trophy className="w-4 h-4 text-[#B77204] shrink-0" aria-hidden="true" />
                  <span className="truncate">Başarımlar</span>
                </span>
                <span className="font-mono text-[11px] font-bold text-[#8A5600] bg-[#FEF3C7] border border-[#F2D58B] px-2 py-0.5 rounded-lg tabular-nums shrink-0">
                  {unlockedAchievementCount}/{totalAchievementCount}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab(TabId.PROFILE)}
                className="col-span-2 sm:col-span-3 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C8DEC9] bg-[#EEF8F1] hover:bg-[#E1F2E7] text-xs font-semibold text-[#1B2A1E] flex items-center justify-between gap-2 transition-colors shadow-[0_2px_0_0_#D2E2D2]"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <User className="w-4 h-4 text-[#1F7A4C] shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    Çiftçi Profili · {equippedTitle?.name ?? 'Hevesli Çırak'}
                  </span>
                </span>
                <span className="font-mono text-[11px] font-bold text-[#1F7A4C] bg-[#FFFDF8] border border-[#9FD3B1] px-2 py-0.5 rounded-lg tabular-nums shrink-0">
                  Sv.{farmerProgress.level}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Recent Farm Ledger */}
        <section className="lg:col-span-5 bg-[#FFFDF8] rounded-3xl border border-[#D7E0CB] shadow-[0_4px_0_0_#DCE4D2] p-5 sm:p-6">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8EEE1]">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
                Çiftlik Defteri
              </h2>
              <p className="text-xs text-[#5A6B5C]">Son ticaret ve üretim kayıtları</p>
            </div>
            <span className="w-8 h-8 rounded-xl bg-[#EFF4EA] border border-[#D7E0CB] flex items-center justify-center">
              <History className="w-4 h-4 text-[#4C6651]" aria-hidden="true" />
            </span>
          </div>

          {state.history.length === 0 ? (
            <p className="mt-4 text-sm text-[#5A6B5C] leading-relaxed">
              Henüz işlem kaydı yok. Hayvan Pazarı, Yem Ambarı veya Şarküteride işlem yaptığında
              burada görünecek.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-[#EDF2E8]">
              {state.history.slice(0, 6).map((item) => (
                <li
                  key={item.id}
                  className="py-3 first:pt-2 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1B2A1E] truncate">{item.title}</p>
                    <p className="text-xs text-[#5A6B5C] truncate">
                      {item.detail} · {formatTime(item.timestamp)}
                    </p>
                  </div>
                  {item.type !== TransactionType.PRODUCTION &&
                    item.type !== TransactionType.CRAFT_DELI && (
                      <span
                        className={`font-mono text-xs font-bold tabular-nums whitespace-nowrap shrink-0 ${
                          item.goldDelta > 0 ? 'text-[#1F7A4C]' : 'text-[#B45309]'
                        }`}
                      >
                        {item.goldDelta > 0 ? `+${item.goldDelta}` : item.goldDelta} Altın
                      </span>
                    )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
