import {
  FARM_EXPANSION_TIERS,
  GAME_STATE_VERSION,
  LEGACY_STORAGE_KEY_V1,
  PROGRESSION_CONFIG,
  STARTER_CONFIG,
  STORAGE_KEY,
} from '../economy/config';
import {
  createAnimalInstance,
  createEmptyRoster,
  createInitialGameState,
  createZeroRecord,
} from '../economy/engine';
import { ACHIEVEMENT_LIST } from '../economy/achievements';
import { ECONOMY_CATEGORY_LABELS, pruneEconomyLedger } from '../economy/economyStats';
import {
  computeFarmerLevelProgress,
  createInitialFarmerState,
  getCosmeticById,
  getRewardForLevel,
} from '../economy/farmerProfile';
import { createInitialQuestsState, syncQuestsPeriod } from '../economy/quests';
import { createDisabledStarterState, STARTER_STEP_IDS } from '../economy/starter';
import {
  AchievementId,
  AchievementStats,
  AchievementUnlockRecord,
  ActiveQuestItem,
  AnimalId,
  AnimalInstance,
  BreedingOffspring,
  DailyEconomyRecord,
  DeliProductId,
  EconomyCategory,
  FarmerState,
  FarmGameState,
  FarmQuestsState,
  ProductId,
  QuestActionType,
  StarterProgressState,
  StarterStepId,
  ThemeMode,
  UpgradeId,
} from '../types/game';

function sanitizeNumberRecord<T extends string>(
  raw: unknown,
  keys: T[],
  min: number = 0,
  max?: number,
): Record<T, number> {
  const rec = createZeroRecord(keys);
  if (typeof raw !== 'object' || raw === null) {
    return rec;
  }
  const obj = raw as Record<string, unknown>;
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      const clamped = Math.max(min, val);
      rec[key] = max !== undefined ? Math.min(max, clamped) : clamped;
    } else {
      rec[key] = min;
    }
  }
  return rec;
}

function sanitizeRoster(
  rawRoster: unknown,
  counts: Record<AnimalId, number>,
  fallbackAcquiredAt: number,
): Record<AnimalId, AnimalInstance[]> {
  const roster = createEmptyRoster();
  const rawObj =
    typeof rawRoster === 'object' && rawRoster !== null
      ? (rawRoster as Record<string, unknown>)
      : {};

  for (const speciesId of Object.values(AnimalId)) {
    const targetCount = Math.max(0, Math.floor(counts[speciesId] || 0));
    const listRaw = Array.isArray(rawObj[speciesId]) ? (rawObj[speciesId] as unknown[]) : [];
    const cleaned: AnimalInstance[] = [];

    for (const item of listRaw) {
      if (typeof item === 'object' && item !== null) {
        const obj = item as Partial<AnimalInstance>;
        cleaned.push({
          id:
            typeof obj.id === 'string' && obj.id.length > 0
              ? obj.id
              : `${speciesId}-${fallbackAcquiredAt}-${cleaned.length}`,
          speciesId,
          level:
            typeof obj.level === 'number' && Number.isFinite(obj.level)
              ? Math.min(PROGRESSION_CONFIG.maxAnimalLevel, Math.max(1, Math.floor(obj.level)))
              : 1,
          acquiredAt:
            typeof obj.acquiredAt === 'number' && Number.isFinite(obj.acquiredAt)
              ? Math.min(fallbackAcquiredAt, obj.acquiredAt)
              : fallbackAcquiredAt,
        });
      }
    }

    if (cleaned.length < targetCount) {
      const missing = targetCount - cleaned.length;
      for (let i = 0; i < missing; i++) {
        cleaned.push(createAnimalInstance(speciesId, fallbackAcquiredAt, 1));
      }
    } else if (cleaned.length > targetCount) {
      cleaned.length = targetCount;
    }

    roster[speciesId] = cleaned;
  }

  return roster;
}

