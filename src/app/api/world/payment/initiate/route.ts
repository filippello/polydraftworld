import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getWorldPackConfig, type WorldPackKey } from '@/lib/world/pricing';

/**
 * Mint a payment reference for a World Mini App pack purchase.
 *
 * The client calls this *before* MiniKit.pay() so the server controls the
 * canonical amount + recipient + reference. The reference is round-tripped
 * by the World App and returned in the success payload — we re-check it on
 * /api/world/payment/confirm.
 */
export async function POST(request: NextRequest) {
  let body: { packKey?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const packKey = body.packKey as WorldPackKey | undefined;
  if (!packKey) {
    return NextResponse.json({ error: 'missing_packKey' }, { status: 400 });
  }

  const config = getWorldPackConfig(packKey);
  if (!config) {
    return NextResponse.json({ error: 'unknown_pack' }, { status: 400 });
  }

  const recipient = process.env.WORLD_PAYMENT_RECEIVER_ADDRESS;
  if (!recipient || !/^0x[0-9a-fA-F]{40}$/.test(recipient)) {
    return NextResponse.json(
      { error: 'receiver_misconfigured' },
      { status: 500 },
    );
  }

  const reference = crypto.randomUUID().replace(/-/g, '');

  return NextResponse.json({
    reference,
    recipient,
    token: 'WLD' as const,
    amountWld: config.amountWld,
    description: config.description,
  });
}
