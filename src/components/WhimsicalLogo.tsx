import React from 'react';
import { motion } from 'motion/react';

interface WhimsicalLogoProps {
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
}

export const WhimsicalLogo: React.FC<WhimsicalLogoProps> = ({
  size = 'md',
  animated = true,
}) => {
  const dims =
    size === 'lg' ? 'h-16 w-16' : size === 'sm' ? 'h-10 w-10' : 'h-12 w-12';

  return (
    <motion.div
      className={`relative inline-flex shrink-0 items-center justify-center ${dims}`}
      animate={
        animated
          ? {
              y: [0, -4, 0],
              rotate: [-2, 2, -2],
            }
          : undefined
      }
      transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      whileHover={{ scale: 1.1, rotate: 6 }}
    >
      {/* 3D Drop Shadow Backing */}
      <div className="absolute inset-0 translate-x-1 translate-y-1 rounded-2xl bg-[#1E1B4B]" />
      {/* Glossy 3D Gradient Badge */}
      <div className="relative flex h-full w-full items-center justify-center rounded-2xl border-2 border-[#1E1B4B] bg-gradient-to-br from-[#FDE047] via-[#FB7185] to-[#8B5CF6] p-1.5 shadow-inner">
        <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-xs" fill="none">
          {/* Quirky Graduation Cap */}
          <path
            d="M32 7L54 17L32 27L10 17L32 7Z"
            fill="#1E1B4B"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M51 19V30" stroke="#FDE047" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="51" cy="32" r="3" fill="#FDE047" />

          {/* Round 3D Mascot Head / Lens */}
          <circle
            cx="32"
            cy="39"
            r="17"
            fill="#FFFFFF"
            stroke="#1E1B4B"
            strokeWidth="2.8"
          />
          {/* Big Nerd Glasses */}
          <circle
            cx="24.5"
            cy="38"
            r="6.2"
            fill="#E0F2FE"
            stroke="#1E1B4B"
            strokeWidth="2.4"
          />
          <circle
            cx="39.5"
            cy="38"
            r="6.2"
            fill="#FCE7F3"
            stroke="#1E1B4B"
            strokeWidth="2.4"
          />
          <path d="M30.7 38H33.3" stroke="#1E1B4B" strokeWidth="2.4" strokeLinecap="round" />

          {/* Pupils */}
          <circle cx="25.5" cy="38" r="2.2" fill="#1E1B4B" />
          <circle cx="38.5" cy="38" r="2.2" fill="#1E1B4B" />
          <circle cx="26.3" cy="37" r="0.8" fill="#FFFFFF" />
          <circle cx="39.3" cy="37" r="0.8" fill="#FFFFFF" />

          {/* Cute Smile + Mini Bar Chart Whiskers */}
          <path
            d="M27.5 46.5C29 49 35 49 36.5 46.5"
            stroke="#F43F5E"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Rosy Sticker Cheeks */}
          <circle cx="19" cy="44" r="2.2" fill="#FDA4AF" />
          <circle cx="45" cy="44" r="2.2" fill="#FDA4AF" />
        </svg>

        {/* Floating Sparkle */}
        <motion.span
          aria-hidden="true"
          animate={animated ? { scale: [0.8, 1.25, 0.8], opacity: [0.6, 1, 0.6] } : undefined}
          transition={{ duration: 2.2, repeat: Infinity }}
          className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border border-[#1E1B4B] bg-[#34D399] text-[9px] font-bold text-[#1E1B4B]"
        >
          ★
        </motion.span>
      </div>
    </motion.div>
  );
};
