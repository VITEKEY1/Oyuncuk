import React from 'react';
import { ANIMAL_CATALOG } from '../economy/config';
import { AnimalId } from '../types/game';
import { GameImage } from './GameImage';

interface AnimalVisualProps {
  animalId: AnimalId;
  className?: string;
}

/**
 * Renders generated 2D art for raster animals and bespoke hand-crafted SVG
 * breed illustrations for additional chicken breeds so every species has
 * distinct, zero-broken visual artwork.
 */
export const AnimalVisual: React.FC<AnimalVisualProps> = ({ animalId, className = '' }) => {
  const animal = ANIMAL_CATALOG[animalId];

  if (animal.imageUrl) {
    const needsCrop = animalId === AnimalId.ANATOLIAN_COW;
    return (
      <GameImage
        src={animal.imageUrl}
        alt={animal.name}
        className={className}
        imgClassName={needsCrop ? 'scale-[1.15]' : ''}
        fallbackLabel={animal.name}
      />
    );
  }

  // Bespoke 2D SVG breed artwork for Zibrit, Denizli, and Endülüs chickens
  const palette = (() => {
    switch (animalId) {
      case AnimalId.ZIBRIT_CHICKEN:
        return {
          sky: '#DCEEFF',
          meadow: '#9CC766',
          body: '#E09F3E',
          wing: '#F6BD60',
          tail: '#3D2B1F',
          pattern: '#2B1B12',
          comb: '#D62828',
        };
      case AnimalId.DENIZLI_CHICKEN:
        return {
          sky: '#E6F4EA',
          meadow: '#8AB858',
          body: '#26292E',
          wing: '#F2EFE9',
          tail: '#16181C',
          pattern: '#D9A036',
          comb: '#C92A2A',
        };
      case AnimalId.ANDALUSIAN_CHICKEN:
      default:
        return {
          sky: '#E3EEF8',
          meadow: '#92BE64',
          body: '#5C728A',
          wing: '#7A90A8',
          tail: '#344457',
          pattern: '#293544',
          comb: '#D93838',
        };
    }
  })();

  return (
    <div
      className={`overflow-hidden relative flex items-center justify-center ${className}`}
      style={{ backgroundColor: palette.sky }}
      role="img"
      aria-label={animal.name}
    >
      <svg viewBox="0 0 200 200" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        {/* Sunlit Pastoral Sky & Hills */}
        <circle cx="158" cy="40" r="18" fill="#FFE699" />
        <path d="M0 132 Q60 112 125 128 T200 124 L200 200 L0 200 Z" fill="#B6D782" />
        <path d="M0 148 Q75 136 145 148 T200 145 L200 200 L0 200 Z" fill={palette.meadow} />

        {/* Legs */}
        <path d="M90 142 L86 168 M86 168 L77 171 M86 168 L91 172" stroke="#D99B26" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M112 142 L114 168 M114 168 L105 171 M114 168 L121 171" stroke="#D99B26" strokeWidth="4" strokeLinecap="round" fill="none" />

        {/* Tail Feathers */}
        {animalId === AnimalId.DENIZLI_CHICKEN ? (
          <path
            d="M126 105 Q162 66 174 88 Q154 96 168 112 Q148 115 134 128 Z"
            fill={palette.tail}
            stroke="#1F1A14"
            strokeWidth="3"
          />
        ) : (
          <path
            d="M124 106 Q155 72 162 96 Q148 104 156 118 Q138 118 128 128 Z"
            fill={palette.tail}
            stroke="#1F1A14"
            strokeWidth="3"
          />
        )}

        {/* Body */}
        <ellipse
          cx="102"
          cy="118"
          rx="36"
          ry="30"
          fill={palette.body}
          stroke="#1F1A14"
          strokeWidth="3.2"
        />

        {/* Neck & Head */}
        <path
          d="M72 115 Q68 84 78 66 Q90 54 98 68 Q102 88 106 105"
          fill={palette.body}
          stroke="#1F1A14"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <circle cx="84" cy="70" r="16" fill={palette.body} stroke="#1F1A14" strokeWidth="3.2" />

        {/* Neck Collar Accent for Denizli */}
        {animalId === AnimalId.DENIZLI_CHICKEN && (
          <path d="M74 84 Q88 94 100 84 Q96 98 84 102 Q74 96 74 84 Z" fill={palette.pattern} />
        )}

        {/* Comb & Wattle */}
        <path
          d="M73 56 Q72 44 80 48 Q84 40 90 47 Q96 42 96 54 Z"
          fill={palette.comb}
          stroke="#1F1A14"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <ellipse cx="75" cy="82" rx="4.5" ry="6.5" fill={palette.comb} stroke="#1F1A14" strokeWidth="2.2" />

        {/* Beak & Eye */}
        <polygon points="68,69 55,73 68,77" fill="#F4A236" stroke="#1F1A14" strokeWidth="2.4" strokeLinejoin="round" />
        <circle cx="77" cy="67" r="3" fill="#1F1A14" />
        <circle cx="76" cy="66" r="1" fill="#FFFFFF" />

        {/* Wing with Lacing Detail */}
        <path
          d="M88 110 Q114 102 126 120 Q114 138 90 132 Q84 122 88 110 Z"
          fill={palette.wing}
          stroke="#1F1A14"
          strokeWidth="2.8"
        />
        <path
          d="M95 117 Q108 115 116 122 M94 124 Q107 123 113 128"
          stroke={palette.pattern}
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />

        {/* Grass Tufts */}
        <path d="M46 172 L50 163 M52 172 L55 166 M146 174 L149 165 M152 174 L156 168" stroke="#4D7C2B" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </div>
  );
};
