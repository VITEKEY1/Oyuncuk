import React from 'react';
import { DeliProductId, HousingType, ProductId, ThemeMode } from '../types/game';

export const FARM_LAND_VALLEY_IMAGE = '/src/assets/images/farm_land_valley_1796054528568.jpg';

export const THEME_PALETTE: Record<
  ThemeMode,
  {
    label: string;
    pageBgClass: string;
    horizonHillBack: string;
    horizonHillFront: string;
    chartIncome: string;
    chartExpense: string;
    chartNet: string;
    chartGrid: string;
    chartAxisText: string;
  }
> = {
  day: {
    label: 'Gündüz',
    pageBgClass: 'bg-gradient-to-b from-[#E5F2E8] via-[#F4F6EE] to-[#EFECE2] text-[#1B2A1E]',
    horizonHillBack: '#DCEAD8',
    horizonHillFront: '#EAF1E3',
    chartIncome: '#1F7A4C',
    chartExpense: '#D97706',
    chartNet: '#2563EB',
    chartGrid: '#E3EAD9',
    chartAxisText: '#5A6B5C',
  },
  night: {
    label: 'Gece',
    pageBgClass: 'bg-gradient-to-b from-[#0B1124] via-[#121A34] to-[#1A1A36] text-[#EEF2FF]',
    horizonHillBack: '#172244',
    horizonHillFront: '#1D284D',
    chartIncome: '#34D399',
    chartExpense: '#FBBF24',
    chartNet: '#A78BFA',
    chartGrid: '#2B3863',
    chartAxisText: '#A8B5D9',
  },
};

export const WarmWindowLights: React.FC<{ active: boolean }> = ({ active }) => {
  if (!active) {
    return null;
  }
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Subtle twilight tint on sky edge while keeping building & details crisp */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0E1633]/35 via-transparent to-[#0B1024]/25" />
      {/* Warm glowing cottage/barn window panes */}
      <span
        className="absolute top-[36%] left-[26%] w-2.5 h-3 rounded-[2px] bg-[#FDE68A]/85 shadow-[0_0_12px_4px_rgba(251,191,36,0.55)]"
      />
      <span
        className="absolute top-[42%] right-[24%] w-2 h-2.5 rounded-[2px] bg-[#FCD34D]/80 shadow-[0_0_10px_3px_rgba(245,158,11,0.5)]"
      />
      {/* Warm hanging lantern point */}
      <span
        className="absolute top-[22%] right-[12%] w-1.5 h-1.5 rounded-full bg-[#FEF3C7] shadow-[0_0_14px_5px_rgba(253,224,71,0.45)]"
      />
    </div>
  );
};

export interface HousingThemeConfig {
  imageUrl: string;
  imageAlt: string;
  accentColor: string;
  barColor: string;
  headerBg: string;
  tintBg: string;
  borderColor: string;
  label: string;
}

export const HOUSING_THEME: Record<HousingType, HousingThemeConfig> = {
  [HousingType.COOP]: {
    imageUrl: '/src/assets/images/farm_coop_building_1796054526895.jpg',
    imageAlt: 'Kiremit çatılı ahşap köy kümesi',
    accentColor: '#B45309',
    barColor: '#D97706',
    headerBg: 'bg-[#FFF7E8]',
    tintBg: 'bg-[#FFFDF8]',
    borderColor: 'border-[#E7D4B5]',
    label: 'Kanatlı Avlusu',
  },
  [HousingType.FOLD]: {
    imageUrl: '/src/assets/images/farm_fold_building_1796054526834.jpg',
    imageAlt: 'Taş ve ahşap kır ağılı',
    accentColor: '#1F7A4C',
    barColor: '#2E8B57',
    headerBg: 'bg-[#EEF6EF]',
    tintBg: 'bg-[#FAFDF9]',
    borderColor: 'border-[#C9DEC9]',
    label: 'Yeşil Mera Ağılı',
  },
  [HousingType.APIARY]: {
    imageUrl: '/src/assets/images/farm_apiary_building_1796054527378.jpg',
    imageAlt: 'Kır çiçekleri arasında ahşap arı kovanları',
    accentColor: '#A16207',
    barColor: '#EAB308',
    headerBg: 'bg-[#FEF9E3]',
    tintBg: 'bg-[#FFFEF7]',
    borderColor: 'border-[#EADBA3]',
    label: 'Çiçekli Kovanlık',
  },
  [HousingType.BARN]: {
    imageUrl: '/src/assets/images/farm_barn_building_1796054528011.jpg',
    imageAlt: 'Taş temelli büyük ahşap çiftlik ahırı',
    accentColor: '#9A3412',
    barColor: '#C2410C',
    headerBg: 'bg-[#FDF0EA]',
    tintBg: 'bg-[#FFFBF9]',
    borderColor: 'border-[#E6C8BC]',
    label: 'Büyükbaş Ahırı',
  },
};

