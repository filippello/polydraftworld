'use client';

import { motion } from 'framer-motion';

interface Props {
  multiplier: number;
  className?: string;
}

/**
 * Visual-only badge shown on the pack open page when the user purchased a
 * parlay pack via World. Mocked for the hackathon — the real conditional-
 * market wiring lives in a future phase.
 */
export function ParlayBadge({ multiplier, className }: Props) {
  if (multiplier <= 1) return null;
  const isMega = multiplier >= 10;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className={
        className ??
        `inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-pixel-heading text-black ${
          isMega ? 'bg-fuchsia-400' : 'bg-emerald-400'
        }`
      }
    >
      <span>PARLAY x{multiplier}</span>
    </motion.div>
  );
}
