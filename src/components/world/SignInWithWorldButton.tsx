'use client';

import { useCallback } from 'react';
import { MiniKit } from '@worldcoin/minikit-js';
import { useWorldAuthStore } from '@/stores/worldAuth';
import { haptic } from '@/lib/haptics';

interface Props {
  onSuccess?: (address: string) => void;
  className?: string;
  label?: string;
}

export function SignInWithWorldButton({ onSuccess, className, label }: Props) {
  const status = useWorldAuthStore((s) => s.status);
  const error = useWorldAuthStore((s) => s.error);
  const address = useWorldAuthStore((s) => s.address);
  const setStatus = useWorldAuthStore((s) => s.setStatus);
  const setAuthenticated = useWorldAuthStore((s) => s.setAuthenticated);
  const logout = useWorldAuthStore((s) => s.logout);

  const isBusy =
    status === 'requesting_nonce' ||
    status === 'awaiting_signature' ||
    status === 'verifying';

  const handleClick = useCallback(async () => {
    haptic('selection');

    if (status === 'authenticated') {
      logout();
      return;
    }

    // MiniKit only works inside World App (or with a wagmi fallback we
    // haven't wired). Surface a clear error instead of silently failing.
    if (!MiniKit.isInstalled()) {
      setStatus(
        'error',
        'Open this app inside World App to sign in with World.',
      );
      return;
    }

    try {
      setStatus('requesting_nonce');
      const nonceRes = await fetch('/api/world/nonce');
      if (!nonceRes.ok) throw new Error('nonce_request_failed');
      const { nonce } = (await nonceRes.json()) as { nonce: string };

      setStatus('awaiting_signature');
      const result = await MiniKit.walletAuth({
        nonce,
        statement: 'Sign in to Polydraft.',
        expirationTime: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
      });

      if (result.executedWith !== 'minikit') {
        setStatus(
          'error',
          'Wallet auth fallback not implemented yet — open inside World App.',
        );
        return;
      }

      setStatus('verifying');
      const verifyRes = await fetch('/api/world/siwe-verify', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ payload: result.data }),
      });

      const verifyJson = (await verifyRes.json()) as {
        ok: boolean;
        address?: string;
        error?: string;
      };

      if (!verifyJson.ok || !verifyJson.address) {
        setStatus('error', verifyJson.error ?? 'verify_failed');
        return;
      }

      setAuthenticated(verifyJson.address);
      onSuccess?.(verifyJson.address);
    } catch (err) {
      console.error('[SignInWithWorld] error', err);
      setStatus('error', err instanceof Error ? err.message : 'unknown_error');
    }
  }, [status, logout, setStatus, setAuthenticated, onSuccess]);

  const buttonLabel = (() => {
    if (status === 'authenticated' && address) {
      return `Disconnect (${address.slice(0, 6)}…${address.slice(-4)})`;
    }
    if (status === 'requesting_nonce') return 'Preparing…';
    if (status === 'awaiting_signature') return 'Waiting for signature…';
    if (status === 'verifying') return 'Verifying…';
    return label ?? 'Sign in with World';
  })();

  return (
    <div className="flex flex-col items-stretch gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={isBusy}
        className={
          className ??
          'px-4 py-2 rounded-lg bg-emerald-500 text-black font-pixel-body text-sm active:scale-95 transition disabled:opacity-50'
        }
      >
        {buttonLabel}
      </button>
      {error && status === 'error' && (
        <span className="text-[10px] text-red-400 font-pixel-body">{error}</span>
      )}
    </div>
  );
}
