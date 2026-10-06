import { useEffect, useState } from 'react';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { getAchievements } from '@/services/db';
import { getAchievementProgress } from '@/services/achievements';
import { regionRecordType, regionSummaries, regionTier, type RegionTier } from '@/services/regions';
import { ItalyMap } from '@/components/ItalyMap';
import { Passport } from '@/components/Passport';
import { RegionAlbum } from '@/components/RegionAlbum';
import { ShareSheet } from '@/components/ShareSheet';
import { Icon } from '@/components/ui/Icon';
import { Segmented } from '@/components/ui/primitives';
import type { Achievement } from '@shared/types';
import { levelInfo } from '@/utils/foodTheme';
import { lastCounted, visitCount } from '@/utils/checkins';
import { TIER_FILL } from '@/utils/regionColors';

type View = 'passaporto' | 'album';

// Gli stessi colori dipinti sulla mappa (TIER_FILL), non una seconda tavolozza a parte: prima la legenda aveva i
// suoi valori, diversi da quelli veri sulla mappa, e mancavano "Vuota" e "In corso" (due dei cinque colori usati).
const TIER_LEGEND: Array<{ tier: RegionTier; label: string; color: string }> = [
  { tier: 'empty', label: 'Vuota', color: TIER_FILL.empty },
  { tier: 'progress', label: 'In corso', color: TIER_FILL.progress },
  { tier: 'silver', label: 'Argento', color: TIER_FILL.silver },
  { tier: 'gold', label: 'Oro', color: TIER_FILL.gold },
  { tier: 'diamond', label: 'Diamante', color: TIER_FILL.diamond },
];

/**
 * DESIGN.md "Stats": tre numeri (Visitati, Verificati, Regioni) → selettore Passaporto | Album. Il progresso verso
 * il prossimo livello resta solo in Home ("un posto solo per ogni cosa"): qui non si ripete.
 */
