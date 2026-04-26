import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type WorldAuthStatus =
  | 'idle'
  | 'requesting_nonce'
  | 'awaiting_signature'
  | 'verifying'
  | 'authenticated'
  | 'error';

interface WorldAuthState {
  address: string | null;
  status: WorldAuthStatus;
  error: string | null;

  setStatus: (status: WorldAuthStatus, error?: string | null) => void;
  setAuthenticated: (address: string) => void;
  logout: () => void;
}

export const useWorldAuthStore = create<WorldAuthState>()(
  persist(
    (set) => ({
      address: null,
      status: 'idle',
      error: null,

      setStatus: (status, error) => set({ status, error: error ?? null }),

      setAuthenticated: (address) =>
        set({ address, status: 'authenticated', error: null }),

      logout: () => set({ address: null, status: 'idle', error: null }),
    }),
    {
      name: 'polydraft-world-auth',
      partialize: (state) => ({ address: state.address }),
    },
  ),
);
