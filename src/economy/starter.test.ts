import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateAchievements } from './achievements';
import {
  ANIMAL_CATALOG,
  GAME_BALANCE_CONFIG,
  LEGACY_STORAGE_KEY_V1,
  STARTER_CONFIG,
  STORAGE_KEY,
} from './config';
import { recordGoldTransaction } from './economyStats';
import {
  advanceSimulation,
  buyAnimal,
  buyFeed,
  computeEconomyMetrics,
  craftDeliProduct,
  createInitialGameState,
  sellDeliProduct,
  sellProduct,
  upgradeAnimalInstance,
} from './engine';
import { grantFarmerXp } from './farmerProfile';
import {
  advanceQuestsProgress,
  claimDailyBonus,
  claimQuestReward,
  createQuestPeriodState,
  QUEST_TEMPLATES,
} from './quests';
import {
  claimStarterStepReward,
  getEffectiveAnimalCycleSeconds,
  getFastBoostedCoopSpeciesIds,
  getStarterStepViewModels,
} from './starter';
import { loadGameState } from '../services/storage';
import { AnimalId, DeliProductId, ProductId } from '../types/game';

const T0 = new Date(2026, 4, 20, 10, 0, 0).getTime();

test('B1. Başlangıç oyuncusu ilk tavuk + yem alımından sonra parasız kalmaz ve ilk hasat 3 dk sürer', () => {
  const initial = createInitialGameState(T0);
  assert.equal(initial.gold, GAME_BALANCE_CONFIG.startingGold); // 320
  assert.equal(initial.feedStock, GAME_BALANCE_CONFIG.startingFeed); // 45
  assert.equal(initial.starter?.enabled, true);

  const buy2 = buyAnimal(initial, AnimalId.MANISA_CHICKEN, 2, T0 + 20_000);
  assert.equal(buy2.ok, true);
  assert.equal(buy2.state.gold, 120);
  assert.equal(buy2.state.starter?.fastBoostActivated, true);
  assert.equal(buy2.state.starter?.fastCyclesRemaining, STARTER_CONFIG.fastCyclesCount);
  assert.equal(
    getEffectiveAnimalCycleSeconds(buy2.state, AnimalId.MANISA_CHICKEN),
    STARTER_CONFIG.fastCoopCycleSeconds,
  );

  // Yem alsa bile elinde anlamlı miktarda altın kalır
  const buy15Feed = buyFeed(buy2.state, 15, 'standard', T0 + 40_000);
  assert.equal(buy15Feed.ok, true);
  assert.equal(buy15Feed.state.gold, 90);
  assert.equal(buy15Feed.state.feedStock, 60);

  // 3 dakika (180 sn) sonra ilk yumurtalar üretilir
  const firstHarvest = advanceSimulation(buy15Feed.state, T0 + 40_000 + 180_000);
  assert.equal(firstHarvest.producedNow, 2);
  assert.equal(firstHarvest.state.products[ProductId.EGG], 2);
  assert.equal(firstHarvest.state.starter?.fastCyclesRemaining, STARTER_CONFIG.fastCyclesCount - 1);
});

