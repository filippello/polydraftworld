'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useActivePacksCount, useTotalPendingReveals } from '@/stores';
import { haptic } from '@/lib/haptics';
import { isMiniAppMode } from '@/lib/world/flags';
import { Gamepad2, Compass, Layers, Trophy, User } from 'lucide-react';

const navItems = [
  { key: 'play', href: '/game', label: 'Play', Icon: Gamepad2 },
  { key: 'explore', href: '/game?mode=explore', label: 'Explore', Icon: Compass },
  { key: 'packs', href: '/my-packs', label: 'Packs', Icon: Layers, showBadge: true },
  { key: 'ranks', href: '/leaderboard', label: 'Ranks', Icon: Trophy },
  { key: 'me', href: '/profile', label: 'Me', Icon: User },
];

const MINIAPP_NAV_KEYS = new Set(['play', 'packs', 'ranks']);

export function BottomNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const mode = searchParams.get('mode');
  const activePacksCount = useActivePacksCount();
  const pendingReveals = useTotalPendingReveals();

  const badgeCount = pendingReveals > 0 ? pendingReveals : activePacksCount;

  const isGamePath = pathname === '/game' || pathname === '/';
  const visibleItems = isMiniAppMode()
    ? navItems.filter((item) => MINIAPP_NAV_KEYS.has(item.key))
    : navItems;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bg-game-bg/90 backdrop-blur-md border-t border-white/[0.04] md:left-1/2 md:right-auto md:-translate-x-1/2 md:max-w-[640px] md:w-full md:bottom-4 md:rounded-b-2xl"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="flex items-center justify-around px-6 h-12">
        {visibleItems.map((item) => {
          let isActive: boolean;
          if (item.key === 'play') {
            isActive = isGamePath && mode !== 'explore';
          } else if (item.key === 'explore') {
            isActive = (isGamePath && mode === 'explore') || pathname.startsWith('/explore');
          } else {
            isActive = pathname === item.href;
          }
          const showBadge = item.showBadge && badgeCount > 0;

          return (
            <Link
              key={item.key}
              href={item.href}
              onClick={() => { if (!isActive) haptic('selection'); }}
              className={`relative flex flex-col items-center justify-center gap-0.5 px-3 py-1 active:scale-90 transition-all duration-150 ${
                isActive ? 'text-white' : 'text-gray-600'
              }`}
            >
              <div className="relative">
                <item.Icon
                  size={20}
                  strokeWidth={isActive ? 2.5 : 1.5}
                  className={isActive ? 'text-emerald-400' : ''}
                />

                {showBadge && (
                  <span
                    className={`absolute -top-1.5 -right-2.5 min-w-[14px] h-3.5 flex items-center justify-center rounded-full text-[8px] font-bold px-0.5 ${
                      pendingReveals > 0
                        ? 'bg-emerald-400 text-black'
                        : 'bg-gray-500 text-white'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </div>
              <span className="text-[9px] font-pixel-body leading-none">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
