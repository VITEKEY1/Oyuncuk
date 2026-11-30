import React, { useState } from 'react';
import { ArrowUpCircle, Coins, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useGame } from '../context/GameContext';
import {
  ANIMAL_LIST,
  GAME_BALANCE_CONFIG,
  HOUSING_CATALOG,
  PRODUCT_CATALOG,
} from '../economy/config';
import { formatCycleDuration } from '../economy/engine';
import { AnimalCatalogItem, HousingType, TabId } from '../types/game';
import { AnimalVisual } from './AnimalVisual';
import { HOUSING_THEME } from './farmTheme';

type MarketFilter = 'all' | HousingType;

const FILTER_OPTIONS: { id: MarketFilter; label: string }[] = [
  { id: 'all', label: 'Tümü (9)' },
  { id: HousingType.COOP, label: 'Kümes' },
  { id: HousingType.FOLD, label: 'Ağıl' },
  { id: HousingType.APIARY, label: 'Arılık' },
  { id: HousingType.BARN, label: 'Ahır' },
];

const AnimalMarketCard: React.FC<{ animal: AnimalCatalogItem }> = ({ animal }) => {
  const { state, metrics, buyAnimal, setActiveTab } = useGame();
  const [quantity, setQuantity] = useState<number>(1);

  const housing = HOUSING_CATALOG[animal.housingId];
  const theme = HOUSING_THEME[animal.housingId];
  const product = PRODUCT_CATALOG[animal.productId];
  const usage = metrics.housingUsage[animal.housingId];
  const freeSlots = Math.max(0, usage.capacity - usage.used);
  const ownedCount = state.animals[animal.id] || 0;

  const totalCost = animal.priceGold * quantity;
  const slotsNeeded = animal.housingSlots * quantity;
  const hasCapacity = slotsNeeded <= freeSlots;
  const canAfford = state.gold >= totalCost;
  const canBuy = hasCapacity && canAfford;

  const cyclesPerHour = 3600 / animal.cycleSeconds;
  const exactProdPerHour = animal.productAmountPerCycle * cyclesPerHour;
  const exactFeedPerHour = animal.feedPerCycle * cyclesPerHour;
  const prodPerHour = Math.round(exactProdPerHour * 100) / 100;
  const feedPerHour = Math.round(exactFeedPerHour * 100) / 100;
  const grossPerHour = exactProdPerHour * product.priceGold;
  const feedCostPerHour = exactFeedPerHour * GAME_BALANCE_CONFIG.feedUnitPriceGold;
  const netPerHour = Math.round((grossPerHour - feedCostPerHour) * 100) / 100;

  const handleBuy = () => {
    const ok = buyAnimal(animal.id, quantity);
    if (ok) {
      setQuantity(1);
    }
  };

  return (
    <article
      className={`rounded-3xl border ${theme.borderColor} ${theme.tintBg} shadow-[0_4px_0_0_#DCE4D2] overflow-hidden flex flex-col justify-between`}
    >
      <div>
        {/* Distinct Building Header Strip */}
        <div className={`px-4 sm:px-5 py-2.5 border-b ${theme.borderColor} ${theme.headerBg} flex items-center justify-between gap-2 text-xs`}>
          <span className="font-semibold" style={{ color: theme.accentColor }}>
            {housing.name} · {animal.origin} ({usage.used}/{usage.capacity})
          </span>
          <span className="font-semibold text-[#1B2A1E] tabular-nums">
            Sende: {ownedCount} adet
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch">
          <div className="sm:col-span-4 p-3 sm:p-4 flex items-center justify-center">
            {/* Existing Animal Artwork Preserved Untouched */}
            <AnimalVisual
              animalId={animal.id}
              className="w-full aspect-[4/3] sm:aspect-square rounded-2xl border border-[#DCE4D5] shadow-xs"
            />
          </div>

          <div className="sm:col-span-8 p-4 sm:py-5 sm:pr-5 sm:pl-1 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-[#1B2A1E]">
                {animal.name}
              </h2>

              <p className="mt-1.5 text-xs text-[#4F6151] leading-relaxed">
                {animal.careInfo}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-[#E8EEE1] grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <p className="text-[11px] text-[#5A6B5C]">Fiyat</p>
                <p className="font-mono text-sm font-bold text-[#7A4D00] tabular-nums">
                  {animal.priceGold.toLocaleString('tr-TR')} Altın
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#5A6B5C]">Saatlik Üretim</p>
                <p className="font-mono text-sm font-bold text-[#1B2A1E] tabular-nums">
                  {prodPerHour} {product.unit}/sa ({formatCycleDuration(animal.cycleSeconds)})
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#5A6B5C]">Yem / Saat</p>
                <p className="font-mono text-sm font-bold text-[#1B2A1E] tabular-nums">
                  {feedPerHour} Birim/sa
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#5A6B5C]">Ürün & Net Kâr</p>
                <p className="font-mono text-sm font-bold text-[#1F7A4C] tabular-nums">
                  {product.name.split(' ')[0]} · +{netPerHour} Altın/sa
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Purchase Footer */}
      <div className="px-4 sm:px-5 py-3.5 bg-[#F5F7EE] border-t border-[#E4EBDA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center justify-between sm:justify-start gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
              aria-label={`${animal.name} adet azalt`}
              className="min-w-[44px] min-h-[44px] rounded-xl border border-[#D4DEC8] bg-white flex items-center justify-center text-[#1B2A1E] hover:bg-[#EFF5EB] disabled:opacity-40 shadow-xs"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="font-mono text-base font-bold text-[#1B2A1E] w-8 text-center tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              aria-label={`${animal.name} adet artır`}
              className="min-w-[44px] min-h-[44px] rounded-xl border border-[#D4DEC8] bg-white flex items-center justify-center text-[#1B2A1E] hover:bg-[#EFF5EB] shadow-xs"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="text-right sm:text-left">
            <p className="text-[11px] text-[#5A6B5C]">
              Kapasite: {slotsNeeded} bölme ({freeSlots} boş)
            </p>
            <p className="font-mono text-sm font-bold text-[#7A4D00] inline-flex items-center gap-1 tabular-nums">
              <Coins className="w-3.5 h-3.5 text-[#C47F08]" aria-hidden="true" />
              {totalCost.toLocaleString('tr-TR')} Altın
            </p>
          </div>
        </div>

        {!hasCapacity ? (
          <button
            type="button"
            onClick={() => setActiveTab(TabId.UPGRADES)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D97706] text-[#92400E] bg-[#FEF3C7] hover:bg-[#FDE68A] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shadow-[0_2px_0_0_#DFBA63]"
          >
            <ArrowUpCircle className="w-4 h-4" aria-hidden="true" />
            <span>{housing.name} Dolu · Kapasite Artır</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleBuy}
            disabled={!canBuy}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1F7A4C] hover:bg-[#19633D] disabled:bg-[#CBD5C5] disabled:text-[#5A6B5C] shadow-[0_3px_0_0_#134E30] disabled:shadow-none active:translate-y-[1px] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>{canAfford ? 'Satın Al' : 'Altın Yetersiz'}</span>
          </button>
        )}
      </div>
    </article>
  );
};

export const MarketView: React.FC = () => {
  const [filter, setFilter] = useState<MarketFilter>('all');

  const filteredAnimals =
    filter === 'all' ? ANIMAL_LIST : ANIMAL_LIST.filter((a) => a.housingId === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1B2A1E]">
            Hayvan Pazarı
          </h1>
          <p className="mt-1 text-sm text-[#5A6B5C]">
            Kümes, ağıl, arılık ve ahır için 9 farklı hayvan türü. Değerler oyun içi denge ayarlarıdır.
          </p>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-[#E5ECD9] rounded-2xl border border-[#D2DEC5] overflow-x-auto">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                filter === opt.id
                  ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
                  : 'text-[#4F6151] hover:text-[#1B2A1E]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
        {filteredAnimals.map((animal) => (
          <AnimalMarketCard key={animal.id} animal={animal} />
        ))}
      </div>
    </div>
  );
};
