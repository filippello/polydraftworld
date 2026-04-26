import { NextRequest, NextResponse } from 'next/server';
import { verifySiweMessage } from '@worldcoin/minikit-js/siwe';

const NONCE_COOKIE = 'world_siwe_nonce';

export async function POST(request: NextRequest) {
  let body: { payload?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  const payload = body.payload;
  if (!payload || typeof payload !== 'object') {
    return NextResponse.json({ ok: false, error: 'missing_payload' }, { status: 400 });
  }

  const cookieNonce = request.cookies.get(NONCE_COOKIE)?.value;
  if (!cookieNonce) {
    return NextResponse.json({ ok: false, error: 'no_nonce_cookie' }, { status: 401 });
  }

  let verification;
  try {
    verification = await verifySiweMessage(
      payload as Parameters<typeof verifySiweMessage>[0],
      cookieNonce,
    );
  } catch (err) {
    console.error('[world/siwe-verify] verification threw', err);
    return NextResponse.json(
      { ok: false, error: 'verification_failed' },
      { status: 401 },
    );
  }

  if (!verification.isValid) {
    return NextResponse.json({ ok: false, error: 'invalid_signature' }, { status: 401 });
  }

  const address = verification.siweMessageData.address;

  const res = NextResponse.json({ ok: true, address });
  res.cookies.delete(NONCE_COOKIE);
  return res;
}
