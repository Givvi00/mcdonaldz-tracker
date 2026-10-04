import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { StatusFilter } from '@/components/StatusFilter';
import { countedMcdonalds, isNewlyAdded } from '@/utils/catalog';
import { visitCount } from '@/utils/checkins';
import { pinColor, pinMarkup, verifiedSealMarkup } from '@/utils/mapMarkers';
import { VisitDateSheet, formatVisitDate } from '@/components/VisitDateSheet';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { openDirections } from '@/utils/navigation';
import { canOfferVerify } from '@/services/gpsCheck';
import { distanceKm, formatDistance } from '@/utils/geo';
import { restaurantKind } from '@/utils/foodTheme';
import { Icon } from '@/components/ui/Icon';
import { Chip, PrimaryButton, SecondaryButton } from '@/components/ui/primitives';
import type { McDonald } from '@shared/types';

const OSM_TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION = '© OpenStreetMap contributors';
/** Box of a verified marker: its seal then measures about 33 px, a little more than the 30 px plain markers */
const SEAL_BOX = 36;

function clusterIcon(cluster: L.MarkerCluster): L.DivIcon {
  const children = cluster.getAllChildMarkers();
  const count = children.length;
  const anyVisited = children.some(m => (m.options as { mcVisited?: boolean }).mcVisited);
  // A new restaurant inside: a yellow star on the corner, so it is found before zooming in
  const anyNew = children.some(m => (m.options as { mcNew?: boolean }).mcNew);
  const size = count < 10 ? 38 : count < 50 ? 46 : 56;

  return L.divIcon({
    html: `
      <div style="
        width: 100%;
        height: 100%;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: linear-gradient(135deg, #CC2318, #A81C14);
        color: white;
        font-family: 'Fredoka', sans-serif;
        font-weight: 600;
        font-size: ${count < 50 ? '13px' : '15px'};
        border: 3px solid ${anyVisited ? '#1FA463' : 'white'};
        box-shadow: 0 3px 10px rgba(0,0,0,0.35);
      ">${count}</div>${anyNew ? '<span class="mc-new-star">★</span>' : ''}
    `,
    className: '',
    iconSize: L.point(size, size),
  });
}

/**
 * DESIGN.md "Mappa": mappa a tutto schermo, ricerca + interruttore Mappa/Lista in alto, filtri sotto, scheda fissa
 * in basso al posto del popup Leaflet. Ricerca e filtri sono condivisi con la Lista tramite lo store.
 */