function sanitizeOffspring(raw: unknown, fallbackNow: number): BreedingOffspring[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const validSpecies = new Set(Object.values(AnimalId));
  const result: BreedingOffspring[] = [];
  for (const item of raw) {
    if (typeof item === 'object' && item !== null) {
      const o = item as Partial<BreedingOffspring>;
      if (typeof o.speciesId === 'string' && validSpecies.has(o.speciesId as AnimalId)) {
        result.push({
          id: typeof o.id === 'string' && o.id ? o.id : `off-${fallbackNow}-${result.length}`,
          speciesId: o.speciesId as AnimalId,
          startedAt:
            typeof o.startedAt === 'number' && Number.isFinite(o.startedAt)
              ? o.startedAt
              : fallbackNow,
          durationSeconds:
            typeof o.durationSeconds === 'number' && Number.isFinite(o.durationSeconds)
              ? Math.max(60, o.durationSeconds)
              : 3600,
          progress:
            typeof o.progress === 'number' && Number.isFinite(o.progress)
              ? Math.min(1, Math.max(0, o.progress))
              : 0,
          inheritedLevel:
            typeof o.inheritedLevel === 'number' && Number.isFinite(o.inheritedLevel)
              ? Math.min(PROGRESSION_CONFIG.maxAnimalLevel, Math.max(1, Math.floor(o.inheritedLevel)))
              : 1,
        });
      }
    }
  }
  return result;
}

const VALID_ACHIEVEMENT_IDS = new Set<AchievementId>(ACHIEVEMENT_LIST.map((a) => a.id));

function sanitizeAchievements(
  raw: unknown,
  fallbackNow: number,
): Partial<Record<AchievementId, AchievementUnlockRecord>> {
  const result: Partial<Record<AchievementId, AchievementUnlockRecord>> = {};
  if (typeof raw !== 'object' || raw === null) {
    return result;
  }
  const obj = raw as Record<string, unknown>;
  for (const [key, val] of Object.entries(obj)) {
    if (!VALID_ACHIEVEMENT_IDS.has(key as AchievementId)) {
      continue;
    }
    if (typeof val === 'object' && val !== null) {
      const rec = val as Partial<AchievementUnlockRecord>;
      result[key as AchievementId] = {
        unlockedAt:
          typeof rec.unlockedAt === 'number' && Number.isFinite(rec.unlockedAt)
            ? rec.unlockedAt
            : fallbackNow,
        rewardClaimed: typeof rec.rewardClaimed === 'boolean' ? rec.rewardClaimed : true,
      };
    }
  }
  return result;
}

function sanitizeAchievementStats(
  raw: unknown,
  currentGold: number,
  animals: Record<AnimalId, number>,
): AchievementStats {
  let currentTotalAnimals = 0;
  let currentSpeciesCount = 0;
  for (const id of Object.values(AnimalId)) {
    const count = Math.max(0, Math.floor(animals[id] || 0));
    if (count > 0) {
      currentTotalAnimals += count;
      currentSpeciesCount += 1;
    }
  }

  const obj =
    typeof raw === 'object' && raw !== null ? (raw as Partial<AchievementStats>) : {};

  return {
    peakGold: Math.max(
      currentGold,
      typeof obj.peakGold === 'number' && Number.isFinite(obj.peakGold)
        ? Math.max(0, Math.floor(obj.peakGold))
        : 0,
    ),
    peakAnimals: Math.max(
      currentTotalAnimals,
      typeof obj.peakAnimals === 'number' && Number.isFinite(obj.peakAnimals)
        ? Math.max(0, Math.floor(obj.peakAnimals))
        : 0,
    ),
    peakSpeciesCount: Math.max(
      currentSpeciesCount,
      typeof obj.peakSpeciesCount === 'number' && Number.isFinite(obj.peakSpeciesCount)
        ? Math.max(0, Math.floor(obj.peakSpeciesCount))
        : 0,
    ),
    totalDeliCrafted:
      typeof obj.totalDeliCrafted === 'number' && Number.isFinite(obj.totalDeliCrafted)
        ? Math.max(0, Math.floor(obj.totalDeliCrafted))
        : 0,
    totalBred:
      typeof obj.totalBred === 'number' && Number.isFinite(obj.totalBred)
        ? Math.max(0, Math.floor(obj.totalBred))
        : 0,
  };
}

const VALID_ECONOMY_CATEGORIES = new Set<EconomyCategory>(
  Object.keys(ECONOMY_CATEGORY_LABELS) as EconomyCategory[],
);

function sanitizeCategoryMap(raw: unknown): Partial<Record<EconomyCategory, number>> {
  const result: Partial<Record<EconomyCategory, number>> = {};
  if (typeof raw !== 'object' || raw === null) {
    return result;
  }
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!VALID_ECONOMY_CATEGORIES.has(key as EconomyCategory)) {
      continue;
    }
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      result[key as EconomyCategory] = Math.round(val);
    }
  }
  return result;
}

