import {
  AnimalCatalogItem,
  AnimalId,
  DeliProductId,
  DeliRecipe,
  FarmExpansionTier,
  FeedPack,
  HousingDefinition,
  HousingType,
  ProductDefinition,
  ProductId,
  UpgradeDefinition,
  UpgradeId,
} from '../types/game';

export const GAME_STATE_VERSION = 4;
export const STORAGE_KEY = 'bereket_ciftligi_state_v2';
export const LEGACY_STORAGE_KEY_V1 = 'bereket_ciftligi_state_v1';

/**
 * Oyun Denge Ayarları (Game Balance Settings):
 * Tüm fiyatlar, yem tüketimleri ve üretim süreleri gerçek tarihsel değerler değil,
 * oyun içi sanal ekonomi dengesi için ayarlanmış simülasyon parametreleridir.
 */
export const GAME_BALANCE_CONFIG = {
  startingGold: 320,
  startingFeed: 45,
  feedUnitPriceGold: 2,
  premiumFeedUnitPriceGold: 4,
  maxHistoryItems: 20,
  maxOfflineCatchupSeconds: 60 * 60 * 6,
} as const;

export const STARTER_CONFIG = {
  fastCyclesCount: 5,
  fastCoopCycleSeconds: 180, // İlk 5 kümes döngüsü için 3 dk hızlı başlangıç süresi
} as const;

export const PROGRESSION_CONFIG = {
  maxAnimalLevel: 5,
  levelYieldMultipliers: [1, 1.08, 1.16, 1.24, 1.35] as const,
  levelQualityBonuses: [0, 0.08, 0.16, 0.24, 0.32] as const,
  levelUpgradeCostRatios: [0.45, 0.7, 1.05, 1.5] as const,
  lifeStageThresholdsSeconds: {
    adultMin: 60 * 30, // 30 dakika sonra yetişkin (üreme uygunluğu)
    primeMin: 60 * 60 * 24, // 24 saat sonra olgun
    seniorMin: 60 * 60 * 72, // 72 saat sonra kıdemli
  },
  matureQualityBonus: 0.05,
  premiumFeedYieldBonus: 0.1,
  premiumFeedQualityBonus: 0.25,
  maxQualityChance: 0.65,
  qualityPriceMultiplier: 1.4,
  breedingCostRatio: 0.35,
  breedingInheritedLevelThreshold: 3,
} as const;

export const FARM_EXPANSION_TIERS: FarmExpansionTier[] = [
  {
    level: 1,
    name: 'Başlangıç Çiftliği',
    description: 'Standart kümes, ağıl, arılık, ahır ve ambar altyapısı.',
    costGold: 0,
    maxUpgradeLevel: 8,
    capacityMultiplier: 1,
    breedingSpeedMultiplier: 1,
  },
  {
    level: 2,
    name: 'Kuzey Merası',
    description: 'Tüm tesislerde +%20 ek kapasite, seviye sınırı Sv.10 ve +%15 hızlı yetiştiricilik.',
    costGold: 1500,
    maxUpgradeLevel: 10,
    capacityMultiplier: 1.2,
    breedingSpeedMultiplier: 1.15,
  },
  {
    level: 3,
    name: 'Dere Kenarı Çiftliği',
    description: 'Tüm tesislerde +%40 ek kapasite, seviye sınırı Sv.12 ve +%30 hızlı yetiştiricilik.',
    costGold: 6000,
    maxUpgradeLevel: 12,
    capacityMultiplier: 1.4,
    breedingSpeedMultiplier: 1.3,
  },
  {
    level: 4,
    name: 'Bereket Vadisi Yerleşkesi',
    description: 'Tüm tesislerde +%65 ek kapasite, seviye sınırı Sv.15 ve +%50 hızlı yetiştiricilik.',
    costGold: 18000,
    maxUpgradeLevel: 15,
    capacityMultiplier: 1.65,
    breedingSpeedMultiplier: 1.5,
  },
];