test('B2. 30 dakikalık örnek başlangıç simülasyonu: gelir, gider, yem, hasat, hedefler ve normal süreye dönüş', () => {
  const timeline: string[] = [];
  let state = createInitialGameState(T0);

  const stepSim = (atTime: number) => {
    const sim = advanceSimulation(state, atTime);
    state = sim.state;
    if (sim.producedNow > 0) {
      state = advanceQuestsProgress(state, { collect_products: sim.producedNow }, atTime).state;
      state = grantFarmerXp(state, {
        txId: `sim-prod:${state.lastTickAt}:${sim.producedNow}`,
        actionType: 'collect_products',
        count: sim.producedNow,
        timestamp: atTime,
      }).state;
    }
    return sim.producedNow;
  };

  // t = 00:30 — 2 Manisa Tavuğu al (-200 Altın)
  let res = buyAnimal(state, AnimalId.MANISA_CHICKEN, 2, T0 + 30_000);
  assert.equal(res.ok, true);
  state = recordGoldTransaction(res.state, {
    txId: 'sim-buy-2chickens',
    amount: -200,
    category: 'animal_purchases',
    timestamp: T0 + 30_000,
  });
  state = grantFarmerXp(state, {
    txId: 'sim-xp-buy-2',
    actionType: 'buy_animal',
    count: 2,
    timestamp: T0 + 30_000,
  }).state;
  timeline.push(`00:30 2 Manisa Tavuğu alındı -> Altın: ${state.gold}`);

  // Adım 1 ödülü (+30 Altın, +20 XP)
  res = claimStarterStepReward(state, 'buy_first_chickens', T0 + 35_000);
  assert.equal(res.ok, true);
  state = res.state;
  assert.equal(state.gold, 150);

  // t = 01:00 — 15 birim yem al (-30 Altın) + Adım 2 ödülü (+25 Altın)
  stepSim(T0 + 60_000);
  res = buyFeed(state, 15, 'standard', T0 + 60_000);
  assert.equal(res.ok, true);
  state = recordGoldTransaction(res.state, {
    txId: 'sim-buy-feed',
    amount: -30,
    category: 'feed_purchases',
    timestamp: T0 + 60_000,
  });
  state = advanceQuestsProgress(state, { buy_feed: 15 }, T0 + 60_000).state;
  res = claimStarterStepReward(state, 'buy_starter_feed', T0 + 65_000);
  assert.equal(res.ok, true);
  state = res.state;
  assert.equal(state.gold, 145);
  timeline.push(`01:00 15 yem alındı + Adım 2 ödülü -> Altın: ${state.gold}, Yem: ${state.feedStock}`);

  // t = 01:15 — 3. Manisa Tavuğunu al (-100 Altın)
  stepSim(T0 + 75_000);
  res = buyAnimal(state, AnimalId.MANISA_CHICKEN, 1, T0 + 75_000);
  assert.equal(res.ok, true);
  state = recordGoldTransaction(res.state, {
    txId: 'sim-buy-3rd',
    amount: -100,
    category: 'animal_purchases',
    timestamp: T0 + 75_000,
  });
  state = grantFarmerXp(state, {
    txId: 'sim-xp-buy-3rd',
    actionType: 'buy_animal',
    count: 1,
    timestamp: T0 + 75_000,
  }).state;
  assert.equal(state.gold, 45);

  // t = 03:30 — 1. Hızlı Hasat (ilk tavuk alımından 3 dk sonra -> +3 Yumurta)
  const p1 = stepSim(T0 + 3 * 60_000 + 30_000);
  assert.equal(p1, 3);
  timeline.push(`03:30 1. Hasat -> +${p1} yumurta (Toplam: ${state.products[ProductId.EGG]})`);

  // t = 06:30 — 2. Hızlı Hasat (+3 Yumurta -> toplam 6 yumurta!)
  const p2 = stepSim(T0 + 6 * 60_000 + 30_000);
  assert.equal(p2, 3);
  assert.equal(state.products[ProductId.EGG], 6);

  // Adım 3 ödülü (+35 Altın, +25 XP)
  res = claimStarterStepReward(state, 'first_harvest', T0 + 6 * 60_000 + 35_000);
  assert.equal(res.ok, true);
  state = res.state;
  timeline.push(`06:35 2. Hasat + Adım 3 ödülü -> Yumurta: 6, Altın: ${state.gold}`);

  // t = 07:00 — Şarküteride 6'lı Yumurta Kolisi hazırla ve sat (+42 Altın) + Adım 4 ödülü (+45 Altın)
  stepSim(T0 + 7 * 60_000);
  res = craftDeliProduct(state, DeliProductId.EGG_CARTON, 1, T0 + 7 * 60_000);
  assert.equal(res.ok, true);
  state = evaluateAchievements(res.state, T0 + 7 * 60_000, { deliCrafted: 1 }).state;
  state = advanceQuestsProgress(state, { craft_deli: 1 }, T0 + 7 * 60_000).state;
  state = grantFarmerXp(state, {
    txId: 'sim-craft-1',
    actionType: 'craft_deli',
    count: 1,
    timestamp: T0 + 7 * 60_000,
  }).state;

  stepSim(T0 + 7 * 60_000 + 10_000);
  res = sellDeliProduct(state, DeliProductId.EGG_CARTON, 1, T0 + 7 * 60_000 + 10_000);
  assert.equal(res.ok, true);
  state = recordGoldTransaction(res.state, {
    txId: 'sim-sell-deli-1',
    amount: 42,
    category: 'deli_sales',
    timestamp: T0 + 7 * 60_000 + 10_000,
  });
  state = advanceQuestsProgress(state, { sell_products: 1 }, T0 + 7 * 60_000 + 10_000).state;
  state = grantFarmerXp(state, {
    txId: 'sim-xp-sell-deli-1',
    actionType: 'sell_products',
    count: 1,
    timestamp: T0 + 7 * 60_000 + 10_000,
  }).state;

  res = claimStarterStepReward(state, 'first_sale_or_deli', T0 + 7 * 60_000 + 15_000);
  assert.equal(res.ok, true);
  state = res.state;
  timeline.push(`07:15 Şarküteri satışı (+42) + Adım 4 (+45) -> Altın: ${state.gold}, Sv.${state.farmer?.level}`);

  // Çiftçi Seviyesi 2'ye ulaşmış ve seviye ödülünü almış olmalı
  assert.ok((state.farmer?.level ?? 1) >= 2);

  // t = 08:00 — Bir tavuğu Sv.2'ye yükselt (-45 Altın) + Adım 5 ödülü (+50 Altın)
  stepSim(T0 + 8 * 60_000);
  const firstChickenId = state.animalRoster[AnimalId.MANISA_CHICKEN][0].id;
  res = upgradeAnimalInstance(state, AnimalId.MANISA_CHICKEN, firstChickenId, T0 + 8 * 60_000);
  assert.equal(res.ok, true);
  state = recordGoldTransaction(res.state, {
    txId: 'sim-up-1',
    amount: -45,
    category: 'animal_care_breeding',
    timestamp: T0 + 8 * 60_000,
  });
  state = advanceQuestsProgress(state, { upgrade_animal: 1 }, T0 + 8 * 60_000).state;
  state = grantFarmerXp(state, {
    txId: 'sim-xp-up-1',
    actionType: 'upgrade_animal',
    count: 1,
    timestamp: T0 + 8 * 60_000,
  }).state;
  res = claimStarterStepReward(state, 'first_animal_upgrade', T0 + 8 * 60_000 + 5_000);
  assert.equal(res.ok, true);
  state = res.state;
  timeline.push(`08:05 Tavuk Sv.2 yükseltildi + Adım 5 (+50) -> Altın: ${state.gold}`);

  // t = 09:30 — 3. Hızlı Hasat (+3 Yumurta)
  const p3 = stepSim(T0 + 9 * 60_000 + 30_000);
  assert.equal(p3, 3);

  // t = 10:30 — 4. hayvan olarak 1x Zibrit Tavuğu al (-160 Altın) + Adım 6 ödülü (+75 Altın)
  stepSim(T0 + 10 * 60_000 + 30_000);
  res = buyAnimal(state, AnimalId.ZIBRIT_CHICKEN, 1, T0 + 10 * 60_000 + 30_000);
  assert.equal(res.ok, true);
  state = recordGoldTransaction(res.state, {
    txId: 'sim-buy-zibrit',
    amount: -160,
    category: 'animal_purchases',
    timestamp: T0 + 10 * 60_000 + 30_000,
  });
  state = grantFarmerXp(state, {
    txId: 'sim-xp-zibrit',
    actionType: 'buy_animal',
    count: 1,
    timestamp: T0 + 10 * 60_000 + 30_000,
  }).state;
  res = claimStarterStepReward(state, 'expand_starter_flock', T0 + 10 * 60_000 + 35_000);
  assert.equal(res.ok, true);
  state = res.state;
  timeline.push(`10:35 Zibrit Tavuğu alındı + Adım 6 (+75) -> Altın: ${state.gold}, Sv.${state.farmer?.level}`);

  // Aynı başlangıç adımı ikinci kez alınamamalı
  const repeatClaim = claimStarterStepReward(state, 'expand_starter_flock', T0 + 10 * 60_000 + 40_000);
  assert.equal(repeatClaim.ok, false);

  // t = 12:30 ve t = 13:30 — Kalan hızlı döngüler tamamlanır -> toplam >= 13 yumurta üretilmiş olur
  stepSim(T0 + 12 * 60_000 + 30_000);
  stepSim(T0 + 13 * 60_000 + 30_000);
  assert.equal(state.starter?.fastCyclesRemaining, 0);
  // Hızlı başlangıç bittikten sonra normal süreye dönüş doğrulanmalı!
  assert.equal(
    getEffectiveAnimalCycleSeconds(state, AnimalId.MANISA_CHICKEN),
    ANIMAL_CATALOG[AnimalId.MANISA_CHICKEN].cycleSeconds,
  );
  assert.equal(
    getEffectiveAnimalCycleSeconds(state, AnimalId.ZIBRIT_CHICKEN),
    ANIMAL_CATALOG[AnimalId.ZIBRIT_CHICKEN].cycleSeconds,
  );

  // t = 17:00 — Üretilen yumurtaları sat (+5 Altın/adet) ve günlük görevleri kontrol et
  stepSim(T0 + 17 * 60_000);
  const eggCountToSell = state.products[ProductId.EGG];
  assert.ok(eggCountToSell >= 6);
  res = sellProduct(state, ProductId.EGG, eggCountToSell, 'standard', T0 + 17 * 60_000);
  assert.equal(res.ok, true);
  state = recordGoldTransaction(res.state, {
    txId: 'sim-sell-eggs',
    amount: eggCountToSell * 5,
    category: 'product_sales',
    timestamp: T0 + 17 * 60_000,
  });
  state = advanceQuestsProgress(state, { sell_products: eggCountToSell }, T0 + 17 * 60_000).state;
  state = grantFarmerXp(state, {
    txId: 'sim-xp-sell-eggs',
    actionType: 'sell_products',
    count: eggCountToSell,
    timestamp: T0 + 17 * 60_000,
  }).state;

  // Tamamlanan günlük görev ödüllerini al
  for (const q of state.quests!.daily.quests) {
    if (q.completed && !q.rewardClaimed) {
      const cq = claimQuestReward(state, q.templateId, T0 + 18 * 60_000);
      assert.equal(cq.ok, true);
      state = cq.state;
      state = grantFarmerXp(state, {
        txId: `sim-qxp:${q.templateId}`,
        actionType: 'complete_daily_quest',
        count: 1,
        timestamp: T0 + 18 * 60_000,
      }).state;
    }
  }
  if (state.quests!.daily.quests.every((q) => q.completed)) {
    const db = claimDailyBonus(state, T0 + 18 * 60_000 + 1000);
    assert.equal(db.ok, true);
    state = db.state;
  }

  // t = 30:00 — 30. dakikaya kadar normal üretim devam eder (hiçbir donma/tıkanma olmaz)
  stepSim(T0 + 30 * 60_000);
  state = evaluateAchievements(state, T0 + 30 * 60_000).state;

  const starterVms = getStarterStepViewModels(state);
  assert.equal(starterVms.every((v) => v.claimed), true);
  assert.ok(state.gold >= 300, `30. dakika sonunda sağlıklı altın rezervi olmalı, gerçek: ${state.gold}`);
  assert.ok((state.farmer?.level ?? 1) >= 3, `30. dakikada Çiftçi Seviyesi en az 3 olmalı, gerçek: ${state.farmer?.level}`);
  assert.ok(state.totalProductsProduced >= 12);
  assert.ok(state.quests!.daily.quests.filter((q) => q.completed).length >= 3);
  assert.equal(timeline.length >= 5, true);
});

