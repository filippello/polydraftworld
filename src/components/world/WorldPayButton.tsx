'use client';

import { useCallback, useState } from 'react';
import { MiniKit } from '@worldcoin/minikit-js';
import { Tokens, tokenToDecimals } from '@worldcoin/minikit-js/commands';
import { haptic } from '@/lib/haptics';
import type { WorldPackKey } from '@/lib/world/pricing';

interface InitiateResponse {
  reference: string;
  recipient: string;
  token: 'WLD';
  amountWld: number;
  description: string;
}

export interface WorldPaySuccess {
  packKey: WorldPackKey;
  reference: string;
  transactionId: string;
  multiplier: number;
}

interface Props {
  packKey: WorldPackKey;
  label?: string;
  className?: string;
  onSuccess: (result: WorldPaySuccess) => void;
  onError?: (reason: string) => void;
}

type PayState = 'idle' | 'initiating' | 'paying' | 'confirming' | 'success' | 'error';

export function WorldPayButton({
  packKey,
  label,
  className,
  onSuccess,
  onError,
}: Props) {
  const [state, setState] = useState<PayState>('idle');
  const [error, setError] = useState<string | null>(null);

  const handlePay = useCallback(async () => {
    haptic('selection');
    setError(null);

    if (!MiniKit.isInstalled()) {
      const reason = 'Open inside World App to pay.';
      setState('error');
      setError(reason);
      onError?.(reason);
      return;
    }

    try {
      setState('initiating');
      const initiateUrl = '/api/world/payment/initiate';
      const initiateRes = await fetch(initiateUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ packKey }),
      });
      // DEBUG: capture absolute URL + raw body so the on-screen error tells
      // us exactly which deployment served the request.
      const absUrl =
        typeof window !== 'undefined'
          ? new URL(initiateUrl, window.location.origin).toString()
          : initiateUrl;
      const bodyText = await initiateRes.text();
      console.log('[WorldPayButton] initiate', {
        absUrl,
        status: initiateRes.status,
        body: bodyText,
      });
      if (!initiateRes.ok) {
        const host = typeof window !== 'undefined' ? window.location.host : '?';
        const reason = `initiate_failed:${initiateRes.status} host=${host} body=${bodyText.slice(0, 120)}`;
        setState('error');
        setError(reason);
        onError?.(reason);
        return;
      }
      let init: InitiateResponse;
      try {
        init = JSON.parse(bodyText) as InitiateResponse;
      } catch (parseErr) {
        const reason = `initiate_parse_failed:${parseErr instanceof Error ? parseErr.message : 'unknown'}`;
        setState('error');
        setError(reason);
        onError?.(reason);
        return;
      }

      setState('paying');
      const payResult = await MiniKit.pay({
        reference: init.reference,
        to: init.recipient,
        tokens: [
          {
            symbol: Tokens.WLD,
            token_amount: tokenToDecimals(
              init.amountWld,
              Tokens.WLD,
            ).toString(),
          },
        ],
        description: init.description,
      });

      if (payResult.executedWith !== 'minikit') {
        const reason = 'pay_fallback_unsupported';
        setState('error');
        setError(reason);
        onError?.(reason);
        return;
      }

      // PayResult.data uses camelCase `transactionId`. The raw MiniApp
      // payload (when accessed differently) uses snake_case `transaction_id`.
      // Accept both so we don't break if the SDK shape shifts.
      const data = payResult.data as {
        transactionId?: string;
        transaction_id?: string;
        reference?: string;
      };
      const transactionId = data.transactionId ?? data.transaction_id;

      console.log('[WorldPayButton] pay result', {
        executedWith: payResult.executedWith,
        keys: Object.keys(data ?? {}),
        transactionId,
      });

      if (!transactionId) {
        const keys = Object.keys(data ?? {}).join(',');
        const reason = `no_transaction_id keys=${keys}`;
        setState('error');
        setError(reason);
        onError?.(reason);
        return;
      }

      setState('confirming');
      const confirmRes = await fetch('/api/world/payment/confirm', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          packKey,
          reference: init.reference,
          transactionId,
        }),
      });

      const confirmJson = (await confirmRes.json()) as {
        ok: boolean;
        reason?: string;
        multiplier?: number;
      };

      if (!confirmRes.ok || !confirmJson.ok) {
        const reason = confirmJson.reason ?? 'confirm_failed';
        setState('error');
        setError(reason);
        onError?.(reason);
        return;
      }

      setState('success');
      onSuccess({
        packKey,
        reference: init.reference,
        transactionId,
        multiplier: confirmJson.multiplier ?? 1,
      });
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'unknown_error';
      console.error('[WorldPayButton] error', err);
      setState('error');
      setError(reason);
      onError?.(reason);
    }
  }, [packKey, onSuccess, onError]);

  const isBusy =
    state === 'initiating' || state === 'paying' || state === 'confirming';

  const buttonLabel = (() => {
    if (state === 'initiating') return 'Preparing…';
    if (state === 'paying') return 'Confirm in World App…';
    if (state === 'confirming') return 'Verifying…';
    if (state === 'success') return 'Paid ✓';
    return label ?? 'Pay with WLD';
  })();

  return (
    <div className="flex flex-col items-stretch gap-1">
      <button
        type="button"
        onClick={handlePay}
        disabled={isBusy || state === 'success'}
        className={
          className ??
          'px-4 py-2 rounded-lg bg-emerald-500 text-black font-pixel-body text-sm active:scale-95 transition disabled:opacity-50'
        }
      >
        {buttonLabel}
      </button>
      {state === 'error' && error && (
        <span className="text-[9px] text-red-400 font-pixel-body break-all whitespace-pre-wrap leading-tight">
          {error}
        </span>
      )}
    </div>
  );
}