export const FARM_ASSETS = {
  heroPanorama: '/src/assets/images/farm_hero_panorama_1796044141240.jpg',
  poultryFeed: '/src/assets/images/item_poultry_feed_1796044141813.jpg',
  freshEggs: '/src/assets/images/item_fresh_eggs_1796044142101.jpg',
  deliCounter: '/src/assets/images/deli_sarkuteri_counter_1796044773136.jpg',
  manisaChicken: '/src/assets/images/animal_manisa_chicken_1796044142159.jpg',
  zibritChicken: '/src/assets/images/animal_zibrit_chicken_1796050935349.jpg',
  denizliChicken: '/src/assets/images/animal_denizli_chicken_1796050936462.jpg',
  andalusianChicken: '/src/assets/images/animal_andalusian_chicken_1796050936453.jpg',
  romanovSheep: '/src/assets/images/animal_romanov_sheep_1796044768532.jpg',
  saanenGoat: '/src/assets/images/animal_saanen_goat_1796044769179.jpg',
  carniolanBee: '/src/assets/images/animal_carniolan_bee_1796044769661.jpg',
  anatolianCow: '/src/assets/images/animal_anatolian_cow_1796044770112.jpg',
  tosunSteer: '/src/assets/images/animal_tosun_bull_1796044770261.jpg',
} as const;

export const HOUSING_CATALOG: Record<HousingType, HousingDefinition> = {
  [HousingType.COOP]: {
    id: HousingType.COOP,
    name: 'Kümes',
    subtitle: 'Tavuk ve kanatlı üretim alanı',
    upgradeId: UpgradeId.COOP_CAPACITY,
  },
  [HousingType.FOLD]: {
    id: HousingType.FOLD,
    name: 'Ağıl',
    subtitle: 'Koyun ve keçi süt üretim alanı',
    upgradeId: UpgradeId.FOLD_CAPACITY,
  },
  [HousingType.APIARY]: {
    id: HousingType.APIARY,
    name: 'Arılık',
    subtitle: 'Bal arısı kovan alanı',
    upgradeId: UpgradeId.APIARY_CAPACITY,
  },
  [HousingType.BARN]: {
    id: HousingType.BARN,
    name: 'Ahır',
    subtitle: 'Büyükbaş süt ve besi alanı',
    upgradeId: UpgradeId.BARN_CAPACITY,
  },
};

export const PRODUCT_CATALOG: Record<ProductId, ProductDefinition> = {
  [ProductId.EGG]: {
    id: ProductId.EGG,
    name: 'Çiftlik Yumurtası',
    unit: 'Adet',
    priceGold: 5,
  },
  [ProductId.SHEEP_MILK]: {
    id: ProductId.SHEEP_MILK,
    name: 'Koyun Sütü',
    unit: 'Litre',
    priceGold: 12,
  },
  [ProductId.GOAT_MILK]: {
    id: ProductId.GOAT_MILK,
    name: 'Keçi Sütü',
    unit: 'Litre',
    priceGold: 14,
  },
  [ProductId.HONEY]: {
    id: ProductId.HONEY,
    name: 'Çiçek Balı',
    unit: 'Kavanoz',
    priceGold: 22,
  },
  [ProductId.COW_MILK]: {
    id: ProductId.COW_MILK,
    name: 'İnek Sütü',
    unit: 'Litre',
    priceGold: 16,
  },
  [ProductId.BEEF]: {
    id: ProductId.BEEF,
    name: 'Besi Eti',
    unit: 'Kg',
    priceGold: 35,
  },
};

/**
 * Merkezi Hayvan Kataloğu:
 * Yeni bir hayvan eklemek için buraya yeni bir kayıt eklemek yeterlidir;
 * Hayvan Pazarı, Kümes/Ahır yönetimi ve üretim motoru otomatik güncellenir.
 */
