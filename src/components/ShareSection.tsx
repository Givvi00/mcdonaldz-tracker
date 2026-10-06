import { useEffect, useState } from 'react';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { getAchievements } from '@/services/db';
import { regionRecordType, regionSummaries, regionTier, type RegionTier } from '@/services/regions';
import { ShareSheet } from '@/components/ShareSheet';
import { Icon } from '@/components/ui/Icon';
import { levelInfo } from '@/utils/foodTheme';
import type { Achievement } from '@shared/types';

/** Profilo: la riga "Condividi i tuoi numeri" che apre lo scontrino da inviare o salvare */
export function ShareSection() {
  const { user, visits, mcdonalds, getVisitedCount, getCountedTotal, getRegionStats } = useMcdonaldStore();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    if (user) getAchievements(user.id).then(setAchievements);
  }, [user, visits]);

  const regionOf = new Map(mcdonalds.map(m => [m.id, m.region]));
  const verifiedByRegion = new Map<string, number>();
  for (const v of visits) {
    const region = v.verified ? regionOf.get(v.mcdonaldId) : undefined;
    if (region) verifiedByRegion.set(region, (verifiedByRegion.get(region) ?? 0) + 1);
  }
  const summaries = regionSummaries(mcdonalds, visits);
  const unlockedIds = new Set(achievements.map(a => a.type));
  const wasComplete = new Set(summaries.map(r => r.region).filter(r => unlockedIds.has(regionRecordType(r))));
  const tiers: Record<string, RegionTier> = {};
  for (const r of summaries) tiers[r.region] = regionTier(r, wasComplete.has(r.region));

  const visited = getVisitedCount();
  const level = levelInfo(visited);
  const shareData = {
    username: user?.name,
    visited,
    total: getCountedTotal(),
    verified: visits.filter(v => v.verified).length,
    level: level.number,
    levelName: level.level.name,
    stamps: achievements.filter(a => !a.type.startsWith('REGION:') && !a.type.startsWith('DIAMOND:')).length,
    regions: getRegionStats().map(r => ({
      region: r.region,
      visited: r.visited,
      verified: verifiedByRegion.get(r.region) ?? 0,
      total: r.total,
      tier: tiers[r.region] ?? ('empty' as RegionTier),
    })),
  };

  return (
    <>
      <button
        onClick={() => setSharing(true)}
        className="flex items-center gap-3.5 rounded-card border border-mz-line bg-mz-surface p-3.5 text-left"
      >
        <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-mz-surface-2 text-mz-text">
          <Icon name="share" size={22} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-display text-lg font-semibold text-mz-text">Condividi i tuoi numeri</span>
          <span className="text-sm text-mz-muted">Lo scontrino con i tuoi McDonald's</span>
        </span>
        <Icon name="chevronRight" size={20} className="flex-none text-mz-muted" />
      </button>
      {sharing && <ShareSheet name={user?.name} data={shareData} rows={shareData.regions} onClose={() => setSharing(false)} />}
    </>
  );
}
