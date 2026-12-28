import type { RegionTier } from '@/services/regions';

/**
 * The colour of a region on every map of Italy (the app's and the card to share). `progress` used to be a pale
 * yellow close enough to `gold` that a region barely started could look almost complete at a glance — now it is a
 * coral, the same family as "da visitare" elsewhere in the app, not a metal: a region in progress is not an
 * achievement yet. `empty` is kept near-white (paper, nothing there) and `silver` pushed to a clearly metallic,
 * more saturated grey, so the two never read as the same colour.
 */
export const TIER_FILL: Record<RegionTier, string> = {
  diamond: '#8FD3FF',
  gold: '#F5C542',
  silver: '#9FA9B3',
  progress: '#FF8F6B',
  empty: '#F2ECE1',
};