test('B3. Eski kayıtlar (v3/v4 starter olmadan) başlangıç bonusu almaz ve yeni oyuncu kaydı kapanıp açılınca korunur', () => {
  // 1) Eski kayıt starter alanına sahip değildir -> enabled: false gelmeli, normal süre korunmalı
  const legacySave = {
    version: 3,
    gold: 250,
    feedStock: 30,
    animals: { [AnimalId.MANISA_CHICKEN]: 2 },
    lastTickAt: T0,
    history: [],
  };

  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(legacySave) : null),
      setItem: () => {},
    },
  };

  const loadedLegacy = loadGameState();
  assert.equal(loadedLegacy.gold, 250);
  assert.equal(loadedLegacy.feedStock, 30);
  assert.equal(loadedLegacy.starter?.enabled, false);
  assert.equal(loadedLegacy.starter?.fastCyclesRemaining, 0);
  assert.equal(
    getEffectiveAnimalCycleSeconds(loadedLegacy, AnimalId.MANISA_CHICKEN),
    ANIMAL_CATALOG[AnimalId.MANISA_CHICKEN].cycleSeconds,
  );

  // 2) Yeni oyuncu oynayıp kapattığında starter durumu birebir korunur
  let newPlayer = createInitialGameState(T0);
  newPlayer = buyAnimal(newPlayer, AnimalId.MANISA_CHICKEN, 2, T0 + 10_000).state;
  newPlayer = advanceSimulation(newPlayer, T0 + 10_000 + 180_000).state; // 1 hızlı döngü bitti -> 4 kaldı

  const serialized = JSON.stringify(newPlayer);
  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => (k === STORAGE_KEY ? serialized : null),
      setItem: () => {},
    },
  };

  const reloaded = loadGameState();
  assert.equal(reloaded.starter?.enabled, true);
  assert.equal(reloaded.starter?.fastBoostActivated, true);
  assert.equal(reloaded.starter?.fastCyclesRemaining, 4);
  assert.equal(reloaded.products[ProductId.EGG], 2);
});

