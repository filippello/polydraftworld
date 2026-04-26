'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { PackSprite } from '@/components/sprites/PackSprite';
import { WorldPayButton, type WorldPaySuccess } from './WorldPayButton';
import { SignInWithWorldButton } from './SignInWithWorldButton';
import { useWorldAuthStore } from '@/stores/worldAuth';
import { WORLD_PACKS, type WorldPackKey } from '@/lib/world/pricing';

interface PackCardProps {
  packKey: WorldPackKey;
  highlight?: 'gold' | 'parlay';
  variant: 1 | 2 | 3 | 4;
}

function PaidPackCard({ packKey, highlight, variant }: PackCardProps) {
  const router = useRouter();
  const config = WORLD_PACKS[packKey];

  const onPaid = (result: WorldPaySuccess) => {
    // We deliberately do NOT pass premium=true here — that triggers the
    // Solana on-chain payment flow. The World payment is already settled,
    // so we route into the regular open flow with World-only markers.
    const params = new URLSearchParams({
      worldTx: result.transactionId,
      worldRef: result.reference,
      worldMult: String(result.multiplier),
      worldPack: result.packKey,
      worldCards: String(config.cards),
      worldAmt: String(config.amountWld),
    });
    router.push(`/pack/open/sports?${params.toString()}`);
  };

  const ringClass =
    highlight === 'gold'
      ? 'border-game-gold/50 shadow-[0_0_24px_rgba(255,193,7,0.25)]'
      : highlight === 'parlay'
        ? 'border-fuchsia-500/50 shadow-[0_0_24px_rgba(217,70,239,0.25)]'
        : 'border-white/10';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative flex flex-col items-center bg-white/[0.04] backdrop-blur-sm border ${ringClass} rounded-2xl px-3 py-4 w-full`}
    >
      {config.tier > 1 && (
        <span
          className={`absolute -top-2 -right-2 px-2 py-0.5 rounded-full text-[10px] font-pixel-heading text-black ${
            config.tier >= 20 ? 'bg-fuchsia-400' : 'bg-emerald-400'
          }`}
        >
          x{config.tier}
        </span>
      )}
      <div className="h-32 flex items-end justify-center mb-2">
        <PackSprite type="sports" size="lg" variant={variant} />
      </div>
      <p className="text-xs font-pixel-body text-white text-center mb-1 leading-tight">
        {config.label}
      </p>
      <p className="text-[10px] text-gray-500 font-pixel-body mb-3">
        {config.amountWld} WLD
      </p>
      <WorldPayButton
        packKey={packKey}
        label={`Pay ${config.amountWld} WLD`}
        onSuccess={onPaid}
        className="w-full px-3 py-2 rounded-lg bg-emerald-500 text-black font-pixel-body text-xs active:scale-95 transition disabled:opacity-50"
      />
    </motion.div>
  );
}

function FreePackCard({ onOpen }: { onOpen: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative flex flex-col items-center bg-white/[0.04] backdrop-blur-sm border border-white/10 rounded-2xl px-3 py-4 w-full"
    >
      <div className="h-32 flex items-end justify-center mb-2">
        <PackSprite type="sports" size="lg" variant={1} />
      </div>
      <p className="text-xs font-pixel-body text-white text-center mb-1">
        Free Trial
      </p>
      <p className="text-[10px] text-gray-500 font-pixel-body mb-3">
        Try it free
      </p>
      <button
        type="button"
        onClick={onOpen}
        className="w-full px-3 py-2 rounded-lg bg-white/10 text-white font-pixel-body text-xs active:scale-95 transition"
      >
        Open
      </button>
    </motion.div>
  );
}

export function WorldPackPicker() {
  const router = useRouter();
  const worldAddress = useWorldAuthStore((s) => s.address);

  const handleOpenFree = () => {
    router.push('/pack/open/sports');
  };

  return (
    <div className="w-full flex flex-col gap-4 relative z-10">
      {!worldAddress && (
        <div className="bg-white/[0.04] border border-white/10 rounded-xl p-3 flex flex-col items-center gap-2">
          <p className="text-[11px] text-gray-400 font-pixel-body text-center">
            Sign in with World to buy packs
          </p>
          <SignInWithWorldButton />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <FreePackCard onOpen={handleOpenFree} />
        <PaidPackCard packKey="paid" highlight="gold" variant={2} />
        <PaidPackCard packKey="parlay_x10" highlight="parlay" variant={3} />
        <PaidPackCard packKey="parlay_x20" highlight="parlay" variant={4} />
      </div>

      <p className="text-[10px] text-gray-600 font-pixel-body text-center">
        5 events • Parlay packs multiply your score on a perfect run
      </p>
    </div>
  );
}
