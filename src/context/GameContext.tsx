import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ACHIEVEMENT_LIST,
  AchievementActionDeltas,
  evaluateAchievements,
  getAchievementViewModels,
} from '../economy/achievements';
import { compute7DayEconomySummary, recordGoldTransaction } from '../economy/economyStats';
import {
  advanceSimulation,
  buyAnimal as engineBuyAnimal,
  buyFeed as engineBuyFeed,
  collectOffspring as engineCollectOffspring,
  computeEconomyMetrics,
  craftDeliProduct as engineCraftDeli,
  expandFarm as engineExpandFarm,
  getTotalFeedStock,
  purchaseUpgrade as enginePurchaseUpgrade,
  sellAllDeliProducts as engineSellAllDeli,
  sellAllProducts as engineSellAllProducts,
  sellDeliProduct as engineSellDeli,
  sellProduct as engineSellProduct,
  setFeedPreference as engineSetFeedPreference,
  startBreeding as engineStartBreeding,
  upgradeAnimalInstance as engineUpgradeAnimal,
} from '../economy/engine';
import {
  computeFarmerLevelProgress,
  equipFarmerCosmetic,
  getCosmeticById,
  getRewardForLevel,
  grantFarmerXp,
  unequipFarmerCosmetic,
} from '../economy/farmerProfile';
import {
  QuestActionDeltas,
  advanceQuestsProgress,
  claimDailyBonus as engineClaimDailyBonus,
  claimQuestReward as engineClaimQuestReward,
  getClaimableQuestBadgeCount,
  syncQuestsPeriod,
} from '../economy/quests';
import {
  claimStarterStepReward,
  dismissStarterGuide,
  getStarterStepViewModels,
} from '../economy/starter';
import { playTone } from '../services/sound';
import { clearGameState, loadGameState, saveGameState } from '../services/storage';
import {
  AchievementDefinition,
  AchievementId,
  AchievementViewModel,
  AnimalId,
  DeliProductId,
  EconomyCategory,
  EconomyMetrics,
  EconomyStatsSummary,
  FarmerCosmeticItem,
  FarmerCosmeticKind,
  FarmerLevelProgress,
  FarmerLevelReward,
  FarmerXpActionType,
  FarmGameState,
  FeedQuality,
  ProductId,
  ProductQuality,
  StarterStepId,
  StarterStepViewModel,
  TabId,
  ThemeMode,
  UpgradeId,
} from '../types/game';