function sanitizeEconomyLedger(
  raw: unknown,
  now: number,
): Record<string, DailyEconomyRecord> {
  if (typeof raw !== 'object' || raw === null) {
    return {};
  }
  const result: Record<string, DailyEconomyRecord> = {};
  for (const [dateKey, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || typeof val !== 'object' || val === null) {
      continue;
    }
    const obj = val as Partial<DailyEconomyRecord>;
    result[dateKey] = {
      dateKey,
      income:
        typeof obj.income === 'number' && Number.isFinite(obj.income)
          ? Math.max(0, Math.round(obj.income))
          : 0,
      expense:
        typeof obj.expense === 'number' && Number.isFinite(obj.expense)
          ? Math.max(0, Math.round(obj.expense))
          : 0,
      txCount:
        typeof obj.txCount === 'number' && Number.isFinite(obj.txCount)
          ? Math.max(0, Math.floor(obj.txCount))
          : 0,
      incomeByCategory: sanitizeCategoryMap(obj.incomeByCategory),
      expenseByCategory: sanitizeCategoryMap(obj.expenseByCategory),
    };
  }
  return pruneEconomyLedger(result, now);
}

const VALID_QUEST_ACTIONS = new Set<QuestActionType>([
  'collect_products',
  'sell_products',
  'buy_feed',
  'upgrade_animal',
  'craft_deli',
  'start_breeding',
  'upgrade_building',
]);

function sanitizeQuestsState(raw: unknown, now: number): FarmQuestsState {
  const fallback = createInitialQuestsState(now, false);
  if (typeof raw !== 'object' || raw === null) {
    return fallback;
  }
  const obj = raw as Partial<FarmQuestsState>;
  const rawDaily = obj.daily;
  const totalQuestsCompleted =
    typeof obj.totalQuestsCompleted === 'number' && Number.isFinite(obj.totalQuestsCompleted)
      ? Math.max(0, Math.floor(obj.totalQuestsCompleted))
      : 0;
  const totalDailyBonusesClaimed =
    typeof obj.totalDailyBonusesClaimed === 'number' &&
    Number.isFinite(obj.totalDailyBonusesClaimed)
      ? Math.max(0, Math.floor(obj.totalDailyBonusesClaimed))
      : 0;
  const xp =
    typeof obj.xp === 'number' && Number.isFinite(obj.xp) ? Math.max(0, Math.floor(obj.xp)) : 0;

  if (!rawDaily || typeof rawDaily !== 'object' || !Array.isArray(rawDaily.quests)) {
    return {
      ...fallback,
      totalQuestsCompleted,
      totalDailyBonusesClaimed,
      xp,
    };
  }

  const sanitizedItems: ActiveQuestItem[] = [];
  for (const item of rawDaily.quests) {
    if (
      typeof item === 'object' &&
      item !== null &&
      typeof item.templateId === 'string' &&
      typeof item.title === 'string' &&
      VALID_QUEST_ACTIONS.has(item.actionType) &&
      typeof item.target === 'number' &&
      item.target > 0
    ) {
      const target = Math.max(1, Math.floor(item.target));
      const progress =
        typeof item.progress === 'number' && Number.isFinite(item.progress)
          ? Math.min(target, Math.max(0, Math.floor(item.progress)))
          : 0;
      const completed = Boolean(item.completed) || progress >= target;
      sanitizedItems.push({
        templateId: item.templateId,
        cadence: item.cadence === 'weekly' ? 'weekly' : 'daily',
        title: item.title,
        description: typeof item.description === 'string' ? item.description : '',
        actionType: item.actionType,
        progress: completed ? target : progress,
        target,
        unitLabel: typeof item.unitLabel === 'string' ? item.unitLabel : '',
        rewardGold:
          typeof item.rewardGold === 'number' && Number.isFinite(item.rewardGold)
            ? Math.max(0, Math.round(item.rewardGold))
            : 0,
        rewardXp:
          typeof item.rewardXp === 'number' && Number.isFinite(item.rewardXp)
            ? Math.max(0, Math.round(item.rewardXp))
            : 0,
        completed,
        rewardClaimed: Boolean(item.rewardClaimed) && completed,
        iconKey: item.iconKey || 'egg',
      });
    }
  }

  const periodKey =
    typeof rawDaily.periodKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawDaily.periodKey)
      ? rawDaily.periodKey
      : fallback.daily.periodKey;

  const tempState = {
    quests: {
      daily: {
        periodKey,
        quests: sanitizedItems.length > 0 ? sanitizedItems : fallback.daily.quests,
        bonusClaimed: Boolean(rawDaily.bonusClaimed),
        bonusRewardGold:
          typeof rawDaily.bonusRewardGold === 'number' && Number.isFinite(rawDaily.bonusRewardGold)
            ? Math.max(0, Math.round(rawDaily.bonusRewardGold))
            : fallback.daily.bonusRewardGold,
        bonusRewardXp:
          typeof rawDaily.bonusRewardXp === 'number' && Number.isFinite(rawDaily.bonusRewardXp)
            ? Math.max(0, Math.round(rawDaily.bonusRewardXp))
            : fallback.daily.bonusRewardXp,
      },
      totalQuestsCompleted,
      totalDailyBonusesClaimed,
      xp,
    },
  } as FarmGameState;

  return syncQuestsPeriod(tempState, now).quests!;
}

