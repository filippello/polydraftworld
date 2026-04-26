'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BottomNav } from '@/components/layout/BottomNav';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSessionStore } from '@/stores';
import { isMiniAppMode } from '@/lib/world/flags';
import { WorldLeaderboard } from '@/components/world/WorldLeaderboard';

type LeaderboardTab = 'weekly' | 'alltime';

interface LeaderboardEntry {
  rank: number;
  profileId: string;
  displayName: string;
  avatarUrl?: string;
  totalPoints: number;
  packsOpened: number;
  accuracy: number;
  isCurrentUser?: boolean;
}

interface LeaderboardData {
  entries: LeaderboardEntry[];
  totalPlayers: number;
  userRank?: number;
  userPoints?: number;
  weekLabel?: string;
}

function getRankStyle(rank: number) {
  if (rank === 1) return 'bg-yellow-500 text-black';
  if (rank === 2) return 'bg-gray-300 text-black';
  if (rank === 3) return 'bg-amber-600 text-white';
  return 'bg-game-secondary text-white';
}

function LeaderboardTabs({ tab, onChange, weekLabel }: { tab: LeaderboardTab; onChange: (t: LeaderboardTab) => void; weekLabel: string }) {
  return (
    <div className="flex gap-2">
      <button
        onClick={() => onChange('weekly')}
        className={`flex-1 py-1.5 rounded-full text-xs font-pixel-body text-center transition-all duration-100 ${
          tab === 'weekly'
            ? 'bg-emerald-400/15 text-emerald-400 border border-emerald-400/30'
            : 'bg-game-primary text-gray-500 border border-white/[0.06]'
        }`}
      >
        {weekLabel}
      </button>
      <button
        onClick={() => onChange('alltime')}
        className={`flex-1 py-1.5 rounded-full text-xs font-pixel-body text-center transition-all duration-100 ${
          tab === 'alltime'
            ? 'bg-emerald-400/15 text-emerald-400 border border-emerald-400/30'
            : 'bg-game-primary text-gray-500 border border-white/[0.06]'
        }`}
      >
        All Time
      </button>
    </div>
  );
}

export default function LeaderboardPage() {
  // Mini App MVP: render mocked top-10 instead of real Supabase data.
  if (isMiniAppMode()) {
    return <WorldLeaderboard />;
  }

  // eslint-disable-next-line react-hooks/rules-of-hooks
  return <RealLeaderboardPage />;
}

