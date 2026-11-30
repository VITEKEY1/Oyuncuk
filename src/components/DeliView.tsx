import React, { useState } from 'react';
import { Coins, Package, Sparkles, Store } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { DELI_RECIPE_LIST, FARM_ASSETS, PRODUCT_CATALOG } from '../economy/config';
import { getQualityDeliPrice, getQualityProductPrice } from '../economy/engine';
import { DeliRecipe, ProductQuality, TabId } from '../types/game';
import { GameImage } from './GameImage';
import { DeliEmblem } from './farmTheme';

const DeliRecipeCard: React.FC<{ recipe: DeliRecipe }> = ({ recipe }) => {
  const { state, craftDeliProduct, sellDeliProduct } = useGame();
  const [selectedQuality, setSelectedQuality] = useState<ProductQuality>('standard');

  const inputProduct = PRODUCT_CATALOG[recipe.inputProductId];
  const stdRaw = state.products[recipe.inputProductId] || 0;
  const qualRaw = state.qualityProducts[recipe.inputProductId] || 0;
  const stdReady = state.deliStock[recipe.id] || 0;
  const qualReady = state.qualityDeliStock[recipe.id] || 0;
  const hasAnyQuality = qualRaw > 0 || qualReady > 0;

  const activeQuality: ProductQuality =
    hasAnyQuality && selectedQuality === 'quality' ? 'quality' : 'standard';

  const availableRaw = activeQuality === 'quality' ? qualRaw : stdRaw;
  const maxCraftable = Math.floor(availableRaw / recipe.inputAmount);
  const readyStock = activeQuality === 'quality' ? qualReady : stdReady;

  const sellPrice =
    activeQuality === 'quality' ? getQualityDeliPrice(recipe.id) : recipe.sellPriceGold;
  const rawUnitPrice =
    activeQuality === 'quality'
      ? getQualityProductPrice(recipe.inputProductId)
      : inputProduct.priceGold;
  const bonusGold = sellPrice - recipe.inputAmount * rawUnitPrice;

  return (
    <article className="bg-[#FFFDF8] rounded-3xl border border-[#E4D3B1] shadow-[0_4px_0_0_#E3D7BF] p-5 flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <DeliEmblem recipeId={recipe.id} className="w-12 h-12 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#8A5600]">
                Girdi: {recipe.inputAmount} {inputProduct.unit}{' '}
                {activeQuality === 'quality' ? 'Kaliteli ' : ''}
                {inputProduct.name}
              </p>
              <h2 className="mt-0.5 font-display text-lg font-bold text-[#1B2A1E]">
                {activeQuality === 'quality' ? `Kaliteli ${recipe.name}` : recipe.name}
              </h2>
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="font-mono text-base font-bold text-[#1F7A4C] tabular-nums">
              {sellPrice} Altın
            </p>
            <p className="text-[11px] font-medium text-[#6B5A42] tabular-nums">
              +{bonusGold} Altın ek kâr
            </p>
          </div>
        </div>

        <p className="mt-2 text-xs text-[#4F6151] leading-relaxed">
          {recipe.description}
        </p>

        {hasAnyQuality && (
          <div className="mt-3 grid grid-cols-2 gap-1 p-1 bg-[#E5ECD9] rounded-xl border border-[#D2DEC5]">
            <button
              type="button"
              onClick={() => setSelectedQuality('standard')}
              className={`min-h-[36px] px-2 py-1 rounded-lg text-xs font-semibold transition-all tabular-nums ${
                activeQuality === 'standard'
                  ? 'bg-[#FFFDF8] text-[#1B2A1E] shadow-xs'
                  : 'text-[#4F6151] hover:text-[#1B2A1E]'
              }`}
            >
              Normal ({stdRaw} ham · {stdReady} hazır)
            </button>
            <button
              type="button"
              onClick={() => setSelectedQuality('quality')}
              className={`min-h-[36px] px-2 py-1 rounded-lg text-xs font-semibold transition-all tabular-nums ${
                activeQuality === 'quality'
                  ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
                  : 'text-[#4F6151] hover:text-[#1B2A1E]'
              }`}
            >
              Kaliteli ({qualRaw} ham · {qualReady} hazır)
            </button>
          </div>
        )}

        <div className="mt-3 pt-3 border-t border-[#EEE6D5] flex items-center justify-between text-xs">
          <span className="text-[#5A6B5C] tabular-nums">
            Ambarda:{' '}
            <strong className="font-mono text-[#1B2A1E]">{availableRaw}</strong>{' '}
            {inputProduct.unit}
          </span>
          <span className="text-[#5A6B5C] tabular-nums">
            Tezgahta hazır:{' '}
            <strong className="font-mono text-[#1F7A4C]">{readyStock}</strong> adet
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => craftDeliProduct(recipe.id, 1, activeQuality)}
            disabled={maxCraftable < 1}
            className="min-h-[44px] flex-1 px-3 py-2 rounded-xl bg-[#273829] hover:bg-[#1B2A1E] disabled:bg-[#CBD5C5] disabled:text-[#5A6B5C] shadow-[0_2px_0_0_#131D14] disabled:shadow-none active:translate-y-[1px] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>1x Üret</span>
          </button>
          {maxCraftable > 1 && (
            <button
              type="button"
              onClick={() => craftDeliProduct(recipe.id, maxCraftable, activeQuality)}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D4DEC8] bg-white hover:bg-[#EFF5EB] text-[#1B2A1E] text-xs font-semibold tabular-nums whitespace-nowrap shadow-xs"
            >
              Maks ({maxCraftable})
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => sellDeliProduct(recipe.id, readyStock, activeQuality)}
          disabled={readyStock <= 0}
          className="min-h-[44px] px-3 py-2 rounded-xl bg-[#1F7A4C] hover:bg-[#19633D] disabled:bg-[#EAEFE4] disabled:text-[#7A8A7B] shadow-[0_3px_0_0_#134E30] disabled:shadow-none active:translate-y-[1px] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all tabular-nums whitespace-nowrap"
        >
          <Store className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {readyStock > 0
              ? `Sat (+${(readyStock * sellPrice).toLocaleString('tr-TR')} Altın)`
              : 'Tezgah Boş'}
          </span>
        </button>
      </div>
    </article>
  );
};

