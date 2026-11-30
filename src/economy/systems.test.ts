import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateAchievements } from './achievements';
import { STORAGE_KEY } from './config';
import {
  compute7DayEconomySummary,
  getLocalDateKey,
  pruneEconomyLedger,
  recordGoldTransaction,
} from './economyStats';
import { createInitialGameState } from './engine';
import {
  DAILY_ALL_COMPLETE_BONUS,
  DAILY_QUEST_COUNT,
  QUEST_TEMPLATES,
  advanceQuestsProgress,
  claimDailyBonus,
  claimQuestReward,
  createInitialQuestsState,
  syncQuestsPeriod,
} from './quests';
import { loadGameState } from '../services/storage';

const DAY_1_NOON = new Date(2026, 4, 10, 12, 0, 0).getTime();
const DAY_2_MIDNIGHT_PLUS = new Date(2026, 4, 11, 0, 5, 0).getTime();

test('S1. Günlük görevler üretilir, gerçek işlemlerle ilerler, tek seferlik ödül verir ve 00:00 sonrası yenilenir', () => {
  let state = createInitialGameState(DAY_1_NOON);
  state = { ...state, quests: createInitialQuestsState(DAY_1_NOON) };

  const initialQuests = state.quests!.daily.quests;
  assert.ok(initialQuests.length >= 3 && initialQuests.length <= 5);
  assert.equal(initialQuests.length, DAILY_QUEST_COUNT);
  assert.equal(state.quests!.daily.periodKey, getLocalDateKey(DAY_1_NOON));

  // Tüm 7 aksiyon tipinden mevcut görevlere ilerleme uygula
  const deltaAll = {
    collect_products: 50,
    sell_products: 50,
    buy_feed: 50,
    upgrade_animal: 5,
    craft_deli: 5,
    start_breeding: 5,
    upgrade_building: 5,
  };
  const prog = advanceQuestsProgress(state, deltaAll, DAY_1_NOON + 1000);
  assert.equal(prog.newlyCompleted.length, DAILY_QUEST_COUNT);
  state = prog.state;

  // Tüm görevler tamamlanmadan önce bonus verilmemeliydi; şimdi hepsi tamamlandı
  // Tek seferlik ödül alma testi
  const firstQuest = state.quests!.daily.quests[0];
  const goldBefore = state.gold;
  const claim1 = claimQuestReward(state, firstQuest.templateId, DAY_1_NOON + 2000);
  assert.equal(claim1.ok, true);
  assert.equal(claim1.state.gold, goldBefore + firstQuest.rewardGold);
  assert.equal(claim1.state.quests!.xp, firstQuest.rewardXp);
  assert.equal(claim1.state.quests!.totalQuestsCompleted, 1);

  // Aynı görevin ödülü ikinci kez verilememeli
  const claimRepeat = claimQuestReward(claim1.state, firstQuest.templateId, DAY_1_NOON + 3000);
  assert.equal(claimRepeat.ok, false);
  assert.equal(claimRepeat.state.gold, claim1.state.gold);
  assert.equal(claimRepeat.state.quests!.xp, claim1.state.quests!.xp);

  // Günlük bonus alma + tekrar alamama kontrolü
  const bonus1 = claimDailyBonus(claimRepeat.state, DAY_1_NOON + 4000);
  assert.equal(bonus1.ok, true);
  assert.equal(bonus1.state.gold, claimRepeat.state.gold + DAILY_ALL_COMPLETE_BONUS.gold);
  assert.equal(
    bonus1.state.quests!.xp,
    firstQuest.rewardXp + DAILY_ALL_COMPLETE_BONUS.xp,
  );
  assert.equal(bonus1.state.quests!.totalDailyBonusesClaimed, 1);

  const bonusRepeat = claimDailyBonus(bonus1.state, DAY_1_NOON + 5000);
  assert.equal(bonusRepeat.ok, false);
  assert.equal(bonusRepeat.state.gold, bonus1.state.gold);

  // Başarımlarla entegrasyon: günlük bonus & 3 günlük görev kontrolü
  let withThreeCompleted = {
    ...bonusRepeat.state,
    quests: {
      ...bonusRepeat.state.quests!,
      totalQuestsCompleted: 3,
    },
  };
  const evalAch = evaluateAchievements(withThreeCompleted, DAY_1_NOON + 6000);
  const unlockedIds = new Set(evalAch.newlyUnlocked.map((a) => a.id));
  assert.equal(unlockedIds.has('daily_quest_3'), true);
  assert.equal(unlockedIds.has('daily_bonus_1'), true);

  // Saat 00:00 geçince yeni güne görevler sıfırlanır, XP ve toplamlar korunur, ceza uygulanmaz
  const rolledOver = syncQuestsPeriod(evalAch.state, DAY_2_MIDNIGHT_PLUS);
  assert.equal(rolledOver.quests!.daily.periodKey, getLocalDateKey(DAY_2_MIDNIGHT_PLUS));
  assert.equal(rolledOver.quests!.daily.bonusClaimed, false);
  assert.equal(rolledOver.quests!.daily.quests.every((q) => q.progress === 0 && !q.completed), true);
  assert.equal(rolledOver.quests!.xp, evalAch.state.quests!.xp);
  assert.equal(rolledOver.quests!.totalDailyBonusesClaimed, 1);
  assert.equal(rolledOver.gold, evalAch.state.gold);
  assert.equal(QUEST_TEMPLATES.some((t) => t.cadence === 'daily'), true);
});