export const ANIMAL_CATALOG: Record<AnimalId, AnimalCatalogItem> = {
  [AnimalId.MANISA_CHICKEN]: {
    id: AnimalId.MANISA_CHICKEN,
    name: 'Manisa Tavuğu',
    origin: 'Ege Yöresi',
    housingId: HousingType.COOP,
    housingSlots: 1,
    priceGold: 100,
    cycleSeconds: 3600,
    feedPerCycle: 1,
    productId: ProductId.EGG,
    productAmountPerCycle: 1,
    careInfo: 'Başlangıç için ideal dayanıklı ırk. Düzenli tane yem ve temiz altlık gerektirir.',
    imageUrl: FARM_ASSETS.manisaChicken,
  },
  [AnimalId.ZIBRIT_CHICKEN]: {
    id: AnimalId.ZIBRIT_CHICKEN,
    name: 'Zibrit Tavuğu',
    origin: 'Süs & Yumurta Irkı',
    housingId: HousingType.COOP,
    housingSlots: 1,
    priceGold: 160,
    cycleSeconds: 2880,
    feedPerCycle: 1,
    productId: ProductId.EGG,
    productAmountPerCycle: 1,
    careInfo: 'Hızlı yumurtlama döngüsüne sahiptir. Kuru ve rüzgarsız kümes ortamı ister.',
    imageUrl: FARM_ASSETS.zibritChicken,
  },
  [AnimalId.DENIZLI_CHICKEN]: {
    id: AnimalId.DENIZLI_CHICKEN,
    name: 'Denizli Tavuğu',
    origin: 'Denizli Yöresi',
    housingId: HousingType.COOP,
    housingSlots: 1,
    priceGold: 260,
    cycleSeconds: 4320,
    feedPerCycle: 2,
    productId: ProductId.EGG,
    productAmountPerCycle: 2,
    careInfo: 'Geniş gezinme alanı ve dengeli proteinli yemle döngü başına çift yumurta verir.',
    imageUrl: FARM_ASSETS.denizliChicken,
  },
  [AnimalId.ANDALUSIAN_CHICKEN]: {
    id: AnimalId.ANDALUSIAN_CHICKEN,
    name: 'Endülüs Tavuğu',
    origin: 'Akdeniz Irkı',
    housingId: HousingType.COOP,
    housingSlots: 1,
    priceGold: 420,
    cycleSeconds: 3600,
    feedPerCycle: 2,
    productId: ProductId.EGG,
    productAmountPerCycle: 3,
    careInfo: 'Yüksek verimli kümes ırkıdır. Havadar tünek ve düzenli su takviyesi gerektirir.',
    imageUrl: FARM_ASSETS.andalusianChicken,
  },
  [AnimalId.ROMANOV_SHEEP]: {
    id: AnimalId.ROMANOV_SHEEP,
    name: 'Romanov Koyunu',
    origin: 'Küçükbaş Süt Irkı',
    housingId: HousingType.FOLD,
    housingSlots: 1,
    priceGold: 750,
    cycleSeconds: 5400,
    feedPerCycle: 3,
    productId: ProductId.SHEEP_MILK,
    productAmountPerCycle: 2,
    careInfo: 'Soğuğa dayanıklıdır. Kuru ağıl zemini ve karma yem rasyonu süt verimini korur.',
    imageUrl: FARM_ASSETS.romanovSheep,
  },
  [AnimalId.SAANEN_GOAT]: {
    id: AnimalId.SAANEN_GOAT,
    name: 'Saanen Keçisi',
    origin: 'Yüksek Verimli Süt Irkı',
    housingId: HousingType.FOLD,
    housingSlots: 1,
    priceGold: 1100,
    cycleSeconds: 5400,
    feedPerCycle: 4,
    productId: ProductId.GOAT_MILK,
    productAmountPerCycle: 3,
    careInfo: 'Temiz yemlik ve mineral desteğiyle yüksek miktarda keçi sütü üretir.',
    imageUrl: FARM_ASSETS.saanenGoat,
  },
  [AnimalId.CARNIOLAN_BEE]: {
    id: AnimalId.CARNIOLAN_BEE,
    name: 'Carniola Bal Arısı',
    origin: 'Uysal Kovan Irkı',
    housingId: HousingType.APIARY,
    housingSlots: 1,
    priceGold: 1600,
    cycleSeconds: 4320,
    feedPerCycle: 2,
    productId: ProductId.HONEY,
    productAmountPerCycle: 2,
    careInfo: 'Düşük yem tüketimiyle doğal çiçek balı üretir. Kovan havalandırması önemlidir.',
    imageUrl: FARM_ASSETS.carniolanBee,
  },
  [AnimalId.ANATOLIAN_COW]: {
    id: AnimalId.ANATOLIAN_COW,
    name: 'Anadolu İneği',
    origin: 'Büyükbaş Süt Irkı',
    housingId: HousingType.BARN,
    housingSlots: 1,
    priceGold: 2400,
    cycleSeconds: 6480,
    feedPerCycle: 6,
    productId: ProductId.COW_MILK,
    productAmountPerCycle: 4,
    careInfo: 'Ferah ahır bölmesi, bol temiz su ve düzenli sağım bakımı gerektirir.',
    imageUrl: FARM_ASSETS.anatolianCow,
  },
  [AnimalId.TOSUN_STEER]: {
    id: AnimalId.TOSUN_STEER,
    name: 'Tosun',
    origin: 'Büyükbaş Besi Irkı',
    housingId: HousingType.BARN,
    housingSlots: 1,
    priceGold: 3500,
    cycleSeconds: 7200,
    feedPerCycle: 8,
    productId: ProductId.BEEF,
    productAmountPerCycle: 3,
    careInfo: 'Yüksek enerjili besi yemi ve geniş ahır alanı gerektirir; en yüksek ürün getirisine sahiptir.',
    imageUrl: FARM_ASSETS.tosunSteer,
  },
};