export const DeliView: React.FC = () => {
  const { state, metrics, sellAllDeliProducts, setActiveTab } = useGame();

  const totalDeliItems =
    Object.values(state.deliStock).reduce((s, v) => s + (v || 0), 0) +
    Object.values(state.qualityDeliStock).reduce((s, v) => s + (v || 0), 0);

  return (
    <div className="space-y-6">
      {/* Deli Counter Hero */}
      <section className="relative rounded-3xl overflow-hidden border-2 border-[#D7C098] bg-[#3B2A1A] shadow-[0_6px_0_0_#DECBB0]">
        <div className="relative aspect-[16/9] sm:aspect-[21/8] w-full">
          <GameImage
            src={FARM_ASSETS.deliCounter}
            alt="Bereket Çiftliği Şarküteri tezgahı"
            className="w-full h-full"
            fallbackLabel="Çiftlik Şarküterisi"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#1F140A]/90 via-[#281A0E]/45 to-transparent"
          />

          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-xs font-semibold text-[#FCE7B2]">
                Katma Değerli İşleme Tezgahı
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white leading-tight [text-wrap:balance]">
                Çiftlik Şarküterisi
              </h1>
              <p className="mt-1 text-sm text-white/90 leading-relaxed">
                Normal ve Kaliteli ham ürünleri peynir, tereyağı, bal kavanozu ve sucuğa dönüştürerek
                daha yüksek oyun altınına sat.
              </p>
            </div>

            {totalDeliItems > 0 ? (
              <button
                type="button"
                onClick={sellAllDeliProducts}
                className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#D97706] hover:bg-[#B45309] border border-[#F59E0B] shadow-[0_3px_0_0_#92400E] active:translate-y-[1px] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
              >
                <Coins className="w-4 h-4" aria-hidden="true" />
                <span className="tabular-nums">
                  Tezgahı Sat (+{metrics.deliTotalValueGold.toLocaleString('tr-TR')} Altın)
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab(TabId.WAREHOUSE)}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 backdrop-blur-xs text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Package className="w-4 h-4" aria-hidden="true" />
                <span>Ambar Stoklarını Gör</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Deli Recipes & Counter Stock with Custom Emblems */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {DELI_RECIPE_LIST.map((recipe) => (
          <DeliRecipeCard key={recipe.id} recipe={recipe} />
        ))}
      </div>
    </div>
  );
};