test('B4. Başlangıç rehberi ve hızlı döngü arayüzü Gündüz ve Gece modunda SSR hatasız render edilir', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { GameProvider } = await import('../context/GameContext');
  const { FarmHomeView } = await import('../components/FarmHomeView');
  const { HousingView } = await import('../components/HousingView');

  let sample = createInitialGameState(Date.now());
  sample = buyAnimal(sample, AnimalId.MANISA_CHICKEN, 2, Date.now()).state;

  for (const mode of ['day', 'night'] as const) {
    sample.themeMode = mode;
    (globalThis as Record<string, unknown>).window = {
      localStorage: {
        getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(sample) : null),
        setItem: () => {},
      },
    };

    const html = renderToStaticMarkup(
      React.createElement(
        GameProvider,
        null,
        React.createElement(FarmHomeView),
        React.createElement(HousingView),
      ),
    );

    assert.ok(html.includes('İlk 30 Dakika Başlangıç Rehberi'));
    assert.ok(html.includes('Hızlı İlk Hasat Aktif'));
    assert.ok(html.includes('başlangıç döngüsü'));
    assert.ok(html.includes('/5 hak'));
  }
});

test('B5. Eski kayıtlarda görev verisi yoksa normal görev havuzu gelir; yeni kayıt başlangıç görevlerini alır; mevcut görevler korunur', () => {
  const normalTargetsById = new Map(QUEST_TEMPLATES.map((t) => [t.id, t.target]));
  const todayNow = Date.now();

  // 1) v2/v3/v4 eski kayıt (quests alanı yok) -> normal görev havuzu gelmeli, değerler korunmalı
  for (const version of [2, 3, 4]) {
    const legacy = {
      version,
      gold: 480,
      feedStock: 22,
      animals: { [AnimalId.MANISA_CHICKEN]: 3 },
      totalProductsProduced: 45,
      farmer: { totalXp: 190, level: 2, claimedRewards: [2], unlockedCosmeticIds: ['title_new_farmer', 'sign_classic', 'title_apprentice', 'badge_sprout'], recordedXpTxIds: [] },
      lastTickAt: todayNow - 60_000,
      history: [],
    };
    (globalThis as Record<string, unknown>).window = {
      localStorage: {
        getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(legacy) : null),
        setItem: () => {},
      },
    };
    const loaded = loadGameState();
    assert.equal(loaded.gold, 480);
    assert.equal(loaded.feedStock, 22);
    assert.equal(loaded.totalProductsProduced, 45);
    assert.equal(loaded.farmer?.totalXp, 190);
    assert.equal(loaded.starter?.enabled, false);
    for (const q of loaded.quests!.daily.quests) {
      assert.equal(q.target, normalTargetsById.get(q.templateId), `v${version} eski kayıt normal hedef almalı (${q.templateId})`);
    }
  }

  // 2) v1 eski kayıt -> normal görev havuzu gelmeli, veriler korunmalı
  const legacyV1 = {
    gold: 175,
    feedStock: 14,
    chickens: { [AnimalId.MANISA_CHICKEN]: 2 },
    eggStock: 7,
    totalEggsProduced: 31,
    totalEggsSold: 24,
    totalGoldEarned: 120,
    lastTickAt: todayNow - 60_000,
  };
  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => (k === LEGACY_STORAGE_KEY_V1 ? JSON.stringify(legacyV1) : null),
      setItem: () => {},
    },
  };
  const loadedV1 = loadGameState();
  assert.equal(loadedV1.gold, 175);
  assert.equal(loadedV1.feedStock, 14);
  assert.equal(loadedV1.products[ProductId.EGG], 7);
  assert.equal(loadedV1.totalProductsProduced, 31);
  assert.equal(loadedV1.starter?.enabled, false);
  for (const q of loadedV1.quests!.daily.quests) {
    assert.equal(q.target, normalTargetsById.get(q.templateId), `v1 eski kayıt normal hedef almalı (${q.templateId})`);
  }

  // 3) Mevcut görev kaydı bulunan save yeniden oluşturulmaz, ilerleme korunur
  const todayPeriod = createQuestPeriodState(loadedV1.quests!.daily.periodKey, 'daily', false);
  todayPeriod.quests[0].progress = 2;
  const saveWithQuests = {
    version: 4,
    gold: 600,
    feedStock: 35,
    animals: { [AnimalId.MANISA_CHICKEN]: 2 },
    quests: {
      daily: todayPeriod,
      totalQuestsCompleted: 3,
      totalDailyBonusesClaimed: 1,
      xp: 90,
    },
    lastTickAt: todayNow - 30_000,
    history: [],
  };
  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(saveWithQuests) : null),
      setItem: () => {},
    },
  };
  const preserved = loadGameState();
  assert.equal(preserved.quests!.daily.quests[0].templateId, todayPeriod.quests[0].templateId);
  assert.equal(preserved.quests!.daily.quests[0].progress, 2);
  assert.equal(preserved.quests!.totalQuestsCompleted, 3);

  // 4) Yeni oluşturulan çiftlik başlangıç dostu görevleri almalı
  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: () => null,
      setItem: () => {},
    },
  };
  const brandNew = loadGameState();
  assert.equal(brandNew.gold, 320);
  assert.equal(brandNew.feedStock, 45);
  assert.equal(brandNew.starter?.enabled, true);
  const allowedStarterIds = new Set([
    'daily_collect_products',
    'daily_sell_products',
    'daily_buy_feed',
    'daily_upgrade_animal',
    'daily_craft_deli',
  ]);
  for (const q of brandNew.quests!.daily.quests) {
    assert.equal(allowedStarterIds.has(q.templateId), true);
  }
});