function RealLeaderboardPage() {
  const anonymousId = useSessionStore((state) => state.anonymousId);
  const [tab, setTab] = useState<LeaderboardTab>('weekly');
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [weekLabel, setWeekLabel] = useState('Weekly');

  useEffect(() => {
    async function fetchLeaderboard() {
      if (!anonymousId) return;

      try {
        setIsLoading(true);
        setError(null);
        const response = await fetch(
          `/api/leaderboard?type=${tab}&limit=10&offset=0&anonymousId=${encodeURIComponent(anonymousId)}`
        );

        if (!response.ok) {
          throw new Error('Failed to fetch leaderboard');
        }

        const result = await response.json();
        setData(result);
        if (result.weekLabel) {
          setWeekLabel(result.weekLabel);
        }
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
        setError('Failed to load leaderboard');
      } finally {
        setIsLoading(false);
      }
    }

    fetchLeaderboard();
  }, [anonymousId, tab]);

  const myRank = data?.userRank ?? '-';
  const myPoints = data?.userPoints ?? 0;

  return (
    <main className="relative flex-1 flex flex-col min-h-screen overflow-hidden">
      {/* Background */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          backgroundImage: 'url(/images/layout/backleader.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          opacity: 0.45,
        }}
      />

      <div className="flex-1 flex flex-col px-5 pb-20 relative z-10">
        {/* Header */}
        <div className="pt-6 pb-3 safe-area-inset-top">
          <h1 className="text-xl font-pixel-heading text-white">
            LEADERBOARD
          </h1>
        </div>

        {/* Tab bar */}
        <div className="mb-3">
          <LeaderboardTabs tab={tab} onChange={setTab} weekLabel={weekLabel} />
        </div>

        {/* My Position */}
        <motion.div
          className="relative rounded-balatro-card border border-cyan-400/15 bg-game-primary p-4 mb-5"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="absolute inset-[5px] border border-cyan-400/10 rounded-[12px] pointer-events-none" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-pixel-body text-gray-500">Your Position</p>
              <p className="text-2xl font-pixel-body text-white mt-1">
                {typeof myRank === 'number' ? `#${myRank}` : myRank}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-pixel-body text-gray-500">Points</p>
              <p className="text-2xl font-pixel-body text-emerald-400 mt-1">{myPoints}</p>
            </div>
          </div>
        </motion.div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex-1 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="relative rounded-balatro-card border border-cyan-400/15 bg-game-primary p-4">
                <div className="absolute inset-[5px] border border-cyan-400/10 rounded-[12px] pointer-events-none" />
                <div className="flex items-center gap-3">
                  <Skeleton variant="circular" width={32} height={32} />
                  <div className="flex-1 space-y-2">
                    <Skeleton variant="text" className="w-32 h-4" />
                    <Skeleton variant="text" className="w-24 h-3" />
                  </div>
                  <div className="text-right space-y-2">
                    <Skeleton variant="text" className="w-12 h-4 ml-auto" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <p className="text-sm font-pixel-body text-red-400 mb-2">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="text-sm font-pixel-body text-game-accent underline"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && data && data.entries.length === 0 && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <p className="text-4xl mb-4">🏆</p>
              <p className="text-sm font-pixel-body text-gray-400">
                {tab === 'weekly' ? 'No players yet this week.' : 'No players yet.'}
              </p>
              <p className="text-sm font-pixel-body text-gray-500 mt-1">
                Be the first to open a pack!
              </p>
            </div>
          </div>
        )}

        {/* Leaderboard entries */}
        {!isLoading && !error && data && data.entries.length > 0 && (
          <>
            <div className="flex-1 space-y-3">
              {data.entries.map((entry, index) => (
                <motion.div
                  key={entry.profileId}
                  className="relative rounded-balatro-card border border-cyan-400/15 bg-game-primary p-4 active:scale-[0.98] transition-transform duration-100"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  {/* Inner border */}
                  <div className="absolute inset-[5px] border border-cyan-400/10 rounded-[12px] pointer-events-none" />

                  <div className="flex items-center gap-3">
                    {/* Rank + Avatar */}
                    <div className="relative">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center overflow-hidden ${entry.avatarUrl ? 'border-2 ' + getRankStyle(entry.rank).split(' ')[0].replace('bg-', 'border-') : getRankStyle(entry.rank)} font-bold text-sm`}>
                        {entry.avatarUrl ? (
                          <img src={entry.avatarUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          entry.rank
                        )}
                      </div>
                      {entry.avatarUrl && (
                        <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold ${getRankStyle(entry.rank)}`}>
                          {entry.rank}
                        </span>
                      )}
                    </div>

                    {/* User info */}
                    <div className="flex-1">
                      <p className="font-pixel-body text-sm text-white">
                        {entry.displayName}
                        {entry.isCurrentUser && (
                          <span className="ml-2 text-xs text-emerald-400">(You)</span>
                        )}
                      </p>
                      <p className="text-xs font-pixel-body text-gray-500">
                        {entry.packsOpened} packs · {(entry.accuracy * 100).toFixed(0)}% accuracy
                      </p>
                    </div>

                    {/* Points */}
                    <div className="text-right">
                      <p className="font-pixel-body text-base text-emerald-400">{entry.totalPoints.toFixed(1)}</p>
                      <p className="text-[10px] font-pixel-body text-gray-500">pts</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Total players */}
            <div className="mt-4 text-center">
              <p className="text-xs font-pixel-body text-gray-600">
                Showing top {data.entries.length} of {data.totalPlayers.toLocaleString()} players
              </p>
            </div>
          </>
        )}
      </div>

      <BottomNav />
    </main>
  );
}
