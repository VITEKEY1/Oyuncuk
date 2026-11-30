import React from 'react';
import { Award, Crown, Flower2, Signpost, Sparkles, Sprout, Star, Wind } from 'lucide-react';
import { FarmerCosmeticItem, ThemeMode } from '../types/game';

export const CosmeticIcon: React.FC<{
  iconKey: FarmerCosmeticItem['iconKey'];
  className?: string;
}> = ({ iconKey, className = 'w-4 h-4' }) => {
  switch (iconKey) {
    case 'award':
      return <Award className={className} aria-hidden="true" />;
    case 'crown':
      return <Crown className={className} aria-hidden="true" />;
    case 'sign':
      return <Signpost className={className} aria-hidden="true" />;
    case 'flower':
      return <Flower2 className={className} aria-hidden="true" />;
    case 'windmill':
      return <Wind className={className} aria-hidden="true" />;
    case 'lantern':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'star':
      return <Star className={className} aria-hidden="true" />;
    case 'sprout':
    default:
      return <Sprout className={className} aria-hidden="true" />;
  }
};

export const FarmSignPlaque: React.FC<{
  signId: string;
  titleName?: string;
  themeMode: ThemeMode;
}> = ({ signId, titleName, themeMode }) => {
  const isGolden = signId === 'sign_golden';
  const isValley = signId === 'sign_valley';
  const isWood = signId === 'sign_wood';

  const frameClass = isValley
    ? 'bg-[#1F5E3D]/92 border-[#FDE047]/80 text-[#FFFDF5]'
    : isGolden
      ? 'bg-[#5A3D12]/92 border-[#FBBF24] text-[#FEF3C7]'
      : isWood
        ? 'bg-[#4E3219]/92 border-[#D4A373] text-[#FFF8EB]'
        : themeMode === 'night'
          ? 'bg-[#172142]/88 border-[#64748B]/70 text-[#EEF2FF]'
          : 'bg-[#2C442F]/85 border-[#D7E0CB]/80 text-[#FFFDF8]';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border backdrop-blur-xs shadow-md ${frameClass}`}
    >
      <Signpost className="w-3.5 h-3.5 shrink-0 opacity-90" />
      <div className="leading-tight">
        <p className="text-[11px] font-display font-bold tracking-tight whitespace-nowrap">
          Bereket Çiftliği
        </p>
        {titleName && (
          <p className="text-[10px] opacity-85 whitespace-nowrap">{titleName}</p>
        )}
      </div>
    </div>
  );
};

export const FarmDecorationProp: React.FC<{
  decorationId: string | null;
  themeMode: ThemeMode;
}> = ({ decorationId, themeMode }) => {
  if (!decorationId) {
    return null;
  }

  if (decorationId === 'decor_flowers') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none flex items-center gap-1 px-2.5 py-1 rounded-xl bg-black/25 backdrop-blur-xs"
      >
        <svg viewBox="0 0 64 24" className="w-14 h-5 overflow-visible">
          <circle cx="10" cy="14" r="4" fill="#F472B6" />
          <circle cx="10" cy="14" r="1.5" fill="#FEF08A" />
          <circle cx="24" cy="12" r="4.5" fill="#FBBF24" />
          <circle cx="24" cy="12" r="1.7" fill="#78350F" />
          <circle cx="38" cy="14" r="4" fill="#A78BFA" />
          <circle cx="38" cy="14" r="1.5" fill="#FEF08A" />
          <circle cx="52" cy="12" r="4" fill="#FB7185" />
          <circle cx="52" cy="12" r="1.5" fill="#FEF08A" />
          <path d="M4 20 Q32 16 60 20" stroke="#4ADE80" strokeWidth="2.5" fill="none" />
        </svg>
      </div>
    );
  }

  if (decorationId === 'decor_windmill') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/25 backdrop-blur-xs"
      >
        <svg viewBox="0 0 28 32" className="w-6 h-7 overflow-visible">
          <path d="M11 30 L13 13 L15 13 L17 30 Z" fill="#D4A373" stroke="#7F4F24" strokeWidth="1" />
          <g transform="translate(14,12)">
            <path d="M0 0 L-2 -9 L2 -9 Z" fill="#FEF3C7" />
            <path d="M0 0 L9 -2 L9 2 Z" fill="#FDE68A" />
            <path d="M0 0 L2 9 L-2 9 Z" fill="#FEF3C7" />
            <path d="M0 0 L-9 2 L-9 -2 Z" fill="#FDE68A" />
            <circle cx="0" cy="0" r="2" fill="#92400E" />
          </g>
        </svg>
      </div>
    );
  }

  if (decorationId === 'decor_lantern') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/30 backdrop-blur-xs"
      >
        <svg viewBox="0 0 24 28" className="w-5 h-6 overflow-visible">
          <rect x="7" y="21" width="10" height="4" rx="1" fill="#64748B" />
          <rect x="8" y="9" width="8" height="12" rx="2" fill={themeMode === 'night' ? '#FDE68A' : '#FEF3C7'} stroke="#475569" strokeWidth="1.5" />
          <path d="M6 9 L12 4 L18 9 Z" fill="#334155" />
          {themeMode === 'night' && (
            <circle cx="12" cy="15" r="8" fill="#FBBF24" opacity="0.32" />
          )}
        </svg>
      </div>
    );
  }

  return null;
};