test('B6. Birden fazla tavuk türü aynı anda üretim tamamladığında toplam hızlı hak 5 ile sınırlıdır ve 0 altına düşmez', () => {
  // 1x Manisa + 1x Zibrit aynı anda başlıyor
  let state = createInitialGameState(T0);
  state = buyAnimal(state, AnimalId.MANISA_CHICKEN, 1, T0 + 1_000).state;
  state = buyAnimal(state, AnimalId.ZIBRIT_CHICKEN, 1, T0 + 1_000).state;
  assert.equal(state.starter?.fastCyclesRemaining, 5);

  // 1. tur (t = +180s): her iki tür de tamamlanır -> deterministik olarak 2 hak düşer (5 -> 3)
  let sim = advanceSimulation(state, T0 + 1_000 + 180_000);
  state = sim.state;
  assert.equal(sim.producedNow, 2);
  assert.equal(state.starter?.fastCyclesRemaining, 3);

  // 2. tur (t = +360s): her iki tür de tamamlanır -> 2 hak daha düşer (3 -> 1)
  sim = advanceSimulation(state, T0 + 1_000 + 360_000);
  state = sim.state;
  assert.equal(sim.producedNow, 2);
  assert.equal(state.starter?.fastCyclesRemaining, 1);

  // Kalan 1 hak varken deterministik olarak yalnızca katalogdaki ilk aktif tür (Manisa) hızlı çalışır
  const boosted = getFastBoostedCoopSpeciesIds(state);
  assert.equal(boosted.size, 1);
  assert.equal(boosted.has(AnimalId.MANISA_CHICKEN), true);
  assert.equal(boosted.has(AnimalId.ZIBRIT_CHICKEN), false);
  assert.equal(getEffectiveAnimalCycleSeconds(state, AnimalId.MANISA_CHICKEN), 180);
  assert.equal(
    getEffectiveAnimalCycleSeconds(state, AnimalId.ZIBRIT_CHICKEN),
    ANIMAL_CATALOG[AnimalId.ZIBRIT_CHICKEN].cycleSeconds,
  );

  // 3. tur (t = +540s): Manisa son 1 hakkı tüketir (1 -> 0, yalnızca +1 yumurta); Zibrit normal hızında ilerler
  sim = advanceSimulation(state, T0 + 1_000 + 540_000);
  state = sim.state;
  assert.equal(sim.producedNow, 1); // toplam 5 hızlı tur tamamlandı (2 + 2 + 1 = 5), 6. değil!
  assert.equal(state.starter?.fastCyclesRemaining, 0);
  assert.ok((state.animalProgress[AnimalId.ZIBRIT_CHICKEN] || 0) > 0 && (state.animalProgress[AnimalId.ZIBRIT_CHICKEN] || 0) < 0.1);

  // Beş hak bittikten sonra hiçbir kümes hızlı üretimden yararlanmaz
  assert.equal(
    getEffectiveAnimalCycleSeconds(state, AnimalId.MANISA_CHICKEN),
    ANIMAL_CATALOG[AnimalId.MANISA_CHICKEN].cycleSeconds,
  );
  assert.equal(
    getEffectiveAnimalCycleSeconds(state, AnimalId.ZIBRIT_CHICKEN),
    ANIMAL_CATALOG[AnimalId.ZIBRIT_CHICKEN].cycleSeconds,
  );

  // 180s daha geçtiğinde artık hiçbir tür 3 dakikada yumurta üretmez
  const afterNormal = advanceSimulation(state, T0 + 1_000 + 720_000);
  assert.equal(afterNormal.producedNow, 0);
  assert.equal(afterNormal.state.starter?.fastCyclesRemaining, 0);
});

