# Polydraft x Worldcoin Mini App

> Hackathon submission for the Worldcoin "Request for World Builders" — a
> fantasy-pack parlay betting Mini App that runs inside World App.

This branch contains only the code we wrote for the Worldcoin integration.
The full Polydraft project (Solana wallet flow, admin dashboard, Supabase
backend, leaderboards, etc.) lives elsewhere and is intentionally **not**
included here. The result does not build standalone — it's a code-only
showcase of how the Mini App ships on top of an existing Next.js app.

A working preview is live for portal/QR testing:

**https://polydraft-mvp.vercel.app**

---

## What it does

Inside World App, the user sees a 4-card pack picker:

| Slot | Pack          | Bet      | Cards | Payout                      |
|------|---------------|----------|-------|-----------------------------|
| 1    | Free Trial    | —        | 5     | leaderboard points          |
| 2    | Pack          | 1 WLD    | 5     | leaderboard points          |
| 3    | Parlay **x10**| 2 WLD    | 3     | real parlay (capped tier 10)|
| 4    | Parlay **x20**| 2 WLD    | 3     | real parlay (capped tier 20)|

For paid packs we run `MiniKit.pay`, verify the transaction via the
Worldcoin Developer Portal, then route into the swipe flow. For parlays we
multiply the picked-side probabilities, derive `1 / combined_prob` as the
payout multiplier, and show both the multiplier and the WLD payout on the
reveal screen. The set of events shown is filtered up-front so even the
worst-case parlay (picking every underdog) stays at or under the pack tier.

Everything is gated behind `NEXT_PUBLIC_WORLD_MINIAPP_MODE=1`, so the same
codebase still serves the regular Polydraft web app when the flag is off.

---

## File map

```
src/
├── providers/
│   └── MiniKitInstaller.tsx         # MiniKit.install(appId) on mount
├── stores/
│   └── worldAuth.ts                 # Zustand store: World address + status
├── lib/world/
│   ├── flags.ts                     # isMiniAppMode() helper
│   ├── pricing.ts                   # 4-pack config + computeParlayPayout()
│   ├── payment.ts                   # Developer Portal verify
│   └── parlay.ts                    # event filtering by tier
├── components/world/
│   ├── SignInWithWorldButton.tsx    # MiniKit.walletAuth (SIWE)
│   ├── WorldPayButton.tsx           # MiniKit.pay end-to-end
│   ├── WorldPackPicker.tsx          # 4-card pack grid
│   ├── ParlayBadge.tsx              # x10 / x20 visual badge
│   └── WorldLeaderboard.tsx         # mocked top-10
└── app/api/world/
    ├── nonce/route.ts               # GET → SIWE nonce in cookie
    ├── siwe-verify/route.ts         # POST → verifySiweMessage
    └── payment/
        ├── initiate/route.ts        # POST → reference + recipient + amount
        └── confirm/route.ts         # POST → portal verification
```

Surgical edits to existing files (kept in this branch for context):

- `src/components/Providers.tsx` — mounts `<MiniKitInstaller />`.
- `src/components/layout/BottomNav.tsx` — filters tabs to Play / Packs / Ranks
  in Mini App mode.
- `src/middleware.ts` — root path redirects to `/game` in Mini App mode.
- `src/app/game/page.tsx` + `src/components/game/PlayHome.tsx` — render
  `<WorldPackPicker />` instead of the legacy free/premium hero.
- `src/app/leaderboard/page.tsx` — short-circuits to the mocked leaderboard.
- `src/app/pack/open/[type]/page.tsx` — reads World URL params, skips the
  Solana payment phase, skips the DB write, swaps the jackpot card for the
  parlay payout when applicable, and shows the right pack art per pack.
- `src/components/sprites/PackSprite.tsx` — `variant: 1|2|3|4` prop maps to
  the four pack PNGs.

---

## Parlay math

```ts
const combinedProb = pickProbabilities.reduce((acc, p) => acc * p, 1);
const multiplier = 1 / combinedProb;
const payoutWld  = bet * multiplier; // bet is 2 WLD for both parlays
```

Event selection (`getEventsForWorldParlay`) keeps any 3-card combination
under the pack's tier:

```
threshold = (1 / tier)^(1 / count)
// x10, 3 cards → underdog ≥ 0.464  (events ~46/54 or more balanced)
// x20, 3 cards → underdog ≥ 0.368  (events ~37/63 or more balanced)
```

Eligible events are sorted by underdog ascending so the picker leans toward
the spiciest legal combo.

---

## What is mocked

- The leaderboard is hardcoded data — there is no on-chain points settlement
  in this MVP.
- Payouts are computed and displayed but no contract pays out yet — the WLD
  leg is one-way (user → receiver). The settlement contract is the next
  iteration.
- Pack opens skip Supabase writes (read-only mode) so the demo never
  pollutes a real database with hackathon traffic.

---

## Tech

- Next.js 14 App Router · TypeScript · Tailwind · Framer Motion
- `@worldcoin/minikit-js` for SIWE + Pay inside World App
- `siwe` + `viem` (peer deps) for SIWE message verification
- Worldcoin Developer Portal API for transaction verification
- Zustand for client state