function sanitizeFarmerState(raw: unknown): FarmerState {
  const base = createInitialFarmerState();
  if (typeof raw !== 'object' || raw === null) {
    return base;
  }
  const obj = raw as Partial<FarmerState>;
  const totalXp =
    typeof obj.totalXp === 'number' && Number.isFinite(obj.totalXp)
      ? Math.max(0, Math.floor(obj.totalXp))
      : 0;
  const progress = computeFarmerLevelProgress(totalXp);

  const claimedRewards = Array.isArray(obj.claimedRewards)
    ? Array.from(
        new Set(
          obj.claimedRewards.filter(
            (lvl): lvl is number =>
              typeof lvl === 'number' && Number.isInteger(lvl) && lvl >= 2 && lvl <= progress.level,
          ),
        ),
      ).sort((a, b) => a - b)
    : [];

  const unlockedSet = new Set<string>(base.unlockedCosmeticIds);
  if (Array.isArray(obj.unlockedCosmeticIds)) {
    for (const id of obj.unlockedCosmeticIds) {
      if (typeof id === 'string') {
        const item = getCosmeticById(id, progress.level);
        if (item && item.unlockLevel <= progress.level) {
          unlockedSet.add(id);
        }
      }
    }
  }
  for (const lvl of claimedRewards) {
    const reward = getRewardForLevel(lvl);
    for (const c of reward.cosmetics) {
      unlockedSet.add(c.id);
    }
  }

  const equippedTitleId =
    typeof obj.equippedTitleId === 'string' && unlockedSet.has(obj.equippedTitleId)
      ? obj.equippedTitleId
      : base.equippedTitleId;
  const equippedBadgeId =
    typeof obj.equippedBadgeId === 'string' && unlockedSet.has(obj.equippedBadgeId)
      ? obj.equippedBadgeId
      : null;
  const equippedSignId =
    typeof obj.equippedSignId === 'string' && unlockedSet.has(obj.equippedSignId)
      ? obj.equippedSignId
      : base.equippedSignId;
  const equippedDecorationId =
    typeof obj.equippedDecorationId === 'string' && unlockedSet.has(obj.equippedDecorationId)
      ? obj.equippedDecorationId
      : null;

  const recordedXpTxIds = Array.isArray(obj.recordedXpTxIds)
    ? obj.recordedXpTxIds.filter((id): id is string => typeof id === 'string').slice(-80)
    : [];

  return {
    totalXp,
    level: progress.level,
    claimedRewards,
    unlockedCosmeticIds: Array.from(unlockedSet),
    equippedTitleId,
    equippedBadgeId,
    equippedSignId,
    equippedDecorationId,
    recordedXpTxIds,
  };
}

