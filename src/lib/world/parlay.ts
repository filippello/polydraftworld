import type { Event } from '@/types';
import { getPool, selectEventsFromPoolRandom } from '@/lib/pools';

/**
 * Underdog probability of an event = the smallest pickable side's prob.
 * That's the worst case for the house — if the user picks the underdog,
 * this is what gets multiplied into the parlay.
 */
function underdogProb(event: Event): number {
  const probs: number[] = [event.outcome_a_probability, event.outcome_b_probability];
  if (event.supports_draw && event.outcome_draw_probability != null) {
    probs.push(event.outcome_draw_probability);
  }
  return Math.min(...probs);
}

/**
 * Pick `count` events for a parlay pack such that, even if the user picks
 * the underdog of every event, the combined multiplier won't exceed `tier`.
 *
 * Strategy: per-event lower bound is `(1/tier)^(1/count)` — if every event's
 * underdog is at least that, the worst-case product is >= 1/tier, so the
 * worst-case multiplier is <= tier.
 *
 * Among eligible events we sort by underdog ASCENDING (least balanced first
 * within the eligible set), so the user gets the spiciest possible parlay
 * still under the cap. Falls back to the most-balanced events available if
 * fewer than `count` events meet the threshold.
 */
export async function getEventsForWorldParlay(
  packTypeSlug: string,
  count: number,
  tier: number,
): Promise<Event[]> {
  const pool = await getPool(packTypeSlug);
  if (!pool) return [];

  const threshold = Math.pow(1 / Math.max(1, tier), 1 / Math.max(1, count));

  const ranked = [...pool.events].map((e) => ({
    event: e,
    underdog: underdogProb(e),
  }));

  const eligible = ranked
    .filter((r) => r.underdog >= threshold)
    .sort((a, b) => a.underdog - b.underdog); // closest to threshold first

  let chosen: typeof ranked;
  if (eligible.length >= count) {
    chosen = eligible.slice(0, count);
  } else {
    // Fall back: take the `count` events with the highest underdog (most
    // balanced) so we're as close to the cap as the pool allows.
    chosen = ranked.sort((a, b) => b.underdog - a.underdog).slice(0, count);
  }

  // Run through the rarity-aware selection so picked events get rarityInfo
  // attached, then truncate. selectEventsFromPoolRandom only adds metadata,
  // it doesn't filter — but it expects a pool, so we wrap a fake one.
  const subPool = { ...pool, events: chosen.map((c) => c.event) };
  return selectEventsFromPoolRandom(subPool, count);
}
