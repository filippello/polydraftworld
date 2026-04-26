'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { useSearchParams } from 'next/navigation';
import { BottomNav } from '@/components/layout/BottomNav';
import { PlayHome } from '@/components/game/PlayHome';
import { ExploreHome } from '@/components/game/ExploreHome';
import { haptic } from '@/lib/haptics';
import { GameBackground } from '@/components/game/GameBackground';

type Mode = 'play' | 'explore';

export default function GameHomePage() {
  const searchParams = useSearchParams();

  const urlMode = searchParams.get('mode') === 'explore' ? 'explore' : 'play';
  const [mode, setMode] = useState<Mode>(urlMode);

  // Sync mode state when URL changes (e.g. via BottomNav links)
  useEffect(() => {
    setMode(urlMode);
  }, [urlMode]);

  const [isRefreshing, setIsRefreshing] = useState(false);

  // Pull-to-refresh with native touch events
  const scrollRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef(0);
  const [pullDistance, setPullDistance] = useState(0);
  const pullThresholdCrossed = useRef(false);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    // Brief delay to show the spinner
    await new Promise((r) => setTimeout(r, 600));
    setIsRefreshing(false);
  }, []);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const el = scrollRef.current;
    if (el && el.scrollTop <= 5) {
      touchStartY.current = e.touches[0].clientY;
    } else {
      touchStartY.current = 0;
    }
    pullThresholdCrossed.current = false;
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchStartY.current) return;
    const el = scrollRef.current;
    if (el && el.scrollTop > 5) {
      setPullDistance(0);
      return;
    }
    const dy = Math.max(0, (e.touches[0].clientY - touchStartY.current) * 0.4);
    setPullDistance(dy);
    if (dy > 80 && !pullThresholdCrossed.current) {
      pullThresholdCrossed.current = true;
      haptic('medium');
    }
  }, []);

  const onTouchEnd = useCallback(() => {
    if (pullDistance > 80) {
      handleRefresh();
    }
    setPullDistance(0);
    touchStartY.current = 0;
  }, [pullDistance, handleRefresh]);

  return (
    <main className="flex-1 flex flex-col overflow-hidden">
      {/* Pull-to-refresh indicator */}
      <div
        className="flex justify-center overflow-hidden transition-all duration-150"
        style={{ height: pullDistance > 0 ? Math.min(pullDistance, 60) : 0 }}
      >
        <div
          className="flex items-center justify-center w-8 h-8 rounded-full bg-white/10 mt-1"
          style={{
            opacity: Math.min(pullDistance / 80, 1),
            transform: `rotate(${Math.min(pullDistance / 80, 1) * 180}deg)`,
          }}
        >
          <span className="text-sm">{isRefreshing ? '↻' : '↓'}</span>
        </div>
      </div>

      {/* Header */}
      <div className="pt-3 px-5 pb-2 safe-area-inset-top">
        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-lg font-pixel-heading text-white"
          style={{ textShadow: '2px 2px 0 rgba(0,0,0,0.8)' }}
        >
          POLYDRAFT
        </motion.h1>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 flex flex-col px-4 pb-20 overflow-y-auto relative"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {/* Casino background (Play only) */}
        {mode === 'play' && (
          <>
            <div
              className="absolute inset-0 pointer-events-none"
              aria-hidden="true"
              style={{
                backgroundImage: 'url(/images/layout/back1.png)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                opacity: 0.45,
              }}
            />
            <GameBackground />
          </>
        )}

        {/* Mode content */}
        {mode === 'play' ? <PlayHome /> : <ExploreHome />}
      </div>

      <BottomNav />
    </main>
  );
}