function sanitizeStarterState(raw: unknown): StarterProgressState {
  if (typeof raw !== 'object' || raw === null) {
    return createDisabledStarterState();
  }
  const obj = raw as Partial<StarterProgressState>;
  const claimedStepIds = Array.isArray(obj.claimedStepIds)
    ? Array.from(
        new Set(
          obj.claimedStepIds.filter(
            (id): id is StarterStepId =>
              typeof id === 'string' && STARTER_STEP_IDS.has(id as StarterStepId),
          ),
        ),
      )
    : [];

  return {
    enabled: Boolean(obj.enabled),
    fastBoostActivated: Boolean(obj.fastBoostActivated),
    fastCyclesRemaining:
      typeof obj.fastCyclesRemaining === 'number' && Number.isFinite(obj.fastCyclesRemaining)
        ? Math.min(STARTER_CONFIG.fastCyclesCount, Math.max(0, Math.floor(obj.fastCyclesRemaining)))
        : 0,
    feedBoughtUnits:
      typeof obj.feedBoughtUnits === 'number' && Number.isFinite(obj.feedBoughtUnits)
        ? Math.max(0, Math.floor(obj.feedBoughtUnits))
        : 0,
    upgradedAnimalCount:
      typeof obj.upgradedAnimalCount === 'number' && Number.isFinite(obj.upgradedAnimalCount)
        ? Math.max(0, Math.floor(obj.upgradedAnimalCount))
        : 0,
    claimedStepIds,
    dismissed: Boolean(obj.dismissed),
  };
}

/**
 * Kalıcı depolama adaptörü:
 * v1, v2, v3 kayıtlarını veri kaybı olmadan v4 yapısına aktarır.
 */
