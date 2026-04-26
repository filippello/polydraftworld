'use client';

import { useEffect, useCallback, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useSessionStore } from '@/stores/session';
import { useWalletAuthStore } from '@/stores/walletAuth';
import { SolanaWalletProvider } from '@/providers/WalletProvider';
import { MiniKitInstaller } from '@/providers/MiniKitInstaller';
import { WalletGate } from '@/components/auth/WalletGate';
import { getSupabase } from '@/lib/supabase/client';

interface ProvidersProps {
  children: ReactNode;
}

function SessionInitializer({ children }: { children: ReactNode }) {
  const initialize = useSessionStore((state) => state.initialize);
  const isInitialized = useSessionStore((state) => state.isInitialized);
  const anonymousId = useSessionStore((state) => state.anonymousId);
  const isProfileSynced = useSessionStore((state) => state.isProfileSynced);
  const setProfile = useSessionStore((state) => state.setProfile);
  const setProfileId = useSessionStore((state) => state.setProfileId);
  const setProfileSynced = useSessionStore((state) => state.setProfileSynced);

  // If user has connected a wallet, use their wallet-linked profileId
  const walletProfileId = useWalletAuthStore((state) => state.profileId);

  // Track zustand persist hydration to avoid timing issues with Next.js SSR
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Listen for zustand persist finish hydration
    const unsub = useSessionStore.persist.onFinishHydration(() => {
      initialize();
      setHydrated(true);
    });

    // If already hydrated (e.g. hot reload, fast rehydration)
    if (useSessionStore.persist.hasHydrated()) {
      initialize();
      setHydrated(true);
    }

    return unsub;
  }, [initialize]);

  // Sync profile to database after session is initialized
  const initializeProfile = useCallback(async () => {
    // If wallet is linked, use wallet profileId directly
    if (walletProfileId && !isProfileSynced) {
      setProfileId(walletProfileId);
      setProfileSynced(true);
      return;
    }

    // Anonymous profile sync
    if (!anonymousId || isProfileSynced) return;

    try {
      const response = await fetch(`/api/profile?anonymousId=${encodeURIComponent(anonymousId)}`);

      if (!response.ok) {
        console.error('Failed to initialize profile:', response.statusText);
        // Still mark as synced to avoid infinite retries
        setProfileSynced(true);
        return;
      }

      const data = await response.json();

      if (data.profileId && data.profile) {
        setProfileId(data.profileId);
        setProfile(data.profile);
      }

      setProfileSynced(true);
    } catch (error) {
      console.error('Error initializing profile:', error);
      // Still mark as synced to avoid infinite retries
      // The app will work in local-first mode
      setProfileSynced(true);
    }
  }, [anonymousId, isProfileSynced, walletProfileId, setProfile, setProfileId, setProfileSynced]);

  // Initialize profile when ready
  useEffect(() => {
    if (!isInitialized) return;

    if (walletProfileId && !isProfileSynced) {
      initializeProfile();
    } else if (anonymousId && !isProfileSynced) {
      initializeProfile();
    }
  }, [isInitialized, anonymousId, walletProfileId, isProfileSynced, initializeProfile]);

  // Listen for Supabase Auth state changes (OAuth/magic link login)
  const setUserId = useSessionStore((state) => state.setUserId);
  const setLoginMethod = useSessionStore((state) => state.setLoginMethod);

  useEffect(() => {
    const supabase = getSupabase();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event: string, session: { user: { id: string; app_metadata?: Record<string, string> } } | null) => {
        if (event === 'SIGNED_IN' && session?.user) {
          setUserId(session.user.id);
          const provider = session.user.app_metadata?.provider;
          if (provider === 'twitter' || provider === 'x') {
            setLoginMethod('twitter');
          } else if (provider === 'email') {
            setLoginMethod('email');
          }
          // Re-sync profile to pick up linked display name
          setProfileSynced(false);
        }
      }
    );

    // Check existing session on mount
    supabase.auth.getSession().then(({ data }: { data: { session: { user: { id: string; app_metadata?: Record<string, string> } } | null } }) => {
      const session = data.session;
      if (session?.user) {
        setUserId(session.user.id);
        const provider = session.user.app_metadata?.provider;
        if (provider === 'twitter' || provider === 'x') setLoginMethod('twitter');
        else if (provider === 'email') setLoginMethod('email');
      }
    });

    return () => subscription.unsubscribe();
  }, [setUserId, setLoginMethod, setProfileSynced]);

  // Skip loading spinner for landing page
  const pathname = usePathname();
  const isLanding = pathname === '/landing';

  // Show nothing while initializing to prevent hydration mismatch
  if (!isLanding && (!hydrated || !isInitialized)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-game-bg">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 border-4 border-game-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <SolanaWalletProvider>
      <MiniKitInstaller />
      <WalletGate>
        <SessionInitializer>{children}</SessionInitializer>
      </WalletGate>
    </SolanaWalletProvider>
  );
}