export function Stats() {
  const { user, visits, getVisitedCount, getCountedTotal, getRegionStats, mcdonalds, focusedAchievements, clearFocusedAchievement, openDetail } =
    useMcdonaldStore();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [view, setView] = useState<View>('passaporto');
  const [sharing, setSharing] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);

  useEffect(() => {
    if (user) {
      getAchievements(user.id).then(setAchievements);
    }
  }, [user, visits]);

  // Arrived from an achievement toast: show the right tab, scroll to that achievement and highlight it
  useEffect(() => {
    if (focusedAchievements.length === 0) return;
    const first = focusedAchievements[0];
    const region = /^(REGION|DIAMOND):(.+)$/.exec(first)?.[2];
    setView(region ? 'album' : 'passaporto');
    const scroll = setTimeout(() => {
      document.getElementById(region ? `region-${region}` : 'passport')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 400);
    // Long enough for the passport to reach the last page
    const clear = setTimeout(clearFocusedAchievement, 9000);
    return () => {
      clearTimeout(scroll);
      clearTimeout(clear);
    };
  }, [focusedAchievements, clearFocusedAchievement]);

  const visitedCount = getVisitedCount();
  const regionStats = getRegionStats();
  const totalMcdonalds = getCountedTotal();
  const verifiedCount = visits.filter(v => v.verified).length;
  // Every time you went, returns included (utils/checkins)
  const allVisits = visits.reduce((sum, v) => sum + visitCount(v), 0);
  // I tuoi preferiti: solo chi ha almeno un ritorno, altrimenti sarebbero tutti a pari merito con 1
  const mcById = new Map(mcdonalds.map(m => [m.id, m]));
  const topVisited = visits
    .map(v => ({ visit: v, mc: mcById.get(v.mcdonaldId), count: visitCount(v) }))
    .filter((r): r is { visit: typeof visits[number]; mc: NonNullable<ReturnType<typeof mcById.get>>; count: number } => r.count >= 2 && !!r.mc)
    .sort((a, b) => b.count - a.count || lastCounted(b.visit) - lastCounted(a.visit))
    .slice(0, 5);
  // Verified visits per region, for the receipt
  const regionOf = new Map(mcdonalds.map(m => [m.id, m.region]));
  const verifiedByRegion = new Map<string, number>();
  for (const v of visits) {
    const region = v.verified ? regionOf.get(v.mcdonaldId) : undefined;
    if (region) verifiedByRegion.set(region, (verifiedByRegion.get(region) ?? 0) + 1);
  }
  const receiptRows = regionStats.map(r => ({ ...r, verified: verifiedByRegion.get(r.region) ?? 0 }));
  const progress = getAchievementProgress(mcdonalds, visits);
  const summaries = regionSummaries(mcdonalds, visits);
  const unlockedIds = new Set(achievements.map(a => a.type));
  const completedAt = Object.fromEntries(
    achievements.filter(a => a.type.startsWith('REGION:')).map(a => [a.type.slice('REGION:'.length), a.unlockedAt]),
  );
  const diamondAt = Object.fromEntries(
    achievements.filter(a => a.type.startsWith('DIAMOND:')).map(a => [a.type.slice('DIAMOND:'.length), a.unlockedAt]),
  );
  const unlockedAt = Object.fromEntries(achievements.map(a => [a.type, a.unlockedAt]));
  const wasComplete = new Set(summaries.map(r => r.region).filter(r => unlockedIds.has(regionRecordType(r))));

  const tiers: Record<string, RegionTier> = {};
  for (const r of summaries) tiers[r.region] = regionTier(r, wasComplete.has(r.region));
  const regionsDone = Object.values(tiers).filter(t => t === 'gold' || t === 'diamond').length;

  const level = levelInfo(visitedCount);
  const shareData = {
    username: user?.name,
    visited: visitedCount,
    total: totalMcdonalds,
    verified: verifiedCount,
    level: level.number,
    levelName: level.level.name,
    stamps: achievements.filter(a => !a.type.startsWith('REGION:') && !a.type.startsWith('DIAMOND:')).length,
    regions: receiptRows.map(r => ({ region: r.region, visited: r.visited, verified: r.verified, total: r.total, tier: tiers[r.region] ?? 'empty' as RegionTier })),
  };

  return (
    <div className="flex flex-col gap-5 px-5 pb-8 pt-5">
      <section className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[21px] font-semibold text-mz-text">Il tuo portafoglio</h2>
          <button
            onClick={() => setSharing(true)}
            aria-label="Condividi i tuoi numeri"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-mz-line bg-mz-surface text-mz-text transition-transform active:scale-95"
          >
            <Icon name="share" size={18} />
          </button>
        </div>
        {/* Un pallino colore per etichetta, come card ristorante e stato nella Lista: altrimenti i tre numeri si
            confondono a colpo d'occhio */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="flex flex-col gap-1 rounded-[20px] border border-mz-line bg-mz-surface p-3.5">
            <span className="font-display text-[30px] font-bold leading-none text-mz-text">{visitedCount}</span>
            <span className="flex items-center gap-1.5 text-[13px] font-semibold text-mz-muted">
              <span className="h-2 w-2 flex-none rounded-full bg-mz-green" /> Visitati
            </span>
          </div>
          <div className="flex flex-col gap-1 rounded-[20px] border border-mz-line bg-mz-surface p-3.5">
            <span className="font-display text-[30px] font-bold leading-none text-mz-text">{verifiedCount}</span>
            <span className="flex items-center gap-1.5 text-[13px] font-semibold text-mz-muted">
              <span className="h-2 w-2 flex-none rounded-full bg-mz-blue" /> Verificati
            </span>
          </div>
          <div className="flex flex-col gap-1 rounded-[20px] border border-mz-line bg-mz-surface p-3.5">
            <span className="font-display text-[30px] font-bold leading-none text-mz-text">
              {regionsDone}<span className="text-base text-mz-muted">/{summaries.length}</span>
            </span>
            <span className="flex items-center gap-1.5 text-[13px] font-semibold text-mz-muted">
              <span className="h-2 w-2 flex-none rounded-full bg-mz-yellow" /> Regioni
            </span>
          </div>
        </div>
        {allVisits > visitedCount && (
          <p className="text-center text-xs font-semibold text-mz-muted">{allVisits} visite in tutto, ritorni compresi</p>
        )}
      </section>

      {topVisited.length > 0 && (
        <section className="overflow-hidden rounded-card border border-mz-line bg-mz-surface">
          <button
            onClick={() => setFavoritesOpen(o => !o)}
            aria-expanded={favoritesOpen}
            className="flex min-h-11 w-full items-center gap-2 px-3.5 py-2.5 text-left"
          >
            <Icon name="flame" size={18} className="flex-none text-mz-red" />
            <span className="flex-1 font-display text-[15px] font-semibold text-mz-text">I tuoi preferiti</span>
            <Icon
              name="chevronRight"
              size={18}
              className={`text-mz-muted transition-transform ${favoritesOpen ? 'rotate-90' : ''}`}
            />
          </button>
          {favoritesOpen && (
            <ol className="flex flex-col border-t border-mz-line">
              {topVisited.map(({ mc, count }, i) => (
                <li key={mc.id} className={i > 0 ? 'border-t border-mz-line' : ''}>
                  <button
                    onClick={() => openDetail(mc.id)}
                    className="flex min-h-11 w-full items-center gap-2.5 px-3.5 py-2 text-left active:bg-mz-surface-2"
                  >
                    <span className="w-4 flex-none text-center font-display text-sm font-bold text-mz-muted">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-mz-text">
                      {mc.name} <span className="font-normal text-mz-muted">· {mc.city}</span>
                    </span>
                    <span className="flex-none text-xs font-bold text-mz-text">×{count}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      <Segmented
        label="Passaporto o Album"
        value={view}
        onChange={setView}
        stretch
        options={[
          { value: 'passaporto', label: 'Passaporto' },
          { value: 'album', label: 'Album' },
        ]}
      />

      {view === 'passaporto' ? (
        <Passport unlocked={unlockedIds} unlockedAt={unlockedAt} progress={progress} focused={focusedAchievements} />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-center gap-5">
            {TIER_LEGEND.map(l => (
              <span key={l.tier} className="inline-flex items-center gap-1.5 text-xs font-bold text-mz-muted">
                <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: l.color }} />
                {l.label}
              </span>
            ))}
          </div>
          <ItalyMap tiers={tiers} className="mx-auto w-full max-w-[15rem]" />
          <RegionAlbum summaries={summaries} wasComplete={wasComplete} completedAt={completedAt} diamondAt={diamondAt} focused={focusedAchievements} />
        </div>
      )}

      {sharing && <ShareSheet name={user?.name} data={shareData} rows={shareData.regions} onClose={() => setSharing(false)} />}
    </div>
  );
}