export function loadGameState(): FarmGameState {
  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<FarmGameState>;
      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        (parsed.version === 2 || parsed.version === 3 || parsed.version === GAME_STATE_VERSION) &&
        typeof parsed.gold === 'number' &&
        typeof parsed.feedStock === 'number'
      ) {
        const lastTickAt =
          typeof parsed.lastTickAt === 'number' && Number.isFinite(parsed.lastTickAt)
            ? parsed.lastTickAt
            : Date.now();

        const animals = sanitizeNumberRecord(parsed.animals, Object.values(AnimalId), 0);
        for (const k of Object.values(AnimalId)) {
          animals[k] = Math.floor(animals[k]);
        }

        const animalRoster = sanitizeRoster(parsed.animalRoster, animals, lastTickAt);
        for (const k of Object.values(AnimalId)) {
          animals[k] = animalRoster[k].length;
        }

        const products = sanitizeNumberRecord(parsed.products, Object.values(ProductId), 0);
        for (const k of Object.values(ProductId)) {
          products[k] = Math.floor(products[k]);
        }

        const qualityProducts = sanitizeNumberRecord(
          parsed.qualityProducts,
          Object.values(ProductId),
          0,
        );
        for (const k of Object.values(ProductId)) {
          qualityProducts[k] = Math.floor(qualityProducts[k]);
        }

        const deliStock = sanitizeNumberRecord(parsed.deliStock, Object.values(DeliProductId), 0);
        for (const k of Object.values(DeliProductId)) {
          deliStock[k] = Math.floor(deliStock[k]);
        }

        const qualityDeliStock = sanitizeNumberRecord(
          parsed.qualityDeliStock,
          Object.values(DeliProductId),
          0,
        );
        for (const k of Object.values(DeliProductId)) {
          qualityDeliStock[k] = Math.floor(qualityDeliStock[k]);
        }

        const upgrades = sanitizeNumberRecord(parsed.upgrades, Object.values(UpgradeId), 0);
        for (const k of Object.values(UpgradeId)) {
          if (k === UpgradeId.NURSERY_CAPACITY) {
            upgrades[k] = Math.max(0, Math.floor(upgrades[k]));
          } else {
            upgrades[k] = Math.max(1, Math.floor(upgrades[k]));
          }
        }

        const farmExpansionLevel =
          typeof parsed.farmExpansionLevel === 'number' && Number.isFinite(parsed.farmExpansionLevel)
            ? Math.min(FARM_EXPANSION_TIERS.length, Math.max(1, Math.floor(parsed.farmExpansionLevel)))
            : 1;

        const sanitizedGold = Math.max(0, Math.floor(parsed.gold));
        const now = Date.now();
        const themeMode: ThemeMode = parsed.themeMode === 'night' ? 'night' : 'day';
        const recordedTxIds = Array.isArray(parsed.recordedTxIds)
          ? parsed.recordedTxIds.filter((id): id is string => typeof id === 'string').slice(-40)
          : [];

        return {
          version: GAME_STATE_VERSION,
          gold: sanitizedGold,
          feedStock: Math.max(0, parsed.feedStock),
          premiumFeedStock:
            typeof parsed.premiumFeedStock === 'number' && Number.isFinite(parsed.premiumFeedStock)
              ? Math.max(0, parsed.premiumFeedStock)
              : 0,
          feedPreference: parsed.feedPreference === 'premium' ? 'premium' : 'standard',
          animals,
          animalRoster,
          animalProgress: sanitizeNumberRecord(parsed.animalProgress, Object.values(AnimalId), 0, 1),
          animalPremiumProgress: sanitizeNumberRecord(
            parsed.animalPremiumProgress,
            Object.values(AnimalId),
            0,
            1,
          ),
          productCarry: sanitizeNumberRecord(parsed.productCarry, Object.values(AnimalId), 0, 1),
          qualityCarry: sanitizeNumberRecord(parsed.qualityCarry, Object.values(AnimalId), 0, 1),
          products,
          qualityProducts,
          deliStock,
          qualityDeliStock,
          offspring: sanitizeOffspring(parsed.offspring, lastTickAt),
          upgrades,
          farmExpansionLevel,
          totalGoldEarned: Math.max(0, Math.floor(parsed.totalGoldEarned ?? 0)),
          totalProductsProduced: Math.max(0, Math.floor(parsed.totalProductsProduced ?? 0)),
          totalProductsSold: Math.max(0, Math.floor(parsed.totalProductsSold ?? 0)),
          soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
          lastTickAt,
          history: Array.isArray(parsed.history) ? parsed.history.slice(0, 20) : [],
          achievements: sanitizeAchievements(parsed.achievements, lastTickAt),
          achievementStats: sanitizeAchievementStats(parsed.achievementStats, sanitizedGold, animals),
          quests: sanitizeQuestsState(parsed.quests, now),
          economyLedger: sanitizeEconomyLedger(parsed.economyLedger, now),
          recordedTxIds,
          themeMode,
          farmer: sanitizeFarmerState(parsed.farmer),
          starter: sanitizeStarterState(parsed.starter),
        };
      }
    }

    // Migrate Phase 1 (v1) save smoothly if present
    const rawV1 = window.localStorage.getItem(LEGACY_STORAGE_KEY_V1);
    if (rawV1) {
      const v1 = JSON.parse(rawV1) as {
        gold?: number;
        feedStock?: number;
        chickens?: Record<string, number>;
        eggStock?: number;
        cycleProgress?: number;
        totalEggsProduced?: number;
        totalEggsSold?: number;
        totalGoldEarned?: number;
        soundEnabled?: boolean;
        lastTickAt?: number;
      };
      if (typeof v1 === 'object' && v1 !== null && typeof v1.gold === 'number') {
        const tickAt = typeof v1.lastTickAt === 'number' ? v1.lastTickAt : Date.now();
        const base = createInitialGameState(tickAt);
        base.gold = Math.max(0, Math.floor(v1.gold));
        base.feedStock = Math.max(0, v1.feedStock ?? base.feedStock);
        const manisaCount = Math.max(
          0,
          Math.floor(v1.chickens?.[AnimalId.MANISA_CHICKEN] ?? 0),
        );
        base.animals[AnimalId.MANISA_CHICKEN] = manisaCount;
        base.animalRoster[AnimalId.MANISA_CHICKEN] = Array.from({ length: manisaCount }, () =>
          createAnimalInstance(AnimalId.MANISA_CHICKEN, tickAt, 1),
        );
        base.animalProgress[AnimalId.MANISA_CHICKEN] =
          typeof v1.cycleProgress === 'number' ? Math.max(0, Math.min(0.99, v1.cycleProgress)) : 0;
        base.products[ProductId.EGG] = Math.max(0, Math.floor(v1.eggStock ?? 0));
        base.totalProductsProduced = Math.max(0, Math.floor(v1.totalEggsProduced ?? 0));
        base.totalProductsSold = Math.max(0, Math.floor(v1.totalEggsSold ?? 0));
        base.totalGoldEarned = Math.max(0, Math.floor(v1.totalGoldEarned ?? 0));
        base.soundEnabled = typeof v1.soundEnabled === 'boolean' ? v1.soundEnabled : true;
        base.achievementStats = sanitizeAchievementStats(undefined, base.gold, base.animals);
        base.starter = createDisabledStarterState();
        base.quests = createInitialQuestsState(Date.now(), false);
        saveGameState(base);
        return base;
      }
    }

    return createInitialGameState();
  } catch {
    return createInitialGameState();
  }
}

export function saveGameState(state: FarmGameState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function clearGameState(): FarmGameState {
  const fresh = createInitialGameState(Date.now());
  saveGameState(fresh);
  return fresh;
}
