'use client';

import { motion } from 'framer-motion';
import { BottomNav } from '@/components/layout/BottomNav';

interface MockEntry {
  rank: number;
  username: string;
  address: string;
  wld: number;
  packs: number;
  accuracy: number;
  isUser?: boolean;
}

const MOCK_TOP: MockEntry[] = [
  { rank: 1, username: 'sniper.world',    address: '0x4f…ae12', wld: 412.50, packs: 87, accuracy: 0.84 },
  { rank: 2, username: 'cardking',        address: '0x9b…77c1', wld: 308.10, packs: 62, accuracy: 0.79 },
  { rank: 3, username: 'parlay_queen',    address: '0x12…9f4d', wld: 274.40, packs: 71, accuracy: 0.76 },
  { rank: 4, username: 'fili',            address: '0x8b…1d14', wld: 188.00, packs: 33, accuracy: 0.71, isUser: true },
  { rank: 5, username: 'degen.eth',       address: '0xab…0042', wld: 162.30, packs: 54, accuracy: 0.68 },
  { rank: 6, username: 'orb_master',      address: '0x33…ccdd', wld: 144.80, packs: 41, accuracy: 0.72 },
  { rank: 7, username: 'world_builder',   address: '0x7e…b231', wld: 121.60, packs: 38, accuracy: 0.65 },
  { rank: 8, username: 'pixel_punter',    address: '0xff…1a2b', wld: 98.20,  packs: 29, accuracy: 0.69 },
  { rank: 9, username: 'lucky.dev',       address: '0x55…ed90', wld: 76.40,  packs: 24, accuracy: 0.62 },
  { rank: 10, username: 'newcomer',       address: '0x10…7777', wld: 41.90,  packs: 12, accuracy: 0.58 },
];

function rankBadge(rank: number) {
  if (rank === 1) return 'bg-yellow-500 text-black';
  if (rank === 2) return 'bg-gray-300 text-black';
  if (rank === 3) return 'bg-amber-600 text-white';
  return 'bg-white/10 text-white';
}

function rankEmoji(rank: number) {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return null;
}

export function WorldLeaderboard() {
  const me = MOCK_TOP.find((e) => e.isUser);
  return (
    <main className="flex-1 flex flex-col overflow-hidden">
      <div className="pt-4 px-5 pb-3 safe-area-inset-top">
        <h1 className="text-lg font-pixel-heading text-white">LEADERBOARD</h1>
        <p className="text-[11px] text-gray-500 font-pixel-body mt-1">
          Weekly · WLD won · Top 10
        </p>
      </div>

      {/* User stat strip */}
      {me && (
        <div className="mx-5 mb-4 rounded-xl border border-emerald-400/30 bg-emerald-400/[0.05] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-7 h-7 flex items-center justify-center rounded-full text-[10px] font-pixel-heading ${rankBadge(me.rank)}`}>
              #{me.rank}
            </div>
            <div className="leading-tight">
              <p className="text-sm font-pixel-body text-white">You</p>
              <p className="text-[10px] text-gray-500 font-pixel-body">{me.address}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-pixel-body text-emerald-400 font-bold">
              {me.wld.toFixed(1)} WLD
            </p>
            <p className="text-[10px] text-gray-500 font-pixel-body">
              {me.packs} packs · {Math.round(me.accuracy * 100)}%
            </p>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-5 pb-24">
        <div className="space-y-2">
          {MOCK_TOP.map((entry, i) => {
            const emoji = rankEmoji(entry.rank);
            return (
              <motion.div
                key={entry.rank}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className={`flex items-center justify-between rounded-xl px-3 py-2.5 border ${
                  entry.isUser
                    ? 'border-emerald-400/40 bg-emerald-400/[0.07]'
                    : 'border-white/[0.06] bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-7 h-7 shrink-0 flex items-center justify-center rounded-full text-[10px] font-pixel-heading ${rankBadge(
                      entry.rank,
                    )}`}
                  >
                    {emoji ?? `#${entry.rank}`}
                  </div>
                  <div className="leading-tight min-w-0">
                    <p className="text-xs font-pixel-body text-white truncate">
                      {entry.username}
                    </p>
                    <p className="text-[9px] text-gray-500 font-pixel-body truncate">
                      {entry.address}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-pixel-body text-emerald-400 font-bold">
                    {entry.wld.toFixed(1)} WLD
                  </p>
                  <p className="text-[9px] text-gray-500 font-pixel-body">
                    {entry.packs} · {Math.round(entry.accuracy * 100)}%
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>

        <p className="mt-6 text-center text-[9px] text-gray-600 font-pixel-body">
          Mocked data · resets every Monday 00:00 UTC
        </p>
      </div>

      <BottomNav />
    </main>
  );
}
