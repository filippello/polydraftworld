'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PackSprite } from '@/components/sprites/PackSprite';
import { PackListItem } from '@/components/packs';
import { LoginModal } from '@/components/auth/LoginModal';
import { useSessionStore, usePackSummaries, useTotalPendingReveals } from '@/stores';
import { useWalletAuthStore } from '@/stores/walletAuth';
import { isMiniAppMode } from '@/lib/world/flags';
import { WorldPackPicker } from '@/components/world/WorldPackPicker';

interface WeeklyPackStatus {
  packsOpenedThisWeek: number;
  packsRemaining: number;
  canOpenPack: boolean;
  weeklyLimit: number;
  weekEndsAt?: string;
}

interface PlayHomeProps {
  onRefresh?: () => void;
}

export function PlayHome({ onRefresh }: PlayHomeProps) {
  const router = useRouter();
  const profile = useSessionStore((state) => state.profile);
  const anonymousId = useSessionStore((state) => state.anonymousId);
  const isProfileSynced = useSessionStore((state) => state.isProfileSynced);
  const isSessionAuth = useSessionStore((state) => state.isAuthenticated);
  const walletStatus = useWalletAuthStore((state) => state.status);
  const isAuthenticated = isSessionAuth || walletStatus === 'authenticated';
  const [weeklyStatus, setWeeklyStatus] = useState<WeeklyPackStatus | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const packSummaries = usePackSummaries();
  const pendingReveals = useTotalPendingReveals();

  const activePacks = packSummaries.filter((p) => p.status !== 'completed');
  const previewPacks = activePacks.slice(0, 3);
  const remainingActivePacks = activePacks.length - previewPacks.length;
  const hasActivePacks = activePacks.length > 0;

  const localPacksThisWeek = (() => {
    const now = new Date();
    const day = now.getUTCDay();
    const diff = day === 0 ? -6 : 1 - day;
    const monday = new Date(now);
    monday.setUTCDate(now.getUTCDate() + diff);
    monday.setUTCHours(0, 0, 0, 0);
    return packSummaries.filter((pack) => new Date(pack.openedAt) >= monday).length;
  })();

  const fetchWeeklyStatus = useCallback(async () => {
    if (!anonymousId || !isProfileSynced) return;
    try {
      const response = await fetch(
        `/api/packs/availability?anonymousId=${encodeURIComponent(anonymousId)}`
      );
      if (response.ok) {
        const data = await response.json();
        setWeeklyStatus(data);
      }
    } catch (error) {
      console.error('Error fetching weekly status:', error);
    }
  }, [anonymousId, isProfileSynced]);

  useEffect(() => {
    fetchWeeklyStatus();
  }, [fetchWeeklyStatus]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchWeeklyStatus();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [fetchWeeklyStatus]);

  // Expose refresh to parent
  useEffect(() => {
    if (onRefresh) return;
  }, [onRefresh]);

  const weeklyLimit = weeklyStatus?.weeklyLimit ?? 2;
  const apiPacksOpened = weeklyStatus?.packsOpenedThisWeek ?? 0;
  const packsOpenedThisWeek = Math.max(localPacksThisWeek, apiPacksOpened);
  const packsRemaining = Math.max(0, weeklyLimit - packsOpenedThisWeek);

  const handleOpenFreePack = () => {
    // After first pack, require login to open more
    if (packsOpenedThisWeek >= 1 && !isAuthenticated) {
      setShowLoginModal(true);
      return;
    }
    router.push('/pack/open/sports');
  };

  const handleBuyPack = () => {
    router.push('/pack/open/sports?premium=true');
  };

  const miniApp = isMiniAppMode();

  return (
    <>
      {/* Stats row */}
      <div className="flex gap-2 mb-6 relative z-10">
        <div className="flex-1 bg-white/[0.03] rounded-xl border border-white/[0.06] backdrop-blur-sm py-2.5 px-3 text-center touch-press">
          <p className="text-lg font-bold font-pixel-body text-white">{profile?.total_packs_opened ?? 0}</p>
          <p className="text-[10px] text-gray-500 font-pixel-body uppercase">Packs</p>
        </div>
        <div className="flex-1 bg-white/[0.03] rounded-xl border border-white/[0.06] backdrop-blur-sm py-2.5 px-3 text-center touch-press">
          <p className="text-lg font-bold font-pixel-body text-white">{profile?.total_correct_picks ?? 0}</p>
          <p className="text-[10px] text-gray-500 font-pixel-body uppercase">Correct</p>
        </div>
        <div className="flex-1 bg-white/[0.03] rounded-xl border border-white/[0.06] backdrop-blur-sm py-2.5 px-3 text-center touch-press">
          <p className="text-lg font-bold font-pixel-body text-white">{profile?.current_streak ?? 0}</p>
          <p className="text-[10px] text-gray-500 font-pixel-body uppercase">Streak</p>
        </div>
      </div>

      {/* Pack area — centered hero */}
      <div className="flex-1 flex flex-col items-center justify-center relative z-10">
        {miniApp ? (
          <WorldPackPicker />
        ) : (
        <>
        <div className="flex items-end justify-center gap-8 mb-4">
          {/* Free packs */}
          <div className="flex flex-col items-center w-40">
            <p className="text-xs text-gray-400 mb-3 uppercase tracking-wider font-pixel-body">
              Free Packs
            </p>
            {packsRemaining > 0 ? (
              <div className="relative flex justify-center items-end h-44">
                <div className="absolute z-[2] cursor-pointer" onClick={handleOpenFreePack}>
                  <motion.div
                    className="cursor-pointer origin-bottom relative pack-shimmer"
                    style={{ rotate: packsRemaining >= 2 ? -8 : 0, x: packsRemaining >= 2 ? -16 : 0 }}
                    whileTap={{ scale: 0.93 }}
                    animate={{
                      y: [0, -8, 0],
                      rotate: packsRemaining >= 2 ? [-8, -6, -8] : [0, 1, 0],
                    }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <PackSprite type="sports" size="lg" glowing />
                  </motion.div>
                </div>
                {packsRemaining >= 2 && (
                  <div className="absolute z-[1] cursor-pointer" onClick={handleOpenFreePack}>
                    <motion.div
                      className="cursor-pointer origin-bottom"
                      style={{ rotate: 8, x: 16 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <PackSprite type="sports" size="lg" />
                    </motion.div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-end justify-center h-44 opacity-30">
                <PackSprite type="sports" size="lg" />
              </div>
            )}

            {/* Packs remaining dots */}
            <div className="flex items-center gap-1.5 mt-3">
              {Array.from({ length: weeklyLimit }).map((_, i) => (
                <div
                  key={i}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    i < packsRemaining
                      ? 'bg-emerald-400'
                      : 'bg-white/10'
                  }`}
                />
              ))}
            </div>

            {packsRemaining > 0 ? (
              <motion.p
                className="text-sm font-pixel-body text-emerald-400 mt-2"
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                Tap to Open
              </motion.p>
            ) : (
              <p className="text-xs text-gray-600 font-pixel-body mt-2">Next Monday</p>
            )}
          </div>

          {/* Divider */}
          <div className="h-44 w-px bg-white/[0.06] self-center" />

          {/* Premium pack */}
          <div className="flex flex-col items-center w-40">
            <p className="text-xs text-game-gold mb-3 uppercase tracking-wider font-bold font-pixel-body">
              Premium
            </p>
            <div className="flex items-end justify-center h-44">
              <motion.div
                className="cursor-pointer"
                whileTap={{ scale: 0.93 }}
                onClick={handleBuyPack}
              >
                <PackSprite type="sports" size="lg" premium />
              </motion.div>
            </div>
            <motion.div
              className="mt-3 bg-game-gold/90 text-black px-3 py-1 rounded-full text-xs font-bold font-pixel-body shadow-lg cursor-pointer active:scale-95 transition-transform"
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              onClick={handleBuyPack}
            >
              100 $PLAY
            </motion.div>
          </div>
        </div>

        <p className="text-[10px] text-gray-600 font-pixel-body">
          5 events • Make your picks • Win USD
        </p>
        </>
        )}
      </div>

      {/* Active packs section */}
      <AnimatePresence>
        {hasActivePacks && (
          <motion.div
            className="mt-6 relative z-10"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-gray-400 font-pixel-body">
                In Progress
                {pendingReveals > 0 && (
                  <motion.span
                    className="text-emerald-400 font-bold ml-2"
                    animate={{ opacity: [0.6, 1, 0.6] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  >
                    {pendingReveals} ready
                  </motion.span>
                )}
              </p>
              {activePacks.length > 3 && (
                <Link
                  href="/my-packs"
                  className="text-xs text-gray-500 hover:text-white font-pixel-body transition-colors active:scale-95"
                >
                  See all →
                </Link>
              )}
            </div>
            <div className="space-y-2">
              {previewPacks.map((pack, index) => (
                <PackListItem key={pack.id} pack={pack} index={index} />
              ))}
            </div>
            {remainingActivePacks > 0 && activePacks.length <= 3 && (
              <Link
                href="/my-packs"
                className="mt-3 text-xs text-gray-500 hover:text-white font-pixel-body inline-block transition-colors active:scale-95"
              >
                +{remainingActivePacks} more →
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {!hasActivePacks && packSummaries.length > 0 && (
        <Link
          href="/my-packs"
          className="mt-6 text-xs text-gray-500 hover:text-white font-pixel-body inline-block transition-colors active:scale-95 relative z-10"
        >
          View pack history →
        </Link>
      )}

      <LoginModal isOpen={showLoginModal} onClose={() => setShowLoginModal(false)} />
    </>
  );
}