test('B7. Hızlı üretim sırasında çıkış-giriş ve çevrimdışı yakalama fazladan hak üretmez, normal üretime geçer', () => {
  let state = createInitialGameState(T0);
  state = buyAnimal(state, AnimalId.MANISA_CHICKEN, 2, T0 + 5_000).state;
  state = advanceSimulation(state, T0 + 5_000 + 360_000).state; // 2 hızlı döngü bitti -> 3 kaldı
  assert.equal(state.starter?.fastCyclesRemaining, 3);
  assert.equal(state.products[ProductId.EGG], 4);

  // Kaydedip yeniden yükle
  const saved = JSON.stringify(state);
  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => (k === STORAGE_KEY ? saved : null),
      setItem: () => {},
    },
  };
  const reloaded = loadGameState();
  assert.equal(reloaded.starter?.fastCyclesRemaining, 3);

  // 1 saat çevrimdışı kalınmış olsun: kalan 3 hızlı döngü (9 dk = 540s -> +6 yumurta) + kalan 51 dk normal hız
  // 51 dk < 60 dk olduğu için toplam 3 döngü tamamlanmış olmalı, fazladan hak üretilmemeli!
  const afterOffline = advanceSimulation(reloaded, T0 + 5_000 + 360_000 + 3_600_000);
  assert.equal(afterOffline.state.starter?.fastCyclesRemaining, 0);
  assert.equal(afterOffline.producedNow, 6);
  assert.equal(afterOffline.state.products[ProductId.EGG], 10);
  assert.equal(
    getEffectiveAnimalCycleSeconds(afterOffline.state, AnimalId.MANISA_CHICKEN),
    ANIMAL_CATALOG[AnimalId.MANISA_CHICKEN].cycleSeconds,
  );
});