export function MapView() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const clusterGroup = useRef<L.MarkerClusterGroup | null>(null);
  const markers = useRef<Map<string, L.Marker>>(new Map());
  const userMarker = useRef<L.Marker | null>(null);
  const {
    mcdonalds,
    visits,
    isVisited,
    requestToggle,
    verifyVisit,
    changeVisitDate,
    mapFocusId,
    clearMapFocus,
    userPosition,
    searchQuery,
    setSearchQuery,
    filterVisited,
    setFilterVisited,
    setSelectedTab,
    verifying,
  } = useMcdonaldStore();
  const [dateFor, setDateFor] = useState<string | null>(null);
  const [newIndex, setNewIndex] = useState(-1);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Just added to the list (the "Nuovo" label), north to south: the button on the map visits them one after the other
  const newOnes = useMemo(() => mcdonalds.filter(mc => isNewlyAdded(mc)).sort((a, b) => b.lat - a.lat), [mcdonalds]);

  const results = useMemo<McDonald[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return countedMcdonalds(mcdonalds, visits)
      .filter(mc => mc.name.toLowerCase().includes(q) || mc.city.toLowerCase().includes(q))
      .slice(0, 8);
  }, [searchQuery, mcdonalds, visits]);

  const selectedMc = selectedId ? mcdonalds.find(mc => mc.id === selectedId) ?? null : null;
  const selectedVisit = selectedId ? visits.find(v => v.mcdonaldId === selectedId) : undefined;
  const selectedVisited = !!selectedVisit;

  // Init map
  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    map.current = L.map(mapContainer.current, { zoomControl: false }).setView([41.8719, 12.5674], 6);
    L.control.zoom({ position: 'bottomright' }).addTo(map.current);

    L.tileLayer(OSM_TILES, {
      attribution: TILE_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map.current);

    clusterGroup.current = L.markerClusterGroup({
      iconCreateFunction: clusterIcon,
      maxClusterRadius: 60,
      spiderfyOnMaxZoom: true,
    });
    map.current.addLayer(clusterGroup.current);

    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => observer.disconnect();
  }, []);

  // Render markers
  useEffect(() => {
    if (!map.current || !clusterGroup.current) return;

    clusterGroup.current.clearLayers();
    markers.current.clear();

    mcdonalds.forEach(mc => {
      const visited = isVisited(mc.id);
      const visit = visits.find(v => v.mcdonaldId === mc.id);
      // A closed restaurant only stays on the map if you visited it
      if (!mc.opened && !visited) return;
      if (filterVisited !== null) {
        const matches =
          filterVisited === 'new'
            ? isNewlyAdded(mc)
            : filterVisited === 'verified'
              ? !!visit?.verified
              : filterVisited === !!visit;
        if (!matches) return;
      }
      const fresh = isNewlyAdded(mc) && !visited;
      const selected = mc.id === selectedId;
      // A verified visit gets its own marker (the seal), not a plain badge stuck on a pin
      const box = selected ? SEAL_BOX + 8 : SEAL_BOX;
      const icon = L.divIcon({
        html: visit?.verified
          ? `<div class="${fresh ? 'mc-new-marker' : ''}" style="width: ${box}px; height: ${box}px; cursor: pointer; filter: drop-shadow(0 2px 4px rgba(0,0,0,.4)); ${selected ? 'outline: 3px solid #FFC72C; outline-offset: 2px; border-radius: 50%;' : ''}">${verifiedSealMarkup(mc.id, box)}</div>`
          : `<div class="${fresh ? 'mc-new-marker' : ''}" style="position: relative; cursor: pointer;">${pinMarkup(pinColor(mc.opened, visited), visited, selected)}${fresh ? '<span class="mc-new-star">★</span>' : ''}</div>`,
        iconSize: visit?.verified ? [box, box] : selected ? [44, 44] : [32, 32],
        iconAnchor: visit?.verified ? [box / 2, box / 2] : selected ? [22, 44] : [16, 32],
        className: '',
      });

      const marker = L.marker([mc.lat, mc.lon], { icon, mcVisited: visited, mcNew: fresh, zIndexOffset: selected ? 1000 : fresh ? 500 : 0 } as L.MarkerOptions);
      marker.on('click', () => {
        setSelectedId(mc.id);
        focusMarker(mc, marker);
      });

      markers.current.set(mc.id, marker);
      clusterGroup.current!.addLayer(marker);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mcdonalds, visits, isVisited, filterVisited, selectedId]);

  // User position marker (outside the cluster group so it is always visible)
  useEffect(() => {
    if (!map.current) return;

    if (!userPosition) {
      userMarker.current?.remove();
      userMarker.current = null;
      return;
    }

    const latlng: L.LatLngExpression = [userPosition.lat, userPosition.lon];
    if (userMarker.current) {
      userMarker.current.setLatLng(latlng);
      return;
    }

    const icon = L.divIcon({
      html: `
        <div style="
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #5B9BFF;
          border: 3px solid white;
          box-shadow: 0 0 0 6px rgba(91,155,255,0.3), 0 2px 6px rgba(0,0,0,0.4);
        "></div>
      `,
      iconSize: [18, 18],
      className: '',
    });
    userMarker.current = L.marker(latlng, { icon, zIndexOffset: 900, keyboard: false })
      .bindTooltip('Tu sei qui', { direction: 'top', offset: [0, -10] })
      .addTo(map.current);
  }, [userPosition]);

  const centerOnUser = () => {
    if (userPosition) {
      map.current?.flyTo([userPosition.lat, userPosition.lon], 14, { duration: 0.75 });
    }
  };

  /**
   * Centre the map on a restaurant. Jump straight there (a flight and the cluster's own zoom used to fight each
   * other and left the map somewhere else), let the cluster reveal the marker, then centre on it again: a bit
   * higher than the middle of the screen, so the fixed card at the bottom does not cover it.
   */
  const focusMarker = (mc: McDonald, marker: L.Marker) => {
    const m = map.current;
    const cluster = clusterGroup.current;
    if (!m || !cluster) return;
    m.invalidateSize();
    m.setView([mc.lat, mc.lon], 16, { animate: false });
    cluster.zoomToShowLayer(marker, () => {
      const zoom = m.getZoom();
      const point = m.project(marker.getLatLng(), zoom);
      point.y += 90;
      m.setView(m.unproject(point, zoom), zoom, { animate: false });
    });
  };

  const showNext = () => {
    const next = (newIndex + 1) % newOnes.length;
    setNewIndex(next);
    selectResult(newOnes[next]);
  };

  const selectResult = (mc: McDonald) => {
    setSearchQuery('');
    setSelectedId(mc.id);
    const marker = markers.current.get(mc.id);
    if (marker && clusterGroup.current) {
      focusMarker(mc, marker);
    } else if (filterVisited !== null) {
      // Hidden by the status filter: show everything again so the marker exists
      setFilterVisited(null);
    }
  };

  // Focus requested externally (e.g. "il più vicino" from Home)
  useEffect(() => {
    if (!mapFocusId || !map.current) return;
    const mc = mcdonalds.find(m => m.id === mapFocusId);
    const marker = markers.current.get(mapFocusId);
    if (mc && !marker && filterVisited !== null) {
      // Hidden by the status filter: reset it and retry once the markers are rebuilt
      setFilterVisited(null);
      return;
    }
    if (mc && marker && clusterGroup.current) {
      setSelectedId(mc.id);
      focusMarker(mc, marker);
    }
    clearMapFocus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapFocusId, mcdonalds, clearMapFocus, filterVisited]);

  const selectedKind = selectedMc ? restaurantKind(selectedMc) : null;
  const selectedOfferVerify = selectedMc ? canOfferVerify(selectedVisit, selectedMc, userPosition) : false;
  const selectedChecking = selectedMc ? verifying.includes(selectedMc.id) : false;
  const selectedDistance = selectedMc && userPosition ? distanceKm(userPosition.lat, userPosition.lon, selectedMc.lat, selectedMc.lon) : undefined;

  return (
    <div className="relative w-full" style={{ height: '100%' }}>
      <div className="absolute left-3 right-3 z-[1000] flex flex-col gap-2.5" style={{ top: 'calc(0.75rem + var(--safe-top))' }}>
        <div className="flex items-center gap-2.5">
          <label className="flex min-h-14 flex-1 items-center gap-2.5 rounded-[18px] border border-mz-line bg-mz-surface px-3.5 text-mz-muted shadow-md">
            <Icon name="search" size={20} />
            <input
              type="search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Cerca un McDonald's"
              className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-mz-text placeholder:text-mz-muted focus:outline-none"
            />
          </label>
          <div className="flex flex-none gap-1 rounded-[18px] border border-mz-line bg-mz-surface p-1 shadow-md">
            <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-mz-yellow text-mz-on-yellow" aria-current="page" aria-label="Vista mappa">
              <Icon name="map" size={20} stroke={2.2} />
            </span>
            <button
              onClick={() => setSelectedTab('list')}
              aria-label="Vista lista"
              className="flex h-11 w-11 items-center justify-center rounded-[14px] text-mz-muted"
            >
              <Icon name="list" size={20} stroke={2.2} />
            </button>
          </div>
        </div>
        <StatusFilter value={filterVisited} onChange={setFilterVisited} includeNew className="shadow-md" />
        {newOnes.length > 0 && !searchQuery && (
          <button
            onClick={showNext}
            className="inline-flex w-fit items-center gap-1.5 rounded-full bg-mz-yellow px-3.5 py-1.5 text-sm font-bold text-mz-on-yellow shadow-md active:scale-95 transition-transform"
          >
            <Icon name="star" size={15} stroke={2.4} />
            {newIndex < 0
              ? `${newOnes.length === 1 ? '1 Mc nuovo' : `${newOnes.length} Mc nuovi`}: vai`
              : `Nuovo ${newIndex + 1} di ${newOnes.length} · prossimo`}
          </button>
        )}
        {results.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-mz-line bg-mz-surface shadow-md">
            {results.map(mc => (
              <button
                key={mc.id}
                onClick={() => selectResult(mc)}
                className="w-full border-b border-mz-line px-3.5 py-2.5 text-left text-sm last:border-b-0"
              >
                <span className="font-display font-semibold text-mz-text">{mc.name}</span>
                <span className="text-mz-muted"> · {mc.city}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {dateFor && visits.find(v => v.mcdonaldId === dateFor) && (
        <VisitDateSheet
          name={mcdonalds.find(m => m.id === dateFor)?.name ?? ''}
          visitedAt={visits.find(v => v.mcdonaldId === dateFor)!.visitedAt}
          onSave={ms => void changeVisitDate(dateFor, ms)}
          onClose={() => setDateFor(null)}
        />
      )}

      <div ref={mapContainer} className={`w-full h-full ${isDark ? 'map-dark' : ''}`} />

      <button
        onClick={centerOnUser}
        aria-label="Centra sulla mia posizione"
        disabled={!userPosition}
        className="absolute right-3 z-[1000] flex h-[52px] w-[52px] items-center justify-center rounded-full border border-mz-line bg-mz-surface text-mz-text shadow-[0_8px_24px_rgba(0,0,0,.4)] transition-[bottom] active:scale-95 disabled:opacity-40"
        style={{ bottom: selectedMc ? 232 : 96 }}
      >
        <Icon name="locate" size={24} />
      </button>

      {/* DESIGN.md "Scheda ristorante sulla mappa": scheda fissa in basso al posto del popup Leaflet */}
      {selectedMc && (
        <section
          aria-label="Ristorante selezionato"
          className="absolute inset-x-3 z-[1000] flex flex-col gap-3.5 rounded-hero border border-mz-line bg-mz-surface p-[18px] shadow-[0_14px_36px_rgba(0,0,0,.5)]"
          style={{ bottom: 'calc(12px + max(var(--safe-bottom), 0px))' }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <h2 className="truncate font-display text-[21px] font-semibold leading-tight text-mz-text">
                {selectedKind && (
                  <span title={selectedKind.label} className="mr-1 inline-flex align-middle text-mz-muted">
                    <Icon name={selectedKind.icon} size={17} />
                  </span>
                )}
                {selectedMc.name}
              </h2>
              <span className="truncate text-sm text-mz-muted">
                {selectedMc.city}, {selectedMc.region}
                {selectedDistance !== undefined && ` · ${formatDistance(selectedDistance)} da te`}
              </span>
            </div>
            <button onClick={() => setSelectedId(null)} aria-label="Chiudi" className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-mz-surface-2 text-mz-muted">
              <Icon name="close" size={16} />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!selectedMc.opened && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-mz-muted">
                <span className="h-2 w-2 flex-none rounded-full bg-current" /> Chiuso
              </span>
            )}
            {selectedMc.opened && (
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-bold ${selectedVisit?.verified ? 'text-mz-blue' : selectedVisited ? 'text-mz-green' : 'text-mz-red-light'}`}
              >
                <span className="h-2 w-2 flex-none rounded-full bg-current" />
                {selectedVisit?.verified ? 'Verificato' : selectedVisited ? 'Visitato' : 'Da visitare'}
              </span>
            )}
            {isNewlyAdded(selectedMc) && (
              <Chip className="bg-mz-yellow text-mz-on-yellow">
                <Icon name="star" size={13} stroke={2.4} /> Nuovo
              </Chip>
            )}
            {selectedVisit && (
              <>
                {selectedVisit.verified ? (
                  <Chip>
                    <Icon name="calendar" size={13} stroke={2.4} /> {formatVisitDate(selectedVisit.visitedAt)}
                  </Chip>
                ) : (
                  <button onClick={() => setDateFor(selectedMc.id)} className="active:scale-95">
                    <Chip>
                      <Icon name="calendar" size={13} stroke={2.4} /> {formatVisitDate(selectedVisit.visitedAt)}
                      <span className="opacity-60">· Cambia</span>
                    </Chip>
                  </button>
                )}
                {visitCount(selectedVisit) > 1 && <Chip>×{visitCount(selectedVisit)} visite</Chip>}
              </>
            )}
          </div>

          <div className="flex gap-2.5">
            {!selectedVisited && selectedMc.opened && (
              <PrimaryButton onClick={() => requestToggle(selectedMc.id)} className="flex-1 whitespace-nowrap">
                <Icon name="check" size={20} stroke={2.6} /> Segna visita
              </PrimaryButton>
            )}
            {selectedOfferVerify && (
              <SecondaryButton disabled={selectedChecking} onClick={() => void verifyVisit(selectedMc.id)} className="flex-1 whitespace-nowrap text-sm">
                {selectedChecking ? 'Verifica…' : <><Icon name="locate" size={18} /> Verifica ora</>}
              </SecondaryButton>
            )}
            {/* Icona sola (come Mappa.html): lascia tutta la larghezza al bottone principale. Se è l'unico bottone
                della riga (visitato, niente da verificare), diventa il bottone pieno con l'etichetta. */}
            {selectedMc.opened && (
              <SecondaryButton
                onClick={() => openDirections(selectedMc)}
                aria-label="Indicazioni stradali"
                className={selectedVisited && !selectedOfferVerify ? 'flex-1 whitespace-nowrap' : 'w-[52px] flex-none px-0'}
              >
                <Icon name="navigation" size={22} />
                {selectedVisited && !selectedOfferVerify && 'Indicazioni'}
              </SecondaryButton>
            )}
          </div>

          {selectedVisit?.verified && (
            <div className="flex items-center gap-2 text-xs font-semibold text-mz-blue">
              <VerifiedBadge size={18} /> Visita verificata: eri lì
            </div>
          )}
        </section>
      )}
    </div>
  );
}
