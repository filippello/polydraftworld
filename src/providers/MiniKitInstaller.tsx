'use client';

import { useEffect } from 'react';
import { MiniKit } from '@worldcoin/minikit-js';

export function MiniKitInstaller() {
  useEffect(() => {
    const appId = process.env.NEXT_PUBLIC_WORLD_APP_ID;
    if (!appId) return;
    MiniKit.install(appId);
  }, []);

  return null;
}
