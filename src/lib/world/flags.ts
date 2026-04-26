/**
 * Worldcoin Mini App feature flag.
 *
 * Why: the hackathon MVP runs inside World App and only exposes the Play
 * surface + the 3 pack flows. The full Polydraft app (Explore, Portfolio,
 * Leaderboard, Profile) stays in the codebase but is hidden when this flag
 * is on, so we can ship the MVP without ripping out existing features.
 *
 * Toggle with NEXT_PUBLIC_WORLD_MINIAPP_MODE=1 in .env.local.
 */
export function isMiniAppMode(): boolean {
  return process.env.NEXT_PUBLIC_WORLD_MINIAPP_MODE === '1';
}