export const FarmCrestEmblem: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
    <rect x="2" y="2" width="32" height="32" rx="10" fill="#1F7A4C" />
    <path d="M5 24 Q18 18 31 24 L31 30 Q31 32 29 32 L7 32 Q5 32 5 30 Z" fill="#6BBF59" />
    <path d="M10 19 L18 10 L26 19 Z" fill="#D97706" stroke="#FFF8E7" strokeWidth="1.5" strokeLinejoin="round" />
    <rect x="12" y="18" width="12" height="8" rx="1" fill="#FFF8E7" />
    <rect x="16" y="20.5" width="4" height="5.5" rx="0.8" fill="#8C4A19" />
    <circle cx="27" cy="10" r="3" fill="#FCD34D" />
  </svg>
);

export const ProductEmblem: React.FC<{ productId: ProductId; className?: string }> = ({
  productId,
  className = 'w-11 h-11',
}) => {
  switch (productId) {
    case ProductId.EGG:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="12" fill="#FFF4D9" stroke="#EAD098" strokeWidth="1.5" />
          <ellipse cx="20" cy="26" rx="7.5" ry="10" fill="#FFFDF7" stroke="#C59B5F" strokeWidth="1.8" transform="rotate(-10 20 26)" />
          <ellipse cx="29" cy="25" rx="7.5" ry="10" fill="#FBE5BA" stroke="#C59B5F" strokeWidth="1.8" transform="rotate(10 29 25)" />
          <path d="M12 34 Q24 38 36 34" stroke="#B7791F" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case ProductId.SHEEP_MILK:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="12" fill="#ECF6EF" stroke="#BBD8C2" strokeWidth="1.5" />
          <path d="M17 15 L31 15 L33 21 L33 35 Q33 37 31 37 L17 37 Q15 37 15 35 L15 21 Z" fill="#F8FAFC" stroke="#4F6D59" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="19" y="11" width="10" height="4" rx="1.5" fill="#94A3B8" stroke="#4F6D59" strokeWidth="1.5" />
          <path d="M16 25 Q24 27 32 25 L32 35 L16 35 Z" fill="#FFFFFF" />
          <circle cx="24" cy="29" r="3" fill="#86EFAC" />
        </svg>
      );
    case ProductId.GOAT_MILK:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="12" fill="#EBF5FA" stroke="#B6D5E6" strokeWidth="1.5" />
          <path d="M19 12 L29 12 L29 17 L32 23 L32 36 Q32 38 30 38 L18 38 Q16 38 16 36 L16 23 L19 17 Z" fill="#FFFFFF" stroke="#3B6E8C" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="18" y="10" width="12" height="3" rx="1.5" fill="#3B6E8C" />
          <rect x="19" y="25" width="10" height="7" rx="1.5" fill="#DCEEF7" />
        </svg>
      );
    case ProductId.HONEY:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="12" fill="#FEF5D4" stroke="#E8CA68" strokeWidth="1.5" />
          <rect x="15" y="17" width="18" height="20" rx="5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.8" />
          <rect x="17" y="12" width="14" height="5" rx="2" fill="#78350F" />
          <path d="M19 20 L21 24 L25 22 L28 25 L30 20" fill="#FDE68A" />
          <polygon points="24,25 27,27 27,31 24,33 21,31 21,27" fill="#FDE68A" opacity="0.85" />
        </svg>
      );
    case ProductId.COW_MILK:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="12" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M20 11 L28 11 L28 16 L32 21 L32 36 Q32 38 30 38 L18 38 Q16 38 16 36 L16 21 L20 16 Z" fill="#FFFFFF" stroke="#334155" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="19" y="9" width="10" height="3" rx="1" fill="#B91C1C" />
          <rect x="18" y="24" width="12" height="7" rx="1.5" fill="#E2E8F0" />
        </svg>
      );
    case ProductId.BEEF:
    default:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="12" fill="#FDECE8" stroke="#E5B7AD" strokeWidth="1.5" />
          <path d="M13 28 Q12 16 24 14 Q36 14 36 25 Q36 35 23 35 Q14 35 13 28 Z" fill="#C2412D" stroke="#7F1D1D" strokeWidth="1.8" />
          <circle cx="20" cy="23" r="3" fill="#FFF5F2" />
          <path d="M25 20 Q29 24 27 30" stroke="#FCA5A5" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </svg>
      );
  }
};