export const ANIMAL_LIST: AnimalCatalogItem[] = Object.values(ANIMAL_CATALOG);

export const DELI_RECIPES: Record<DeliProductId, DeliRecipe> = {
  [DeliProductId.EGG_CARTON]: {
    id: DeliProductId.EGG_CARTON,
    name: "6'lı Köy Yumurta Kolisi",
    description: 'Seçme taze yumurtaların özenle paketlenmiş şarküteri sunumu.',
    inputProductId: ProductId.EGG,
    inputAmount: 6,
    sellPriceGold: 42,
  },
  [DeliProductId.TULUM_CHEESE]: {
    id: DeliProductId.TULUM_CHEESE,
    name: 'İzmir Tulum Peyniri',
    description: 'Koyun sütünden olgunlaştırılmış aromatik şarküteri peyniri.',
    inputProductId: ProductId.SHEEP_MILK,
    inputAmount: 3,
    sellPriceGold: 52,
  },
  [DeliProductId.GOAT_CHEESE]: {
    id: DeliProductId.GOAT_CHEESE,
    name: 'Doğal Keçi Peyniri',
    description: 'Taze Saanen keçi sütünden üretilen hafif ve değerli peynir kalıbı.',
    inputProductId: ProductId.GOAT_MILK,
    inputAmount: 3,
    sellPriceGold: 60,
  },
  [DeliProductId.CHURN_BUTTER]: {
    id: DeliProductId.CHURN_BUTTER,
    name: 'Köy Yayık Tereyağı',
    description: 'Anadolu ineğinin sütünden yayıkta dövülmüş doğal tereyağı.',
    inputProductId: ProductId.COW_MILK,
    inputAmount: 3,
    sellPriceGold: 68,
  },
  [DeliProductId.JAR_HONEY]: {
    id: DeliProductId.JAR_HONEY,
    name: 'Süzme Çiçek Balı Kavanozu',
    description: 'Cam kavanozda sunuma hazır birinci sınıf Carniola balı.',
    inputProductId: ProductId.HONEY,
    inputAmount: 2,
    sellPriceGold: 62,
  },
  [DeliProductId.HOMEMADE_SUCUK]: {
    id: DeliProductId.HOMEMADE_SUCUK,
    name: 'Kasap Ev Sucuğu',
    description: 'Besi etinden baharatlarla dinlendirilmiş özel şarküteri sucuğu.',
    inputProductId: ProductId.BEEF,
    inputAmount: 2,
    sellPriceGold: 96,
  },
};