test('B8. Hızlı üretim ve normal üretim sırasında ekonomi ve yem göstergeleri gerçek süreyle eşleşir', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { GameProvider } = await import('../context/GameContext');
  const { HousingView } = await import('../components/HousingView');
  const { FeedDepotView } = await import('../components/FeedDepotView');

  // 1) Hızlı başlangıç aktifken (2x Manisa @ 180s -> 20 döngü/sa * 2 = 40 yem/sa)
  let state = createInitialGameState(Date.now());
  state = buyAnimal(state, AnimalId.MANISA_CHICKEN, 2, Date.now()).state;

  const fastMetrics = computeEconomyMetrics(state);
  assert.equal(fastMetrics.feedPerHour, 40); // 2 * 1 * (3600/180)
  assert.equal(fastMetrics.grossGoldPerHour, 200); // 40 yumurta/sa * 5 altın
  assert.equal(fastMetrics.netGoldPerHour, 120); // 200 - 40*2
  assert.equal(fastMetrics.estimatedFeedSecondsLeft, 4050); // 45 / (40/3600)

  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(state) : null),
      setItem: () => {},
    },
  };
  const fastHtml = renderToStaticMarkup(
    React.createElement(
      GameProvider,
      null,
      React.createElement(HousingView),
      React.createElement(FeedDepotView),
    ),
  );
  assert.ok(fastHtml.includes('40/sa'));
  assert.ok(fastHtml.includes('40 / sa'));
  assert.ok(fastHtml.includes('5/5 hak'));

  // 2) 5 hızlı döngü bittikten sonra (normal 3600s -> 2 yem/sa)
  const afterFive = advanceSimulation(state, state.lastTickAt + 5 * 180_000).state;
  assert.equal(afterFive.starter?.fastCyclesRemaining, 0);

  const normalMetrics = computeEconomyMetrics(afterFive);
  assert.equal(normalMetrics.feedPerHour, 2);
  assert.equal(normalMetrics.grossGoldPerHour, 10);
  assert.equal(normalMetrics.netGoldPerHour, 6);
  assert.equal(normalMetrics.estimatedFeedSecondsLeft, Math.floor(afterFive.feedStock / (2 / 3600)));

  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(afterFive) : null),
      setItem: () => {},
    },
  };
  const normalHtml = renderToStaticMarkup(
    React.createElement(
      GameProvider,
      null,
      React.createElement(HousingView),
      React.createElement(FeedDepotView),
    ),
  );
  assert.ok(normalHtml.includes('2/sa'));
  assert.ok(normalHtml.includes('2 / sa'));
  assert.equal(normalHtml.includes('başlangıç döngüsü'), false);
});