interface ToastNotification {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

interface AchievementBannerItem {
  id: string;
  achievement: AchievementDefinition;
}

interface XpPopupItem {
  id: number;
  amount: number;
}

interface LevelUpBannerItem {
  id: string;
  level: number;
  rewards: FarmerLevelReward[];
}

interface ActionMetaOptions {
  economyCategory?: EconomyCategory;
  achievementDeltas?: AchievementActionDeltas;
  computeQuestDeltas?: (prev: FarmGameState, next: FarmGameState) => QuestActionDeltas;
  farmerXp?: {
    actionType: FarmerXpActionType;
    count?: number;
    txId?: string;
    computeCount?: (prev: FarmGameState, next: FarmGameState) => number;
  };
}

interface GameContextValue {
  state: FarmGameState;
  metrics: EconomyMetrics;
  achievements: AchievementViewModel[];
  unlockedAchievementCount: number;
  totalAchievementCount: number;
  claimableQuestCount: number;
  economySummary: EconomyStatsSummary;
  farmerProgress: FarmerLevelProgress;
  equippedTitle: FarmerCosmeticItem | null;
  equippedBadge: FarmerCosmeticItem | null;
  equippedSign: FarmerCosmeticItem | null;
  equippedDecoration: FarmerCosmeticItem | null;
  themeMode: ThemeMode;
  toggleTheme: () => void;
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  buyAnimal: (animalId: AnimalId, quantity: number) => boolean;
  upgradeAnimalInstance: (speciesId: AnimalId, instanceId: string) => boolean;
  buyFeed: (units: number, quality?: FeedQuality) => boolean;
  setFeedPreference: (preference: FeedQuality) => boolean;
  sellProduct: (productId: ProductId, quantity: number, quality?: ProductQuality) => boolean;
  sellAllProducts: () => boolean;
  craftDeliProduct: (recipeId: DeliProductId, batches: number, quality?: ProductQuality) => boolean;
  sellDeliProduct: (recipeId: DeliProductId, quantity: number, quality?: ProductQuality) => boolean;
  sellAllDeliProducts: () => boolean;
  purchaseUpgrade: (upgradeId: UpgradeId) => boolean;
  startBreeding: (speciesId: AnimalId) => boolean;
  collectOffspring: (offspringId: string) => boolean;
  expandFarm: () => boolean;
  claimQuestReward: (templateId: string) => boolean;
  claimDailyBonus: () => boolean;
  starterSteps: StarterStepViewModel[];
  showStarterGuide: boolean;
  claimStarterReward: (stepId: StarterStepId) => boolean;
  dismissStarter: () => void;
  equipCosmetic: (cosmeticId: string) => boolean;
  unequipCosmetic: (kind: FarmerCosmeticKind) => boolean;
  toggleSound: () => void;
  resetGame: () => void;
  toast: ToastNotification | null;
  dismissToast: () => void;
  achievementBanner: AchievementBannerItem | null;
  dismissAchievementBanner: () => void;
  xpPopup: XpPopupItem | null;
  levelUpBanner: LevelUpBannerItem | null;
  dismissLevelUpBanner: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

const ACHIEVEMENT_MAP = new Map<AchievementId, AchievementDefinition>(
  ACHIEVEMENT_LIST.map((def) => [def.id, def]),
);

function countTotalDeliItems(state: FarmGameState): number {
  return (
    Object.values(state.deliStock || {}).reduce((sum, v) => sum + (v || 0), 0) +
    Object.values(state.qualityDeliStock || {}).reduce((sum, v) => sum + (v || 0), 0)
  );
}

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<FarmGameState>(() => {
    const now = Date.now();
    const loaded = loadGameState();
    const { state: caughtUp } = advanceSimulation(loaded, now);
    const questSynced = syncQuestsPeriod(caughtUp, now);
    const { state: evaluated } = evaluateAchievements(questSynced, now);
    saveGameState(evaluated);
    return evaluated;
  });

  const [activeTab, setActiveTab] = useState<TabId>(TabId.HOME);
  const [toast, setToast] = useState<ToastNotification | null>(null);
  const [achievementQueue, setAchievementQueue] = useState<AchievementBannerItem[]>([]);
  const [xpPopup, setXpPopup] = useState<XpPopupItem | null>(null);
  const [levelUpQueue, setLevelUpQueue] = useState<LevelUpBannerItem[]>([]);

  const stateRef = useRef(state);
  stateRef.current = state;
  const toastTimerRef = useRef<number | null>(null);
  const xpTimerRef = useRef<number | null>(null);
  const txSeqRef = useRef(1);
  const xpSeqRef = useRef(1);
  const announcedIdsRef = useRef<Set<AchievementId>>(
    new Set(Object.keys(state.achievements || {}) as AchievementId[]),
  );
  const prevTotalXpRef = useRef<number>(state.farmer?.totalXp ?? 0);
  const prevLevelRef = useRef<number>(
    computeFarmerLevelProgress(state.farmer?.totalXp ?? 0).level,
  );

  const themeMode: ThemeMode = state.themeMode === 'night' ? 'night' : 'day';

