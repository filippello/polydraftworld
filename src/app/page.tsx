'use client';

import { motion } from 'framer-motion';
import { ModeSelector } from '@/components/explore';
import { BottomNav } from '@/components/layout/BottomNav';

export default function HomePage() {
  return (
    <main className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="pt-4 px-5 pb-2 safe-area-inset-top">
        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-lg font-pixel-heading text-white"
          style={{ textShadow: '2px 2px 0 rgba(0,0,0,0.8)' }}
        >
          POLYDRAFT
        </motion.h1>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 pb-20 overflow-y-auto">
        <ModeSelector />
      </div>

      <BottomNav />
    </main>
  );
}
