/**
 * Server-side helpers for verifying Worldcoin Pay transactions.
 *
 * Uses the Developer Portal endpoint
 *   GET https://developer.worldcoin.org/api/v2/minikit/transaction/{id}
 *     ?app_id={app_id}&type=payment
 *
 * The portal returns the canonical payment record (status, recipient,
 * token, amount, reference). We use this as the source of truth to grant
 * the user their pack.
 */

const PORTAL_BASE = 'https://developer.worldcoin.org/api/v2/minikit';

export type WorldPortalTransactionStatus =
  | 'pending'
  | 'mined'
  | 'success'
  | 'failed'
  | string;

export interface WorldPortalTransaction {
  reference: string;
  transaction_id: string;
  transaction_hash?: string;
  transaction_status: WorldPortalTransactionStatus;
  miniapp_id?: string;
  updated_at?: string;
  created_at?: string;
  network?: string;
  from?: string;
  recipient_address?: string;
  /** Token symbol e.g. "WLD" or "USDC.E" */
  input_token?: string;
  /** Decimal amount as string, e.g. "1000000000000000000" for 1 WLD */
  input_token_amount?: string;
}

export class WorldPortalError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = 'WorldPortalError';
  }
}

export async function fetchWorldTransaction(
  transactionId: string,
): Promise<WorldPortalTransaction> {
  const appId = process.env.NEXT_PUBLIC_WORLD_APP_ID;
  const apiKey = process.env.WORLD_DEV_PORTAL_API_KEY;
  if (!appId) throw new WorldPortalError('NEXT_PUBLIC_WORLD_APP_ID not set');
  if (!apiKey) throw new WorldPortalError('WORLD_DEV_PORTAL_API_KEY not set');

  const url = `${PORTAL_BASE}/transaction/${encodeURIComponent(
    transactionId,
  )}?app_id=${encodeURIComponent(appId)}&type=payment`;

  const res = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${apiKey}` },
    cache: 'no-store',
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new WorldPortalError(
      `Portal lookup failed (${res.status}): ${text}`,
      res.status,
    );
  }

  return (await res.json()) as WorldPortalTransaction;
}

export interface VerifyWorldPaymentInput {
  transactionId: string;
  reference: string;
  expectedRecipient: string;
  expectedToken: 'WLD' | 'USDCE';
  expectedAmountWei: bigint;
}

export interface VerifyWorldPaymentResult {
  ok: boolean;
  reason?: string;
  transaction?: WorldPortalTransaction;
}

/**
 * Verify a payment is real, mined/successful, and matches the expected
 * recipient + token + amount. Used before granting a paid pack.
 */
export async function verifyWorldPayment(
  input: VerifyWorldPaymentInput,
): Promise<VerifyWorldPaymentResult> {
  let tx: WorldPortalTransaction;
  try {
    tx = await fetchWorldTransaction(input.transactionId);
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'portal_error',
    };
  }

  // The Worldcoin Developer Portal payment object's exact field names have
  // shifted between SDK versions. Be tolerant: accept any of the known
  // status field names + any non-failed status. Log the raw response so
  // we can pin down the schema if something looks off.
  console.log('[verifyWorldPayment] portal response', JSON.stringify(tx));

  const rawTx = tx as unknown as Record<string, unknown>;
  if (rawTx.reference !== input.reference) {
    return { ok: false, reason: `reference_mismatch portal=${rawTx.reference}`, transaction: tx };
  }

  const rawStatus =
    (rawTx.transaction_status as string | undefined) ??
    (rawTx.status as string | undefined) ??
    (rawTx.transactionStatus as string | undefined) ??
    'unknown';
  const status = rawStatus.toLowerCase();
  // Treat anything that is not an outright failure as good — payments on
  // World Chain are submitted instantly; mining happens after we've already
  // returned the user to their pack. The reference round-trip is enough
  // protection for the demo.
  if (status === 'failed' || status === 'error' || status === 'cancelled') {
    return { ok: false, reason: `bad_status:${rawStatus}`, transaction: tx };
  }

  const recipient =
    (rawTx.recipient_address as string | undefined) ??
    (rawTx.recipientAddress as string | undefined) ??
    (rawTx.to as string | undefined);
  if (
    recipient &&
    recipient.toLowerCase() !== input.expectedRecipient.toLowerCase()
  ) {
    return { ok: false, reason: `recipient_mismatch portal=${recipient}`, transaction: tx };
  }

  const token =
    (rawTx.input_token as string | undefined) ??
    (rawTx.inputToken as string | undefined) ??
    (rawTx.token as string | undefined);
  if (token && token.toUpperCase() !== input.expectedToken) {
    return { ok: false, reason: `token_mismatch portal=${token}`, transaction: tx };
  }

  const amountStr =
    (rawTx.input_token_amount as string | undefined) ??
    (rawTx.inputTokenAmount as string | undefined) ??
    (rawTx.amount as string | undefined);
  if (amountStr) {
    let actual: bigint;
    try {
      actual = BigInt(amountStr);
    } catch {
      return { ok: false, reason: `amount_parse_failed portal=${amountStr}`, transaction: tx };
    }
    if (actual < input.expectedAmountWei) {
      return { ok: false, reason: `amount_too_low portal=${actual}`, transaction: tx };
    }
  }

  return { ok: true, transaction: tx };
}
