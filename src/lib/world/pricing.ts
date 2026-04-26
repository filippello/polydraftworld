/**
 * Pricing for the 3 World Mini App packs.
 *
 * The server is the source of truth for prices — never trust an amount sent
 * from the client. To change a price, edit it here.
 *
 * Amounts are in whole WLD units; we'll convert to base units with the
 * `tokenToDecimals` helper from MiniKit when sending the payment.
 */
export type WorldPackKey = 'paid' | 'parlay_x10' | 'parlay_x20';

export interface WorldPackConfig {
  /** Internal pack-type slug used by the existing pack creation flow. */
  packTypeSlug: string;
  /** Human-readable label shown in the pay modal. */
  label: string;
  /** Description sent in the MiniKit payment payload. */
  description: string;
  /** Price in whole WLD. */
  amountWld: number;
  /** Number of cards/events in the pack. */
  cards: number;
  /**
   * Visual tier label (e.g. 10 → "PARLAY x10", 20 → "PARLAY x20"). Pure
   * branding — payouts are NOT capped at this value, the multiplier shown
   * is whatever the math (1 / combined_prob) produces.
   */
  tier: number;
}

export const WORLD_PACKS: Record<WorldPackKey, WorldPackConfig> = {
  paid: {
    packTypeSlug: 'sports',
    label: 'Pack',
    description: 'Polydraft Pack',
    amountWld: 1,
    cards: 5,
    tier: 1,
  },
  parlay_x10: {
    packTypeSlug: 'sports',
    label: 'Parlay x10',
    description: 'Polydraft Parlay x10',
    amountWld: 2,
    cards: 3,
    tier: 10,
  },
  parlay_x20: {
    packTypeSlug: 'sports',
    label: 'Parlay x20',
    description: 'Polydraft Parlay x20',
    amountWld: 2,
    cards: 3,
    tier: 20,
  },
};

/**
 * Compute parlay payout from picked-side probabilities.
 *
 * Combined probability = product of each pick's win probability.
 * Multiplier = 1 / combined_probability (true parlay odds, no cap).
 * Payout = amountWld * multiplier.
 */
export function computeParlayPayout(
  pickProbabilities: number[],
  amountWld: number,
): {
  combinedProb: number;
  multiplier: number;
  payoutWld: number;
} {
  if (pickProbabilities.length === 0) {
    return { combinedProb: 0, multiplier: 0, payoutWld: 0 };
  }
  const combinedProb = pickProbabilities.reduce((acc, p) => acc * p, 1);
  const multiplier = combinedProb > 0 ? 1 / combinedProb : 0;
  const payoutWld = amountWld * multiplier;
  return { combinedProb, multiplier, payoutWld };
}

export function getWorldPackConfig(key: string): WorldPackConfig | null {
  return (WORLD_PACKS as Record<string, WorldPackConfig>)[key] ?? null;
}
