import type { RegionTier } from '@/services/regions';

/**
 * The colour of a region on every map of Italy (the app's and the card to share). `progress` used to be a pale
 * yellow close enough to `gold` that a region barely started could look almost complete at a glance — now it is a
 * dull terracotta, out of the gold/silver families entirely, so "in corso" never reads as "quasi fatta".
 */
export const TIER_FILL: Record<RegionTier, string> = {
  diamond: '#8FD3FF',
  gold: '#F5C542',
  silver: '#B9C2CB',
  progress: '#D9A46B',
  empty: '#E4DED3',
};