  // Sync unified theme class on document root
  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    const root = document.documentElement;
    if (themeMode === 'night') {
      root.classList.add('theme-night');
    } else {
      root.classList.remove('theme-night');
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', themeMode === 'night' ? '#0D1426' : '#F6F8F3');
    }
  }, [themeMode]);

  const showToast = useCallback((message: string, tone: 'success' | 'error') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  const dismissAchievementBanner = useCallback(() => {
    setAchievementQueue((prev) => prev.slice(1));
  }, []);

  const dismissLevelUpBanner = useCallback(() => {
    setLevelUpQueue((prev) => prev.slice(1));
  }, []);

  // Watch for newly unlocked achievements during active gameplay
  useEffect(() => {
    const unlockedMap = state.achievements || {};
    const freshItems: AchievementBannerItem[] = [];
    for (const id of Object.keys(unlockedMap) as AchievementId[]) {
      if (!announcedIdsRef.current.has(id)) {
        announcedIdsRef.current.add(id);
        const def = ACHIEVEMENT_MAP.get(id);
        if (def) {
          freshItems.push({ id: `${id}-${Date.now()}`, achievement: def });
        }
      }
    }
    if (freshItems.length > 0) {
      playTone('achievement', stateRef.current.soundEnabled);
      setAchievementQueue((prev) => [...prev, ...freshItems]);
    }
  }, [state.achievements]);

  // Watch for Farmer XP gain & Level-Up events
  useEffect(() => {
    const currentTotalXp = state.farmer?.totalXp ?? 0;
    const progress = computeFarmerLevelProgress(currentTotalXp);
    const delta = currentTotalXp - prevTotalXpRef.current;

    if (delta > 0) {
      if (xpTimerRef.current) {
        window.clearTimeout(xpTimerRef.current);
      }
      setXpPopup({ id: Date.now(), amount: delta });
      xpTimerRef.current = window.setTimeout(() => {
        setXpPopup(null);
      }, 1900);
    }

    if (progress.level > prevLevelRef.current) {
      const gainedRewards: FarmerLevelReward[] = [];
      for (let lvl = prevLevelRef.current + 1; lvl <= progress.level; lvl++) {
        gainedRewards.push(getRewardForLevel(lvl));
      }
      playTone('levelup', stateRef.current.soundEnabled);
      setLevelUpQueue((prev) => [
        ...prev,
        {
          id: `lvl-${progress.level}-${Date.now()}`,
          level: progress.level,
          rewards: gainedRewards,
        },
      ]);
    }

    prevTotalXpRef.current = currentTotalXp;
    prevLevelRef.current = progress.level;
  }, [state.farmer?.totalXp]);

  // Auto-advance queued achievement unlock notifications
  useEffect(() => {
    if (achievementQueue.length === 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      setAchievementQueue((prev) => prev.slice(1));
    }, 3800);
    return () => window.clearTimeout(timer);
  }, [achievementQueue]);

  // Auto-advance queued level-up banners
  useEffect(() => {
    if (levelUpQueue.length === 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      setLevelUpQueue((prev) => prev.slice(1));
    }, 4600);
    return () => window.clearTimeout(timer);
  }, [levelUpQueue]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setState((prev) => {
        const now = Date.now();
        const { state: simState, producedNow } = advanceSimulation(prev, now);
        if (producedNow > 0) {
          playTone('egg', prev.soundEnabled);
        }
        const questSynced = syncQuestsPeriod(simState, now);
        let nextState =
          producedNow > 0
            ? advanceQuestsProgress(questSynced, { collect_products: producedNow }, now).state
            : questSynced;

        if (producedNow > 0) {
          nextState = grantFarmerXp(nextState, {
            txId: `prod:${nextState.lastTickAt}:${producedNow}`,
            actionType: 'collect_products',
            count: producedNow,
            timestamp: now,
          }).state;
        }

        if (nextState === prev) {
          return prev;
        }
        return evaluateAchievements(nextState, now).state;
      });
    }, 250);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    saveGameState(state);
  }, [state]);

  useEffect(() => {
    const flushState = () => {
      const now = Date.now();
      const { state: synced } = advanceSimulation(stateRef.current, now);
      const questSynced = syncQuestsPeriod(synced, now);
      const { state: evaluated } = evaluateAchievements(questSynced, now);
      saveGameState(evaluated);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushState();
      } else if (document.visibilityState === 'visible') {
        const now = Date.now();
        setState((prev) => {
          const { state: synced } = advanceSimulation(prev, now);
          const questSynced = syncQuestsPeriod(synced, now);
          return evaluateAchievements(questSynced, now).state;
        });
      }
    };

    window.addEventListener('pagehide', flushState);
    window.addEventListener('beforeunload', flushState);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('pagehide', flushState);
      window.removeEventListener('beforeunload', flushState);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const runAction = useCallback(
    (
      actionFn: (s: FarmGameState, now: number) => { state: FarmGameState; ok: boolean; message: string },
      toneKind: 'buy' | 'sell',
      options?: ActionMetaOptions,
    ): boolean => {
      const now = Date.now();
      const { state: simSynced, producedNow } = advanceSimulation(stateRef.current, now);
      let baseSynced = syncQuestsPeriod(simSynced, now);
      if (producedNow > 0) {
        baseSynced = advanceQuestsProgress(baseSynced, { collect_products: producedNow }, now).state;
        baseSynced = grantFarmerXp(baseSynced, {
          txId: `prod:${baseSynced.lastTickAt}:${producedNow}`,
          actionType: 'collect_products',
          count: producedNow,
          timestamp: now,
        }).state;
      }

      const result = actionFn(baseSynced, now);
      if (!result.ok) {
        playTone('error', baseSynced.soundEnabled);
        showToast(result.message, 'error');
        return false;
      }

      let nextState = result.state;

      // Record exact gold movement in 7-day ledger
      const goldDelta = nextState.gold - baseSynced.gold;
      if (goldDelta !== 0 && options?.economyCategory) {
        const txId = `act-${now}-${txSeqRef.current++}`;
        nextState = recordGoldTransaction(nextState, {
          txId,
          amount: goldDelta,
          category: options.economyCategory,
          timestamp: now,
        });
      }

      // Advance Daily Quests progress
      let newlyCompletedCount = 0;
      if (options?.computeQuestDeltas) {
        const deltas = options.computeQuestDeltas(baseSynced, nextState);
        const questRes = advanceQuestsProgress(nextState, deltas, now);
        nextState = questRes.state;
        newlyCompletedCount = questRes.newlyCompleted.length;
      }

      // Grant Farmer Level XP for real actions
      if (options?.farmerXp) {
        const xpCount = options.farmerXp.computeCount
          ? options.farmerXp.computeCount(baseSynced, nextState)
          : (options.farmerXp.count ?? 1);
        if (xpCount > 0) {
          const xpTxId = options.farmerXp.txId || `xp-${now}-${xpSeqRef.current++}`;
          nextState = grantFarmerXp(nextState, {
            txId: xpTxId,
            actionType: options.farmerXp.actionType,
            count: xpCount,
            timestamp: now,
          }).state;
        }
      }

      const { state: finalState } = evaluateAchievements(
        nextState,
        now,
        options?.achievementDeltas,
      );

      setState(finalState);
      saveGameState(finalState);
      playTone(toneKind, finalState.soundEnabled);
      const toastMsg =
        newlyCompletedCount > 0
          ? `${result.message} (Günlük görev tamamlandı!)`
          : result.message;
      showToast(toastMsg, 'success');
      return true;
    },
    [showToast],
  );

  const buyAnimal = useCallback(
    (animalId: AnimalId, quantity: number) =>
      runAction((s, now) => engineBuyAnimal(s, animalId, quantity, now), 'buy', {
        economyCategory: 'animal_purchases',
        farmerXp: {
          actionType: 'buy_animal',
          count: Math.max(0, Math.floor(quantity)),
        },
      }),
    [runAction],
  );

  const upgradeAnimalInstance = useCallback(
    (speciesId: AnimalId, instanceId: string) =>
      runAction((s, now) => engineUpgradeAnimal(s, speciesId, instanceId, now), 'buy', {
        economyCategory: 'animal_care_breeding',
        computeQuestDeltas: () => ({ upgrade_animal: 1 }),
        farmerXp: {
          actionType: 'upgrade_animal',
          count: 1,
        },
      }),
    [runAction],
  );

  const buyFeed = useCallback(
    (units: number, quality: FeedQuality = 'standard') =>
      runAction((s, now) => engineBuyFeed(s, units, quality, now), 'buy', {
        economyCategory: 'feed_purchases',
        computeQuestDeltas: (prev, next) => ({
          buy_feed: Math.max(0, Math.round(getTotalFeedStock(next) - getTotalFeedStock(prev))),
        }),
      }),
    [runAction],
  );

  const setFeedPreference = useCallback(
    (preference: FeedQuality) =>
      runAction((s, now) => engineSetFeedPreference(s, preference, now), 'buy'),
    [runAction],
  );

  const sellProduct = useCallback(
    (productId: ProductId, quantity: number, quality: ProductQuality = 'standard') =>
      runAction((s, now) => engineSellProduct(s, productId, quantity, quality, now), 'sell', {
        economyCategory: 'product_sales',
        computeQuestDeltas: (prev, next) => ({
          sell_products: Math.max(0, next.totalProductsSold - prev.totalProductsSold),
        }),
        farmerXp: {
          actionType: 'sell_products',
          computeCount: (prev, next) => Math.max(0, next.totalProductsSold - prev.totalProductsSold),
        },
      }),
    [runAction],
  );

  const sellAllProducts = useCallback(
    () =>
      runAction((s, now) => engineSellAllProducts(s, now), 'sell', {
        economyCategory: 'product_sales',
        computeQuestDeltas: (prev, next) => ({
          sell_products: Math.max(0, next.totalProductsSold - prev.totalProductsSold),
        }),
        farmerXp: {
          actionType: 'sell_products',
          computeCount: (prev, next) => Math.max(0, next.totalProductsSold - prev.totalProductsSold),
        },
      }),
    [runAction],
  );

  const craftDeliProduct = useCallback(
    (recipeId: DeliProductId, batches: number, quality: ProductQuality = 'standard') =>
      runAction((s, now) => engineCraftDeli(s, recipeId, batches, quality, now), 'buy', {
        achievementDeltas: { deliCrafted: Math.max(0, Math.floor(batches)) },
        computeQuestDeltas: () => ({ craft_deli: Math.max(0, Math.floor(batches)) }),
        farmerXp: {
          actionType: 'craft_deli',
          count: Math.max(0, Math.floor(batches)),
        },
      }),
    [runAction],
  );

  const sellDeliProduct = useCallback(
    (recipeId: DeliProductId, quantity: number, quality: ProductQuality = 'standard') =>
      runAction((s, now) => engineSellDeli(s, recipeId, quantity, quality, now), 'sell', {
        economyCategory: 'deli_sales',
        computeQuestDeltas: (prev, next) => ({
          sell_products: Math.max(0, countTotalDeliItems(prev) - countTotalDeliItems(next)),
        }),
        farmerXp: {
          actionType: 'sell_products',
          computeCount: (prev, next) =>
            Math.max(0, countTotalDeliItems(prev) - countTotalDeliItems(next)),
        },
      }),
    [runAction],
  );

  const sellAllDeliProducts = useCallback(
    () =>
      runAction((s, now) => engineSellAllDeli(s, now), 'sell', {
        economyCategory: 'deli_sales',
        computeQuestDeltas: (prev, next) => ({
          sell_products: Math.max(0, countTotalDeliItems(prev) - countTotalDeliItems(next)),
        }),
        farmerXp: {
          actionType: 'sell_products',
          computeCount: (prev, next) =>
            Math.max(0, countTotalDeliItems(prev) - countTotalDeliItems(next)),
        },
      }),
    [runAction],
  );

  const purchaseUpgrade = useCallback(
    (upgradeId: UpgradeId) =>
      runAction((s, now) => enginePurchaseUpgrade(s, upgradeId, now), 'buy', {
        economyCategory: 'facility_expansion',
        computeQuestDeltas: () => ({ upgrade_building: 1 }),
        farmerXp: {
          actionType: 'upgrade_building',
          count: 1,
        },
      }),
    [runAction],
  );

  const startBreeding = useCallback(
    (speciesId: AnimalId) =>
      runAction((s, now) => engineStartBreeding(s, speciesId, now), 'buy', {
        economyCategory: 'animal_care_breeding',
        achievementDeltas: { breedingStarted: 1 },
        computeQuestDeltas: () => ({ start_breeding: 1 }),
        farmerXp: {
          actionType: 'breed_animal',
          count: 1,
        },
      }),
    [runAction],
  );

  const collectOffspring = useCallback(
    (offspringId: string) =>
      runAction((s, now) => engineCollectOffspring(s, offspringId, now), 'buy', {
        computeQuestDeltas: () => ({ start_breeding: 1 }),
        farmerXp: {
          actionType: 'breed_animal',
          count: 1,
        },
      }),
    [runAction],
  );

  const expandFarm = useCallback(
    () =>
      runAction((s, now) => engineExpandFarm(s, now), 'buy', {
        economyCategory: 'facility_expansion',
        computeQuestDeltas: () => ({ upgrade_building: 1 }),
        farmerXp: {
          actionType: 'expand_farm',
          count: 1,
        },
      }),
    [runAction],
  );

  const claimQuestReward = useCallback(
    (templateId: string) =>
      runAction((s, now) => engineClaimQuestReward(s, templateId, now), 'sell', {
        farmerXp: {
          actionType: 'complete_daily_quest',
          count: 1,
          txId: `farmer-xp:quest:${stateRef.current.quests?.daily.periodKey || 'today'}:${templateId}`,
        },
      }),
    [runAction],
  );

  const claimDailyBonus = useCallback(
    () =>
      runAction((s, now) => engineClaimDailyBonus(s, now), 'sell', {
        farmerXp: {
          actionType: 'complete_daily_bonus',
          count: 1,
          txId: `farmer-xp:quest-bonus:${stateRef.current.quests?.daily.periodKey || 'today'}`,
        },
      }),
    [runAction],
  );

  const claimStarterReward = useCallback(
    (stepId: StarterStepId) =>
      runAction((s, now) => claimStarterStepReward(s, stepId, now), 'sell'),
    [runAction],
  );

  const dismissStarter = useCallback(() => {
    setState((prev) => {
      const next = dismissStarterGuide(prev);
      saveGameState(next);
      return next;
    });
  }, []);

  const equipCosmetic = useCallback(
    (cosmeticId: string) => runAction((s) => equipFarmerCosmetic(s, cosmeticId), 'buy'),
    [runAction],
  );

  const unequipCosmetic = useCallback(
    (kind: FarmerCosmeticKind) => runAction((s) => unequipFarmerCosmetic(s, kind), 'buy'),
    [runAction],
  );

  const toggleSound = useCallback(() => {
    setState((prev) => {
      const next = { ...prev, soundEnabled: !prev.soundEnabled };
      saveGameState(next);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => {
      const nextTheme: ThemeMode = prev.themeMode === 'night' ? 'day' : 'night';
      const next = { ...prev, themeMode: nextTheme };
      saveGameState(next);
      return next;
    });
  }, []);

  const resetGame = useCallback(() => {
    const currentTheme: ThemeMode = stateRef.current.themeMode === 'night' ? 'night' : 'day';
    const freshBase = clearGameState();
    const fresh: FarmGameState = { ...freshBase, themeMode: currentTheme };
    saveGameState(fresh);
    announcedIdsRef.current = new Set();
    prevTotalXpRef.current = 0;
    prevLevelRef.current = 1;
    setAchievementQueue([]);
    setLevelUpQueue([]);
    setXpPopup(null);
    setState(fresh);
    setActiveTab(TabId.HOME);
    showToast('Çiftlik sıfırlandı, yeni oyun başlatıldı.', 'success');
  }, [showToast]);

  const metrics = useMemo(() => computeEconomyMetrics(state), [state]);
  const achievements = useMemo(() => getAchievementViewModels(state), [state]);
  const unlockedAchievementCount = useMemo(
    () => achievements.filter((item) => item.unlocked).length,
    [achievements],
  );
  const totalAchievementCount = ACHIEVEMENT_LIST.length;
  const claimableQuestCount = useMemo(
    () => getClaimableQuestBadgeCount(state.quests),
    [state.quests],
  );
  const economySummary = useMemo(() => compute7DayEconomySummary(state), [state]);
  const farmerProgress = useMemo(
    () => computeFarmerLevelProgress(state.farmer?.totalXp ?? 0),
    [state.farmer?.totalXp],
  );
  const equippedTitle = useMemo(
    () => getCosmeticById(state.farmer?.equippedTitleId, farmerProgress.level),
    [state.farmer?.equippedTitleId, farmerProgress.level],
  );
  const equippedBadge = useMemo(
    () => getCosmeticById(state.farmer?.equippedBadgeId, farmerProgress.level),
    [state.farmer?.equippedBadgeId, farmerProgress.level],
  );
  const equippedSign = useMemo(
    () => getCosmeticById(state.farmer?.equippedSignId, farmerProgress.level),
    [state.farmer?.equippedSignId, farmerProgress.level],
  );
  const equippedDecoration = useMemo(
    () => getCosmeticById(state.farmer?.equippedDecorationId, farmerProgress.level),
    [state.farmer?.equippedDecorationId, farmerProgress.level],
  );
  const starterSteps = useMemo(() => getStarterStepViewModels(state), [state]);
  const showStarterGuide = Boolean(state.starter?.enabled && !state.starter.dismissed);
  const achievementBanner = achievementQueue[0] ?? null;
  const levelUpBanner = levelUpQueue[0] ?? null;

  const value = useMemo(
    () => ({
      state,
      metrics,
      achievements,
      unlockedAchievementCount,
      totalAchievementCount,
      claimableQuestCount,
      economySummary,
      farmerProgress,
      equippedTitle,
      equippedBadge,
      equippedSign,
      equippedDecoration,
      themeMode,
      toggleTheme,
      activeTab,
      setActiveTab,
      buyAnimal,
      upgradeAnimalInstance,
      buyFeed,
      setFeedPreference,
      sellProduct,
      sellAllProducts,
      craftDeliProduct,
      sellDeliProduct,
      sellAllDeliProducts,
      purchaseUpgrade,
      startBreeding,
      collectOffspring,
      expandFarm,
      claimQuestReward,
      claimDailyBonus,
      starterSteps,
      showStarterGuide,
      claimStarterReward,
      dismissStarter,
      equipCosmetic,
      unequipCosmetic,
      toggleSound,
      resetGame,
      toast,
      dismissToast,
      achievementBanner,
      dismissAchievementBanner,
      xpPopup,
      levelUpBanner,
      dismissLevelUpBanner,
    }),
    [
      state,
      metrics,
      achievements,
      unlockedAchievementCount,
      totalAchievementCount,
      claimableQuestCount,
      economySummary,
      farmerProgress,
      equippedTitle,
      equippedBadge,
      equippedSign,
      equippedDecoration,
      themeMode,
      toggleTheme,
      activeTab,
      buyAnimal,
      upgradeAnimalInstance,
      buyFeed,
      setFeedPreference,
      sellProduct,
      sellAllProducts,
      craftDeliProduct,
      sellDeliProduct,
      sellAllDeliProducts,
      purchaseUpgrade,
      startBreeding,
      collectOffspring,
      expandFarm,
      claimQuestReward,
      claimDailyBonus,
      starterSteps,
      showStarterGuide,
      claimStarterReward,
      dismissStarter,
      equipCosmetic,
      unequipCosmetic,
      toggleSound,
      resetGame,
      toast,
      dismissToast,
      achievementBanner,
      dismissAchievementBanner,
      xpPopup,
      levelUpBanner,
      dismissLevelUpBanner,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used inside GameProvider');
  }
  return ctx;
}