export const DELI_RECIPE_LIST: DeliRecipe[] = Object.values(DELI_RECIPES);

export const UPGRADE_CATALOG: Record<UpgradeId, UpgradeDefinition> = {
  [UpgradeId.COOP_CAPACITY]: {
    id: UpgradeId.COOP_CAPACITY,
    name: 'Kümes Genişletme',
    description: 'Manisa, Zibrit, Denizli ve Endülüs tavukları için toplam kümes kapasitesini artırır.',
    baseCapacity: 10,
    capacityStep: 10,
    baseCostGold: 200,
    costMultiplier: 1.6,
    maxLevel: 8,
  },
  [UpgradeId.FOLD_CAPACITY]: {
    id: UpgradeId.FOLD_CAPACITY,
    name: 'Ağıl Genişletme',
    description: 'Romanov Koyunu ve Saanen Keçisi barındırma kapasitesini artırır.',
    baseCapacity: 6,
    capacityStep: 6,
    baseCostGold: 350,
    costMultiplier: 1.65,
    maxLevel: 8,
  },
  [UpgradeId.APIARY_CAPACITY]: {
    id: UpgradeId.APIARY_CAPACITY,
    name: 'Arılık Kovan Alanı',
    description: 'Carniola Bal Arısı kovan kapasitesini artırır.',
    baseCapacity: 6,
    capacityStep: 6,
    baseCostGold: 450,
    costMultiplier: 1.65,
    maxLevel: 8,
  },
  [UpgradeId.BARN_CAPACITY]: {
    id: UpgradeId.BARN_CAPACITY,
    name: 'Ahır Genişletme',
    description: 'Anadolu İneği ve Tosun için büyükbaş ahır kapasitesini artırır.',
    baseCapacity: 4,
    capacityStep: 4,
    baseCostGold: 600,
    costMultiplier: 1.7,
    maxLevel: 8,
  },
  [UpgradeId.FEED_STORAGE]: {
    id: UpgradeId.FEED_STORAGE,
    name: 'Yem Ambarı Kapasitesi',
    description: 'Normal ve Kaliteli yem için toplam depolama kapasitesini artırır.',
    baseCapacity: 150,
    capacityStep: 150,
    baseCostGold: 180,
    costMultiplier: 1.55,
    maxLevel: 8,
  },
  [UpgradeId.WAREHOUSE_STORAGE]: {
    id: UpgradeId.WAREHOUSE_STORAGE,
    name: 'Üretim Ambarı Kapasitesi',
    description: 'Üretilen normal ve kaliteli ürünlerin toplam stok sınırını artırır.',
    baseCapacity: 120,
    capacityStep: 120,
    baseCostGold: 220,
    costMultiplier: 1.55,
    maxLevel: 8,
  },
  [UpgradeId.NURSERY_CAPACITY]: {
    id: UpgradeId.NURSERY_CAPACITY,
    name: 'Yetiştiricilik Alanı',
    description: 'Yetişkin hayvanlardan yavru yetiştirmek için kuluçka ve büyütme bölmesini açar.',
    baseCapacity: 0,
    capacityStep: 2,
    baseCostGold: 500,
    costMultiplier: 1.75,
    maxLevel: 5,
    startsLocked: true,
  },
};

export const UPGRADE_LIST: UpgradeDefinition[] = Object.values(UPGRADE_CATALOG);

export const FEED_PACKS: FeedPack[] = [
  { id: 'pack_15', label: 'Küçük Çuval', units: 15 },
  { id: 'pack_50', label: 'Orta Çuval', units: 50 },
  { id: 'pack_100', label: 'Büyük Çuval', units: 100 },
  { id: 'pack_250', label: 'Ambar Paleti', units: 250 },
];
