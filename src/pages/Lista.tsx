import { useEffect, useState } from 'react';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { McdonaldCard } from '@/components/McdonaldCard';
import { RegionSheet } from '@/components/RegionSheet';
import { StatusFilter } from '@/components/StatusFilter';
import { EmptyTray } from '@/components/EmptyTray';
import { Icon } from '@/components/ui/Icon';
import { Segmented, type SegmentOption } from '@/components/ui/primitives';
import { distanceKm } from '@/utils/geo';

type SortBy = 'distance' | 'name' | 'recent';

const SORT_OPTIONS: SegmentOption<SortBy>[] = [
  { value: 'distance', label: 'Distanza' },
  { value: 'name', label: 'A–Z' },
  { value: 'recent', label: 'Recenti' },
];

/**
 * DESIGN.md "Lista" (passo 5): stessa ricerca/filtri/regione della Home di prima, ora condivisi con la Mappa
 * tramite lo store (getFilteredMcdonalds). La freccia indietro torna alla Home e consuma la voce di history che
 * push-iamo all'apertura, così anche il tasto indietro del telefono torna alla Home invece di uscire dall'app.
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
  const sortByDistance = sortBy === 'distance' && canSortByDistance;
  // Without a position (denied, unsupported, still loading) "Distanza" stays visible but greyed out and inert,
  // exactly like the old Home: the choice is not lost, it simply has nothing to sort by yet
  const sortOptions = SORT_OPTIONS.map(o => (o.value === 'distance' ? { ...o, disabled: !canSortByDistance } : o));

  // The phone's own back gesture/button pops this entry: back to the Home, never out of the app
  useEffect(() => {
    window.history.pushState({ mz: 'list' }, '');
    const onPopState = () => setSelectedTab('home');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [setSelectedTab]);
  const goBack = () => window.history.back();

  const matching = getFilteredMcdonalds();
  const filtered = userPosition
    ? matching.map(mc => ({ ...mc, distanceKm: distanceKm(userPosition.lat, userPosition.lon, mc.lat, mc.lon) }))
    : matching.map(mc => ({ ...mc, distanceKm: undefined as number | undefined }));
  if (sortByDistance) {
    filtered.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  } else if (sortBy === 'name') {
    filtered.sort((a, b) => a.name.localeCompare(b.name, 'it'));
  } else if (sortBy === 'recent') {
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
          <button
            onClick={goBack}
            aria-label="Torna alla Home"
            className="flex h-14 w-14 flex-none items-center justify-center rounded-[18px] border border-mz-line bg-mz-surface text-mz-text active:scale-95"
          >
            <Icon name="chevronLeft" size={22} />
          </button>
          <label className="flex min-h-14 flex-1 items-center gap-2.5 rounded-[18px] border border-mz-line bg-mz-surface px-3.5 text-mz-muted">
            <Icon name="search" size={20} />
            <input
              type="search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Cerca un McDonald's"
              className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-mz-text placeholder:text-mz-muted focus:outline-none"
            />
          </label>
        </div>
        <StatusFilter value={filterVisited} onChange={setFilterVisited} includeNew />
      </div>

      <main className="flex-1 overflow-y-auto px-5 pb-8">
        <div className="mb-3 flex items-center gap-2">
          <button
            onClick={() => setSheetOpen(true)}
            className={`flex min-h-11 flex-1 items-center justify-between gap-2 rounded-btn border px-3.5 text-sm font-bold ${
              filterRegion ? 'border-mz-red bg-mz-chosen-bg text-mz-red' : 'border-mz-line bg-mz-surface text-mz-text'
            }`}
          >
            <span className="flex min-w-0 items-center gap-2 truncate">
              <Icon name="pin" size={16} />
              <span className="truncate">{filterRegion ?? 'Tutte le regioni'}</span>
            </span>
            <Icon name="chevronRight" size={16} className="flex-none text-mz-muted" />
          </button>
          <Segmented options={sortOptions} value={sortBy} onChange={setSortBy} label="Ordinamento" />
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
