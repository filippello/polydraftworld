import { NextRequest, NextResponse } from 'next/server';
import { parseUnits } from 'viem';
import { getWorldPackConfig, type WorldPackKey } from '@/lib/world/pricing';
import { verifyWorldPayment } from '@/lib/world/payment';

const WLD_DECIMALS = 18;

export async function POST(request: NextRequest) {
  let body: {
    packKey?: string;
    reference?: string;
    transactionId?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const packKey = body.packKey as WorldPackKey | undefined;
  const { reference, transactionId } = body;
  if (!packKey || !reference || !transactionId) {
    return NextResponse.json({ error: 'missing_fields' }, { status: 400 });
  }

  const config = getWorldPackConfig(packKey);
  if (!config) {
    return NextResponse.json({ error: 'unknown_pack' }, { status: 400 });
  }

  const recipient = process.env.WORLD_PAYMENT_RECEIVER_ADDRESS;
  if (!recipient) {
    return NextResponse.json(
      { error: 'receiver_misconfigured' },
      { status: 500 },
    );
  }

  const result = await verifyWorldPayment({
    transactionId,
    reference,
    expectedRecipient: recipient,
    expectedToken: 'WLD',
    expectedAmountWei: parseUnits(config.amountWld.toString(), WLD_DECIMALS),
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, reason: result.reason ?? 'verify_failed' },
      { status: 402 },
    );
  }

  return NextResponse.json({
    ok: true,
    packKey,
    multiplier: config.tier,
    cards: config.cards,
    transactionId,
    reference,
  });
}
