import { useState } from 'react';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { McdonaldCard } from '@/components/McdonaldCard';
import { RegionSheet } from '@/components/RegionSheet';
import { StatusFilter } from '@/components/StatusFilter';
import { EmptyTray } from '@/components/EmptyTray';
import { Icon } from '@/components/ui/Icon';
import { MapListSwitch, Segmented, type SegmentOption } from '@/components/ui/primitives';
import { distanceKm } from '@/utils/geo';

type SortBy = 'distance' | 'name' | 'recent';

const SORT_OPTIONS: SegmentOption<SortBy>[] = [
  { value: 'distance', label: 'Distanza' },
  { value: 'name', label: 'A–Z' },
  { value: 'recent', label: 'Recenti' },
];

/**
 * DESIGN.md "Lista" (passo 5): stessa testata della Mappa (ricerca + interruttore Mappa/Lista, qui su Lista), più
 * menu regione e ordinamento. Non è una schermata a parte con un suo Indietro: è l'altra veduta dello stesso
 * elenco filtrato, si cambia vista col medesimo interruttore in entrambe.
 */
export function Lista() {
  const {
    searchQuery,
    setSearchQuery,
    filterRegion,
    setFilterRegion,
    filterVisited,
    setFilterVisited,
    getFilteredMcdonalds,
    isVisited,
    getRegionStats,
    userPosition,
    visits,
    setSelectedTab,
  } = useMcdonaldStore();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>('distance');
  const canSortByDistance = userPosition !== null;
  // Without a position (denied, unsupported, still loading) "Distanza" stays visible but greyed out and inert, and
  // the list is sorted A–Z meanwhile (shown as chosen): the choice is not lost, it comes back with the position
  const activeSort: SortBy = sortBy === 'distance' && !canSortByDistance ? 'name' : sortBy;
  const sortByDistance = activeSort === 'distance';
  const sortOptions = SORT_OPTIONS.map(o => (o.value === 'distance' ? { ...o, disabled: !canSortByDistance } : o));

  const matching = getFilteredMcdonalds();
  const filtered = userPosition
    ? matching.map(mc => ({ ...mc, distanceKm: distanceKm(userPosition.lat, userPosition.lon, mc.lat, mc.lon) }))
    : matching.map(mc => ({ ...mc, distanceKm: undefined as number | undefined }));
  if (sortByDistance) {
    filtered.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  } else if (activeSort === 'name') {
    filtered.sort((a, b) => a.name.localeCompare(b.name, 'it'));
  } else if (activeSort === 'recent') {
    const when = new Map(visits.map(v => [v.mcdonaldId, v.visitedAt]));
    filtered.sort((a, b) => (when.get(b.id) ?? 0) - (when.get(a.id) ?? 0) || a.name.localeCompare(b.name, 'it'));
  }
  const regionStats = getRegionStats()
    .slice()
    .sort((a, b) => a.region.localeCompare(b.region, 'it'));
  // Con una regione scelta (e nessun filtro visitati/da visitare), i già visitati in quella regione in testa
  const splitVisited = filterRegion !== null && filterVisited === null;
  const visitedInRegion = splitVisited ? filtered.filter(mc => isVisited(mc.id)) : [];
  const remaining = splitVisited ? filtered.filter(mc => !isVisited(mc.id)) : filtered;

  return (
    <div className="flex h-full flex-col bg-mz-bg">
      <div className="flex flex-none flex-col gap-2.5 px-5 pb-3" style={{ paddingTop: 'max(var(--safe-top), 16px)' }}>
        <div className="flex items-center gap-2.5">
          <label className="flex min-h-14 min-w-0 flex-1 items-center gap-2.5 rounded-[18px] border border-mz-line bg-mz-surface px-3.5 text-mz-muted">
            <Icon name="search" size={20} />
            <input
              type="search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Cerca un McDonald's"
              className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-mz-text placeholder:text-mz-muted focus:outline-none"
            />
          </label>
          <MapListSwitch value="list" onChange={v => setSelectedTab(v)} />
        </div>
        <StatusFilter value={filterVisited} onChange={setFilterVisited} includeNew />
      </div>

      <main className="flex-1 overflow-y-auto px-5 pb-8">
        <div className="mb-3 flex flex-col gap-2">
          <button
            onClick={() => setSheetOpen(true)}
            className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-btn border px-3.5 text-sm font-bold ${
              filterRegion ? 'border-mz-red bg-mz-chosen-bg text-mz-red' : 'border-mz-line bg-mz-surface text-mz-text'
            }`}
          >
            <span className="flex min-w-0 items-center gap-2 truncate">
              <Icon name="pin" size={16} />
              <span className="truncate">{filterRegion ?? 'Tutte le regioni'}</span>
            </span>
            <Icon name="chevronRight" size={16} className="flex-none text-mz-muted" />
          </button>
          <Segmented options={sortOptions} value={activeSort} onChange={setSortBy} label="Ordinamento" stretch />
        </div>

        <RegionSheet open={sheetOpen} regions={regionStats} selected={filterRegion} onSelect={setFilterRegion} onClose={() => setSheetOpen(false)} />

        {filtered.length === 0 ? (
          <EmptyTray title="Il vassoio è vuoto" hint="Nessun McDonald's con questi filtri: prova a cambiarli" />
        ) : (
          <div className="flex flex-col gap-3">
            {visitedInRegion.length > 0 && (
              <>
                <p className="px-1 pt-1 text-xs font-display font-semibold text-mz-green">
                  Già visitati in {filterRegion} · {visitedInRegion.length}
                </p>
                {visitedInRegion.map(mc => (
                  <McdonaldCard key={mc.id} mc={mc} distanceKm={sortByDistance ? mc.distanceKm : undefined} />
                ))}
                {remaining.length > 0 && <p className="px-1 pt-3 text-xs font-display font-semibold text-mz-muted">Da visitare · {remaining.length}</p>}
              </>
            )}
            {remaining.map(mc => (
              <McdonaldCard key={mc.id} mc={mc} distanceKm={sortByDistance ? mc.distanceKm : undefined} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