export const DeliEmblem: React.FC<{ recipeId: DeliProductId; className?: string }> = ({
  recipeId,
  className = 'w-11 h-11',
}) => {
  switch (recipeId) {
    case DeliProductId.EGG_CARTON:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="12" fill="#FFF3D6" stroke="#E6C682" strokeWidth="1.5" />
          <rect x="10" y="22" width="28" height="14" rx="4" fill="#D4A373" stroke="#7F4F24" strokeWidth="1.8" />
          <circle cx="17" cy="21" r="4" fill="#FFFDF7" stroke="#C59B5F" strokeWidth="1.5" />
          <circle cx="24" cy="21" r="4" fill="#FBE5BA" stroke="#C59B5F" strokeWidth="1.5" />
          <circle cx="31" cy="21" r="4" fill="#FFFDF7" stroke="#C59B5F" strokeWidth="1.5" />
        </svg>
      );
    case DeliProductId.TULUM_CHEESE:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="12" fill="#FEF7DE" stroke="#E6D18A" strokeWidth="1.5" />
          <path d="M12 31 L14 18 L34 15 L36 28 Q36 33 24 34 Q12 34 12 31 Z" fill="#FDE047" stroke="#A16207" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="20" cy="25" r="2.2" fill="#CA8A04" opacity="0.55" />
          <circle cx="28" cy="22" r="1.8" fill="#CA8A04" opacity="0.55" />
          <circle cx="27" cy="29" r="2" fill="#CA8A04" opacity="0.55" />
        </svg>
      );
    case DeliProductId.GOAT_CHEESE:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="12" fill="#EEF6F9" stroke="#BDD6E2" strokeWidth="1.5" />
          <ellipse cx="24" cy="21" rx="13" ry="6" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.8" />
          <path d="M11 21 L11 30 Q24 36 37 30 L37 21" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.8" />
          <path d="M16 21 L24 27 L31 21" stroke="#94A3B8" strokeWidth="1.5" fill="none" />
        </svg>
      );
    case DeliProductId.CHURN_BUTTER:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="12" fill="#FFF6D6" stroke="#E5C567" strokeWidth="1.5" />
          <rect x="11" y="28" width="26" height="6" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
          <rect x="14" y="18" width="20" height="11" rx="3" fill="#FACC15" stroke="#A16207" strokeWidth="1.8" />
          <path d="M17 21 L29 21" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case DeliProductId.JAR_HONEY:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="12" fill="#FEF1C7" stroke="#E7BC4E" strokeWidth="1.5" />
          <rect x="14" y="16" width="20" height="21" rx="5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.8" />
          <path d="M14 14 L34 14 L32 18 L16 18 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.4" />
          <rect x="18" y="23" width="12" height="8" rx="2" fill="#FFFBEB" />
        </svg>
      );
    case DeliProductId.HOMEMADE_SUCUK:
    default:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="2" y="2" width="44" height="44" rx="12" fill="#FBE9E4" stroke="#E2B1A4" strokeWidth="1.5" />
          <path d="M13 20 Q13 36 24 36 Q35 36 35 20" stroke="#991B1B" strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M13 20 Q13 36 24 36 Q35 36 35 20" stroke="#DC2626" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <path d="M13 18 L13 13 M35 18 L35 13" stroke="#92400E" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
};
