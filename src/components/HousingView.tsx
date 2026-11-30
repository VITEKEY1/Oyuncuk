import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowUpCircle,
  ChevronDown,
  ChevronUp,
  Coins,
  HeartHandshake,
  Package,
  Play,
  ShoppingBag,
  Sparkles,
  Wheat,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import {
  ANIMAL_CATALOG,
  ANIMAL_LIST,
  HOUSING_CATALOG,
  PRODUCT_CATALOG,
  PROGRESSION_CONFIG,
  STARTER_CONFIG,
} from '../economy/config';
import {
  formatAnimalAge,
  formatCycleDuration,
  formatDuration,
  getAnimalLifeStage,
  getAnimalUpgradeCost,
  getBreedingCost,
  getBreedingDurationSeconds,
  getLifeStageLabel,
  getSpeciesEfficiency,
} from '../economy/engine';
import { getEffectiveAnimalCycleSeconds } from '../economy/starter';
import { AnimalId, HousingType, TabId } from '../types/game';
import { AnimalVisual } from './AnimalVisual';
import { GameImage } from './GameImage';
import { HOUSING_THEME, WarmWindowLights } from './farmTheme';

type HousingSectionMode = 'barns' | 'breeding';
type HousingFilter = 'all' | HousingType;

export const HousingView: React.FC = () => {
  const {
    state,
    metrics,
    themeMode,
    setActiveTab,
    upgradeAnimalInstance,
    startBreeding,
    collectOffspring,
  } = useGame();
  const [sectionMode, setSectionMode] = useState<HousingSectionMode>('barns');
  const [filter, setFilter] = useState<HousingFilter>('all');
  const [expandedSpecies, setExpandedSpecies] = useState<Record<string, boolean>>({});

  const housingTypes = filter === 'all' ? Object.values(HousingType) : [filter];
  const premiumShare = metrics.activeFeedType === 'premium' ? 1 : 0;

  const toggleExpanded = (id: AnimalId) => {
    setExpandedSpecies((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1B2A1E]">
            Kümes ve Hayvan Yönetimi
          </h1>
          <p className="mt-1 text-sm text-[#5A6B5C]">
            Hayvan seviyelerini yükselt, yaş döngülerini takip et ve yetişkin çiftlerden yavru yetiştir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab(TabId.UPGRADES)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D7E0CB] bg-[#FFFDF8] hover:bg-[#EFF5EB] text-sm font-medium text-[#1B2A1E] inline-flex items-center gap-1.5 whitespace-nowrap shadow-[0_2px_0_0_#DDE5D2]"
          >
            <ArrowUpCircle className="w-4 h-4 text-[#1F7A4C]" aria-hidden="true" />
            <span>Kapasite Artır</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab(TabId.MARKET)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1F7A4C] hover:bg-[#19633D] shadow-[0_3px_0_0_#134E30] active:translate-y-[1px] text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-all"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Hayvan Al</span>
          </button>
        </div>
      </div>

      {/* Primary Section Switch: Barınaklar | Yetiştiricilik */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-[#E5ECD9] rounded-2xl border border-[#D2DEC5] max-w-md shadow-inner">
        <button
          type="button"
          onClick={() => setSectionMode('barns')}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
            sectionMode === 'barns'
              ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
              : 'text-[#4F6151] hover:text-[#1B2A1E]'
          }`}
        >
          Barınaklar ({metrics.totalAnimals})
        </button>
        <button
          type="button"
          onClick={() => setSectionMode('breeding')}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap tabular-nums ${
            sectionMode === 'breeding'
              ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
              : 'text-[#4F6151] hover:text-[#1B2A1E]'
          }`}
        >
          Yetiştiricilik{metrics.readyOffspringCount > 0 ? ` (${metrics.readyOffspringCount} Hazır)` : ''}
        </button>
      </div>

      {/* Global Production Status Banner */}
      {metrics.totalAnimals > 0 && (
        <section
          className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_3px_0_0_#DCE4D2] ${
            metrics.isProducing
              ? 'bg-[#FAFDF9] border-[#C4DEC8]'
              : 'bg-[#FFF9F6] border-[#E8C5BA]'
          }`}
        >
          <div className="flex items-center gap-3">
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                metrics.isProducing
                  ? 'bg-[#E1F2E7] text-[#1F7A4C]'
                  : 'bg-[#FEECE8] text-[#B42318]'
              }`}
            >
              {metrics.isProducing ? (
                <Play className="w-5 h-5 fill-current" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-5 h-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="text-sm font-semibold text-[#1B2A1E]">
                {metrics.isProducing
                  ? `Aktif üretim (${metrics.feedPerHour} yem/sa · ${
                      metrics.activeFeedType === 'premium' ? 'Kaliteli Yem' : 'Normal Yem'
                    })`
                  : metrics.pauseReason === 'no_feed'
                    ? state.feedPreference === 'standard' && state.premiumFeedStock > 0
                      ? 'Normal Yem tükendiği için üretim duraklatıldı (Kaliteli Yem korunuyor).'
                      : 'Aktif yem stoğu tükendiği için üretim duraklatıldı.'
                    : 'Üretim Ambarı dolu olduğu için üretim duraklatıldı.'}
              </p>
              <p className="text-xs text-[#5A6B5C] tabular-nums">
                {state.feedPreference === 'standard'
                  ? state.feedStock <= 0 && state.premiumFeedStock > 0
                    ? `Normal Yem: 0.0 birim (Kaliteli Yem: ${state.premiumFeedStock.toFixed(1)} birim korunuyor)`
                    : `Normal Yem: ${state.feedStock.toFixed(1)} birim (Tahmini: ${formatDuration(metrics.estimatedFeedSecondsLeft)})`
                  : `Kullanılabilir Yem: ${metrics.usableFeedStock.toFixed(1)} birim (Tahmini: ${formatDuration(metrics.estimatedFeedSecondsLeft)})`}{' '}
                · Ambar: {metrics.warehouseUsed}/{metrics.warehouseCapacity}
                {(state.starter?.fastCyclesRemaining ?? 0) > 0 && state.starter?.enabled
                  ? ` · Hızlı Başlangıç: ${state.starter.fastCyclesRemaining}/${STARTER_CONFIG.fastCyclesCount} hak`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab(TabId.FEED)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#F6F8F3] text-xs font-semibold text-[#1B2A1E] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Wheat className="w-3.5 h-3.5 text-[#B45309]" aria-hidden="true" />
              <span>Yem Ambarı</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab(TabId.WAREHOUSE)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#F6F8F3] text-xs font-semibold text-[#1B2A1E] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Package className="w-3.5 h-3.5 text-[#1F7A4C]" aria-hidden="true" />
              <span>Üretim Ambarı</span>
            </button>
          </div>
        </section>
      )}

      {sectionMode === 'barns' ? (
        <>
          {/* Building Filter Tabs */}
          <div className="flex items-center gap-1 p-1 bg-[#E5ECD9] rounded-2xl border border-[#D2DEC5] overflow-x-auto">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                filter === 'all'
                  ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
                  : 'text-[#4F6151] hover:text-[#1B2A1E]'
              }`}
            >
              Tüm Bölümler ({metrics.totalAnimals})
            </button>
            {Object.values(HousingType).map((hType) => {
              const def = HOUSING_CATALOG[hType];
              const usage = metrics.housingUsage[hType];
              return (
                <button
                  key={hType}
                  type="button"
                  onClick={() => setFilter(hType)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors tabular-nums ${
                    filter === hType
                      ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
                      : 'text-[#4F6151] hover:text-[#1B2A1E]'
                  }`}
                >
                  {def.name} ({usage.used}/{usage.capacity})
                </button>
              );
            })}
          </div>

          {/* Visually Distinct Facility Sections */}
          <div className="space-y-6">
            {housingTypes.map((hType) => {
              const housing = HOUSING_CATALOG[hType];
              const theme = HOUSING_THEME[hType];
              const usage = metrics.housingUsage[hType];
              const usagePct = usage.capacity > 0 ? Math.min(100, Math.round((usage.used / usage.capacity) * 100)) : 0;
              const speciesInHousing = ANIMAL_LIST.filter((a) => a.housingId === hType);
              const ownedSpecies = speciesInHousing.filter((a) => (state.animals[a.id] || 0) > 0);

              return (
                <section
                  key={hType}
                  className={`rounded-3xl border ${theme.borderColor} ${theme.tintBg} shadow-[0_4px_0_0_#DCE4D2] overflow-hidden`}
                >
                  {/* Illustrated Building Showcase Header */}
                  <div className={`grid grid-cols-1 md:grid-cols-12 items-stretch border-b ${theme.borderColor} ${theme.headerBg}`}>
                    <div className="relative md:col-span-4 aspect-[16/9] md:aspect-auto md:min-h-[132px] overflow-hidden">
                      <GameImage
                        src={theme.imageUrl}
                        alt={theme.imageAlt}
                        className="w-full h-full"
                        fallbackLabel={housing.name}
                      />
                      <WarmWindowLights active={themeMode === 'night'} />
                    </div>
                    <div className="md:col-span-8 p-4 sm:p-5 flex flex-col justify-between gap-3">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div>
                          <p
                            className="text-xs font-semibold"
                            style={{ color: themeMode === 'night' ? '#FDE68A' : theme.accentColor }}
                          >
                            {theme.label}
                          </p>
                          <h2 className="font-display text-xl font-bold text-[#1B2A1E]">
                            {housing.name}
                          </h2>
                          <p className="text-xs text-[#5A6B5C] mt-0.5">{housing.subtitle}</p>
                        </div>

                        <div className="flex items-center gap-3 self-start sm:self-auto">
                          <span className="font-mono text-sm font-bold text-[#1B2A1E] tabular-nums">
                            {usage.used} / {usage.capacity}
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveTab(TabId.UPGRADES)}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#F1F5EE] border border-[#D7E0CB] text-xs font-semibold text-[#1F7A4C] whitespace-nowrap shadow-xs"
                          >
                            Genişlet
                          </button>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[11px] text-[#5A6B5C] mb-1">
                          <span>Doluluk Oranı</span>
                          <span className="font-mono font-semibold tabular-nums">%{usagePct}</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-black/10 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-[width] duration-200"
                            style={{ width: `${usagePct}%`, backgroundColor: theme.barColor }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Facility Animal Content */}
                  <div className="p-5 sm:p-6">
                    {ownedSpecies.length === 0 ? (
                      <div className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <p className="text-sm text-[#5A6B5C]">
                          Bu bölümde henüz hayvan yok. Hayvan Pazarından{' '}
                          {speciesInHousing.map((s) => s.name).join(', ')} satın alabilirsin.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab(TabId.MARKET)}
                          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#F6F8F3] text-xs font-semibold text-[#1B2A1E] inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto shadow-xs"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 text-[#1F7A4C]" aria-hidden="true" />
                          <span>Pazara Git</span>
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {ownedSpecies.map((animal) => {
                          const roster = state.animalRoster[animal.id] || [];
                          const count = roster.length || state.animals[animal.id] || 0;
                          const product = PRODUCT_CATALOG[animal.productId];
                          const progressPct = Math.min(
                            100,
                            Math.max(0, Math.round((state.animalProgress[animal.id] || 0) * 100)),
                          );
                          const eff = getSpeciesEfficiency(state, animal.id, premiumShare);
                          const effectiveCycle = getEffectiveAnimalCycleSeconds(state, animal.id);
                          const isFastStarter = effectiveCycle < animal.cycleSeconds;
                          const cyclesPerHour = 3600 / effectiveCycle;
                          const feedPerHour =
                            Math.round(count * animal.feedPerCycle * cyclesPerHour * 100) / 100;
                          const prodPerHour =
                            Math.round(
                              count *
                                animal.productAmountPerCycle *
                                eff.yieldMultiplier *
                                cyclesPerHour *
                                100,
                            ) / 100;
                          const expectedBatchYield =
                            Math.round(
                              count * animal.productAmountPerCycle * eff.yieldMultiplier * 10,
                            ) / 10;
                          const qualityPct = Math.round(eff.qualityChance * 100);
                          const isExpanded = Boolean(expandedSpecies[animal.id]);

                          const oldestAcquiredAt = roster.reduce(
                            (min, inst) => Math.min(min, inst.acquiredAt),
                            state.lastTickAt,
                          );
                          const oldestAgeText = formatAnimalAge(
                            (state.lastTickAt - oldestAcquiredAt) / 1000,
                          );

                          return (
                            <article
                              key={animal.id}
                              className="rounded-2xl border border-[#D8E2CE] bg-white p-4 flex flex-col justify-between gap-3 shadow-[0_2px_0_0_#E5ECD9]"
                            >
                              <div className="flex items-start gap-3.5">
                                {/* Existing Animal Artwork Preserved Untouched */}
                                <AnimalVisual
                                  animalId={animal.id}
                                  className="w-16 h-16 rounded-xl shrink-0 border border-[#DCE4D5]"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <h3 className="font-display text-base font-bold text-[#1B2A1E] truncate">
                                      {animal.name}
                                    </h3>
                                    <span className="font-mono text-sm font-bold text-[#1F7A4C] tabular-nums shrink-0">
                                      {count} adet
                                    </span>
                                  </div>
                                  <p className="mt-0.5 text-xs text-[#5A6B5C] tabular-nums">
                                    Ort. Sv.{eff.avgLevel} · Kıdem: {oldestAgeText} · Kaliteli: %{qualityPct}
                                  </p>
                                  <p className="mt-0.5 text-xs font-medium text-[#3F5342] tabular-nums">
                                    Saatlik: +{prodPerHour} {product.unit} · Yem: {feedPerHour}/sa
                                  </p>
                                </div>
                              </div>

                              <div>
                                <div className="flex items-center justify-between text-xs text-[#5A6B5C] mb-1.5">
                                  <span>
                                    {metrics.isProducing
                                      ? isFastStarter
                                        ? `${formatCycleDuration(effectiveCycle)} başlangıç döngüsü (${state.starter?.fastCyclesRemaining ?? 0}/${STARTER_CONFIG.fastCyclesCount} hak · +${expectedBatchYield} ${product.unit})`
                                        : `${formatCycleDuration(effectiveCycle)} döngü (+${expectedBatchYield} ${product.unit})`
                                      : 'Duraklatıldı'}
                                  </span>
                                  <span className="font-mono font-semibold text-[#1B2A1E] tabular-nums">
                                    %{progressPct}
                                  </span>
                                </div>
                                <div className="h-2.5 w-full rounded-full bg-[#E6EDE0] overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-[width] duration-200 ${
                                      metrics.isProducing ? 'bg-[#1F7A4C]' : 'bg-[#D97706]'
                                    }`}
                                    style={{ width: `${progressPct}%` }}
                                  />
                                </div>
                              </div>

                              {/* Individual Animal Level & Age Roster Toggle */}
                              <div className="pt-2 border-t border-[#EDF2E8]">
                                <button
                                  type="button"
                                  onClick={() => toggleExpanded(animal.id)}
                                  className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl hover:bg-[#EFF5EB] text-xs font-semibold text-[#1B2A1E] flex items-center justify-between transition-colors"
                                >
                                  <span>Hayvan Seviyeleri & Yaş ({count})</span>
                                  {isExpanded ? (
                                    <ChevronUp className="w-4 h-4 text-[#5A6B5C]" aria-hidden="true" />
                                  ) : (
                                    <ChevronDown className="w-4 h-4 text-[#5A6B5C]" aria-hidden="true" />
                                  )}
                                </button>

                                {isExpanded && (
                                  <ul className="mt-2 divide-y divide-[#E8EEE3] bg-[#FAFBF7] rounded-xl border border-[#DCE4D5] px-3">
                                    {roster.map((inst, index) => {
                                      const stage = getAnimalLifeStage(
                                        inst.acquiredAt,
                                        state.lastTickAt,
                                      );
                                      const ageStr = formatAnimalAge(
                                        (state.lastTickAt - inst.acquiredAt) / 1000,
                                      );
                                      const isMax = inst.level >= PROGRESSION_CONFIG.maxAnimalLevel;
                                      const upgradeCost = getAnimalUpgradeCost(animal.id, inst.level);
                                      const canAfford = !isMax && state.gold >= upgradeCost;

                                      return (
                                        <li
                                          key={inst.id}
                                          className="py-2.5 flex items-center justify-between gap-2"
                                        >
                                          <div className="min-w-0">
                                            <p className="text-xs font-semibold text-[#1B2A1E] tabular-nums">
                                              #{index + 1} · Sv.{inst.level}{' '}
                                              <span className="font-normal text-[#5A6B5C]">
                                                ({getLifeStageLabel(stage)} · {ageStr})
                                              </span>
                                            </p>
                                            <p className="text-[11px] text-[#5A6B5C] tabular-nums">
                                              Verim: ×
                                              {PROGRESSION_CONFIG.levelYieldMultipliers[
                                                inst.level - 1
                                              ].toFixed(2)}{' '}
                                              · Kalite: +%
                                              {Math.round(
                                                PROGRESSION_CONFIG.levelQualityBonuses[
                                                  inst.level - 1
                                                ] * 100,
                                              )}
                                            </p>
                                          </div>

                                          {isMax ? (
                                            <span className="text-[11px] font-semibold text-[#1F7A4C] whitespace-nowrap">
                                              Maks. Sv.{PROGRESSION_CONFIG.maxAnimalLevel}
                                            </span>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={() => upgradeAnimalInstance(animal.id, inst.id)}
                                              disabled={!canAfford}
                                              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#1F7A4C] hover:bg-[#19633D] disabled:bg-[#CBD5C5] disabled:text-[#5A6B5C] text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 tabular-nums transition-colors shadow-[0_2px_0_0_#134E30] disabled:shadow-none"
                                            >
                                              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                                              <span>Sv.{inst.level + 1} ({upgradeCost})</span>
                                            </button>
                                          )}
                                        </li>
                                      );
                                    })}
                                  </ul>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      ) : (
        /* Breeding & Nursery Section */
        <div className="space-y-6">
          {metrics.nurseryCapacity <= 0 ? (
            <section className="bg-[#FFFDF8] rounded-3xl border border-[#D7E0CB] shadow-[0_4px_0_0_#DCE4D2] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
                  Yetiştiricilik Alanı Henüz Açılmadı
                </h2>
                <p className="text-sm text-[#5A6B5C]">
                  İlerleyen aşamalarda Depo Geliştirme ekranından Yetiştiricilik Alanını (500 Altın)
                  açarak yetişkin hayvan çiftlerinden yavru yetiştirebilirsin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab(TabId.UPGRADES)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1F7A4C] hover:bg-[#19633D] shadow-[0_3px_0_0_#134E30] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <ArrowUpCircle className="w-4 h-4" aria-hidden="true" />
                <span>Geliştirmeye Git</span>
              </button>
            </section>
          ) : (
            <>
              {/* Active Nursery Offspring */}
              <section className="bg-[#FFFDF8] rounded-3xl border border-[#D7E0CB] shadow-[0_4px_0_0_#DCE4D2] p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E8EEE1]">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
                      Büyütme Alanı ({metrics.nurseryUsed} / {metrics.nurseryCapacity})
                    </h2>
                    <p className="text-xs text-[#5A6B5C]">
                      Yavrular çevrimdışıyken de (en fazla 6 sa) büyümeye devam eder; hazır olunca çiftliğe kat.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab(TabId.UPGRADES)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#EFF5EB] hover:bg-[#E2EDE0] border border-[#D2DEC5] text-xs font-semibold text-[#1F7A4C] self-start sm:self-auto whitespace-nowrap"
                  >
                    Bölmeyi Artır
                  </button>
                </div>

                {state.offspring.length === 0 ? (
                  <p className="text-sm text-[#5A6B5C]">
                    Şu anda büyüyen yavru yok. Aşağıdan en az 2 yetişkin hayvanı olan bir türü seçerek
                    üretim başlatabilirsin.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {state.offspring.map((child) => {
                      const animal = ANIMAL_CATALOG[child.speciesId];
                      const pct = Math.min(100, Math.round(child.progress * 100));
                      const isReady = child.progress >= 1 - 1e-9;
                      const remainingSeconds = Math.max(
                        0,
                        Math.round((1 - child.progress) * child.durationSeconds),
                      );

                      return (
                        <div
                          key={child.id}
                          className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                            isReady
                              ? 'border-[#9AD3AF] bg-[#F3FBF5]'
                              : 'border-[#D8E2CE] bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <AnimalVisual
                                animalId={child.speciesId}
                                className="w-12 h-12 rounded-xl shrink-0 border border-[#DCE4D5]"
                              />
                              <div className="min-w-0">
                                <p className="font-display text-sm font-bold text-[#1B2A1E] truncate">
                                  {animal.name} Yavrusu
                                </p>
                                <p className="text-xs text-[#5A6B5C] tabular-nums">
                                  Hedef Seviye: Sv.{child.inheritedLevel} ·{' '}
                                  {isReady ? 'Çiftliğe katılmaya hazır' : `Kalan: ${formatCycleDuration(remainingSeconds)}`}
                                </p>
                              </div>
                            </div>

                            {isReady ? (
                              <button
                                type="button"
                                onClick={() => collectOffspring(child.id)}
                                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#1F7A4C] hover:bg-[#19633D] shadow-[0_2px_0_0_#134E30] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                              >
                                Çiftliğe Kat
                              </button>
                            ) : (
                              <span className="font-mono text-xs font-semibold text-[#1B2A1E] tabular-nums">
                                %{pct}
                              </span>
                            )}
                          </div>

                          <div className="h-2.5 w-full rounded-full bg-[#E2E9DC] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-[width] duration-200 ${
                                isReady ? 'bg-[#1F7A4C]' : 'bg-[#D97706]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Eligible Breeding Species */}
              <section className="bg-[#FFFDF8] rounded-3xl border border-[#D7E0CB] shadow-[0_4px_0_0_#DCE4D2] p-5 sm:p-6 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
                    Yavru Yetiştirme Başlat
                  </h2>
                  <p className="text-xs text-[#5A6B5C]">
                    En az 2 Yetişkin (30+ dk) hayvana sahip türlerde pazardan %65 daha ucuza yavru yetiştirebilirsin. Ebeveynler Sv.3+ ise yavru Sv.2 başlar.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {ANIMAL_LIST.map((animal) => {
                    const eff = getSpeciesEfficiency(state, animal.id, premiumShare);
                    const cost = getBreedingCost(animal.id);
                    const duration = getBreedingDurationSeconds(
                      animal.id,
                      state.farmExpansionLevel || 1,
                    );
                    const hasPair = eff.breedingReadyCount >= 2;
                    const hasSlot = metrics.nurseryUsed < metrics.nurseryCapacity;
                    const canAfford = state.gold >= cost;
                    const canBreed = hasPair && hasSlot && canAfford;

                    return (
                      <div
                        key={animal.id}
                        className="rounded-2xl border border-[#D8E2CE] bg-white p-4 flex flex-col justify-between gap-3 shadow-[0_2px_0_0_#E5ECD9]"
                      >
                        <div className="flex items-start gap-3">
                          <AnimalVisual
                            animalId={animal.id}
                            className="w-12 h-12 rounded-xl shrink-0 border border-[#DCE4D5]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-display text-sm font-bold text-[#1B2A1E] truncate">
                              {animal.name}
                            </p>
                            <p className="text-xs text-[#5A6B5C] tabular-nums">
                              Yetişkin: {eff.breedingReadyCount} / 2 · Süre: {formatCycleDuration(duration)}
                            </p>
                            <p className="mt-0.5 font-mono text-xs font-semibold text-[#7A4D00] inline-flex items-center gap-1 tabular-nums">
                              <Coins className="w-3.5 h-3.5 text-[#C47F08]" aria-hidden="true" />
                              <span>{cost.toLocaleString('tr-TR')} Altın (Sv.{eff.inheritedOffspringLevel})</span>
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => startBreeding(animal.id)}
                          disabled={!canBreed}
                          className="min-h-[42px] w-full px-3 py-2 rounded-xl bg-[#1F7A4C] hover:bg-[#19633D] disabled:bg-[#CBD5C5] disabled:text-[#5A6B5C] shadow-[0_2px_0_0_#134E30] disabled:shadow-none text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
                        >
                          <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                          <span>
                            {!hasPair
                              ? '2 Yetişkin Gerekiyor'
                              : !hasSlot
                                ? 'Büyütme Alanı Dolu'
                                : !canAfford
                                  ? 'Altın Yetersiz'
                                  : 'Yavru Başlat'}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>
      )}
    </div>
  );
};