test('S2. 7 günlük ekonomi istatistikleri gerçek hareketleri kaydeder, yinelenen işlemleri engeller ve eksik günleri sıfır tutar', () => {
  const dayMs = 24 * 60 * 60 * 1000;
  const tToday = DAY_1_NOON;
  const tTwoDaysAgo = DAY_1_NOON - 2 * dayMs;
  const tTwentyDaysAgo = DAY_1_NOON - 20 * dayMs;

  let state = createInitialGameState(tToday);

  // 20 gün önceki kayıt pruneEconomyLedger tarafından elenmeli
  state = recordGoldTransaction(state, {
    txId: 'tx-old',
    amount: 500,
    category: 'product_sales',
    timestamp: tTwentyDaysAgo,
  });

  // 2 gün önce gelir ve gider
  state = recordGoldTransaction(state, {
    txId: 'tx-2d-inc',
    amount: 400,
    category: 'deli_sales',
    timestamp: tTwoDaysAgo,
  });
  state = recordGoldTransaction(state, {
    txId: 'tx-2d-exp',
    amount: -150,
    category: 'feed_purchases',
    timestamp: tTwoDaysAgo + 1000,
  });

  // Bugün gelir, yinelenen işlem koruması, ve gider
  state = recordGoldTransaction(state, {
    txId: 'tx-today-1',
    amount: 600,
    category: 'product_sales',
    timestamp: tToday,
  });
  // Aynı txId ikinci kez eklenirse dikkate alınmamalı
  state = recordGoldTransaction(state, {
    txId: 'tx-today-1',
    amount: 600,
    category: 'product_sales',
    timestamp: tToday,
  });
  state = recordGoldTransaction(state, {
    txId: 'tx-today-2',
    amount: -200,
    category: 'animal_purchases',
    timestamp: tToday + 1000,
  });

  // Eski 20 günlük kayıt budanmış olmalı
  const pruned = pruneEconomyLedger(state.economyLedger || {}, tToday);
  assert.equal(pruned[getLocalDateKey(tTwentyDaysAgo)], undefined);

  const summary = compute7DayEconomySummary(state, tToday);
  assert.equal(summary.days.length, 7);
  assert.equal(summary.hasAnyData, true);
  assert.equal(summary.totalIncome, 1000);
  assert.equal(summary.totalExpense, 350);
  assert.equal(summary.totalNet, 650);

  // Kaydı olmayan aradaki günler (örneğin 1 gün önce) sıfır ve hasData: false olmalı
  const yesterdayKey = getLocalDateKey(tToday - dayMs);
  const yesterdayPoint = summary.days.find((d) => d.dateKey === yesterdayKey);
  assert.ok(yesterdayPoint);
  assert.equal(yesterdayPoint.hasData, false);
  assert.equal(yesterdayPoint.income, 0);
  assert.equal(yesterdayPoint.expense, 0);
  assert.equal(yesterdayPoint.net, 0);

  // En yüksek gelir ve gider faaliyetleri doğru sıralanmalı
  assert.equal(summary.topIncomeCategories[0].category, 'product_sales');
  assert.equal(summary.topIncomeCategories[0].amount, 600);
  assert.equal(summary.topExpenseCategories[0].category, 'animal_purchases');
  assert.equal(summary.topExpenseCategories[0].amount, 200);
});

test('S3. Eski kayıtta uydurma ekonomi verisi üretilmez ve gece modu localStorage üzerinden korunur', () => {
  const legacySave = {
    version: 3,
    gold: 850,
    feedStock: 30,
    totalGoldEarned: 2400,
    themeMode: 'night',
    lastTickAt: DAY_1_NOON,
    history: [],
  };

  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(legacySave) : null),
      setItem: () => {},
    },
  };

  const loaded = loadGameState();
  assert.equal(loaded.gold, 850);
  assert.equal(loaded.themeMode, 'night');
  assert.deepEqual(loaded.economyLedger, {});

  const summary = compute7DayEconomySummary(loaded, DAY_1_NOON);
  assert.equal(summary.hasAnyData, false);
  assert.equal(summary.totalIncome, 0);
  assert.equal(summary.totalExpense, 0);
  assert.equal(summary.totalNet, 0);
});

test('S4. Günlük Görevler, Ekonomi İstatistikleri ve Gece Modu bileşenleri SSR render hatası vermez', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { GameProvider } = await import('../context/GameContext');
  const { TopBar } = await import('../components/TopBar');
  const { PastoralBackdrop } = await import('../components/PastoralBackdrop');
  const { QuestsView } = await import('../components/QuestsView');
  const { EconomyStatsView } = await import('../components/EconomyStatsView');
  const { FarmHomeView } = await import('../components/FarmHomeView');
  const { HousingView } = await import('../components/HousingView');

  let sample = createInitialGameState(Date.now());
  sample.themeMode = 'night';
  sample = recordGoldTransaction(sample, {
    txId: 'ssr-1',
    amount: 320,
    category: 'product_sales',
    timestamp: Date.now(),
  });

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
      React.createElement(PastoralBackdrop),
      React.createElement(TopBar, { onOpenReset: () => {} }),
      React.createElement(FarmHomeView),
      React.createElement(HousingView),
      React.createElement(QuestsView),
      React.createElement(EconomyStatsView),
    ),
  );

  assert.match(html, /Gündüz moduna geç/);
  assert.match(html, /Günlük Çiftlik Görevleri/);
  assert.match(html, /Günlük Tamamlama Bonusu/);
  assert.match(html, /Ekonomi İstatistikleri \(Son 7 Gün\)/);
  assert.match(html, /7 Günlük Toplam Gelir/);
  assert.match(html, /En Fazla Gelir Sağlayan Faaliyetler/);
  assert.match(html, /nightMoonGlow/);
});
