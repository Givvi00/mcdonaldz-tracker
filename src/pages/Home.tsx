import { useMemo } from 'react';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { McdonaldCard } from '@/components/McdonaldCard';
import { InstallPrompt } from '@/components/InstallPrompt';
import { distanceKm } from '@/utils/geo';
import { isNewlyAdded } from '@/utils/catalog';
import { FoodPattern } from '@/components/FoodPattern';
import { FoodIcon } from '@/components/FoodIcon';
import { Icon } from '@/components/ui/Icon';
import { PrimaryButton, ProgressBar, SecondaryButton, Eyebrow } from '@/components/ui/primitives';
import { shortMcName } from '@/utils/format';
import { levelInfo } from '@/utils/foodTheme';

/**
 * DESIGN.md "Home": hero toward the next level (never the % of all 834) → Ultima visita → Vicino a te (carousel) →
 * N nuovi McDonald's. The one yellow button, right under the hero, is the thing you come here to do: "Segna una visita"
 * (opens the Lista, where every restaurant has its own "Segna visita"). Browsing/filtering lives there: this screen only
 * orients, it does not list.
 */
export function Home() {
  const { visits, mcdonalds, userPosition, getVisitedCount, getNearestMcdonalds, locationStatus, setSelectedTab, focusOnMap } =
    useMcdonaldStore();

  const visitedCount = getVisitedCount();
  const level = levelInfo(visitedCount);
  const total = mcdonalds.filter(mc => mc.opened).length;
  const nearest = getNearestMcdonalds(4).map(mc => ({
    ...mc,
    distanceKm: userPosition ? distanceKm(userPosition.lat, userPosition.lon, mc.lat, mc.lon) : undefined,
  }));
  const latest = useMemo(
    () => visits.reduce<(typeof visits)[number] | null>((best, v) => (!best || v.visitedAt > best.visitedAt ? v : best), null),
    [visits],
  );
  const latestMc = latest ? mcdonalds.find(mc => mc.id === latest.mcdonaldId) : undefined;
  const newOnes = useMemo(() => mcdonalds.filter(mc => isNewlyAdded(mc)), [mcdonalds]);

  const findNearest = () => {
    const [closest] = getNearestMcdonalds(1);
    if (closest) focusOnMap(closest.id);
  };

  return (
    <div className="flex flex-col gap-6 px-5 pb-8 pt-5">
      {/* Hero progress: always the next level, never the share of 834 (it would sit near zero) */}
      <section
        aria-label="Il tuo progresso"
        className="relative flex flex-col gap-[18px] overflow-hidden rounded-hero bg-mz-red p-5 text-white"
      >
        <FoodPattern />
        <div className="relative flex flex-col gap-[18px]">
          <Eyebrow className="text-[#FFE9E4]">Il tuo progresso</Eyebrow>
          <div className="flex items-end gap-3.5">
            <span className="font-display text-[64px] font-bold leading-[0.9]">{visitedCount}</span>
            <span className="pb-1 text-[15px] leading-tight text-[#FFE9E4]">
              McDonald's visitati
              <br />
              su {total} in Italia
            </span>
          </div>
          {level.next ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm font-bold">
                <span>Verso il Livello {level.number + 1}</span>
                <span>
                  {visitedCount - level.level.min} / {level.next.min - level.level.min} visite
                </span>
              </div>
              <ProgressBar
                value={visitedCount - level.level.min}
                max={level.next.min - level.level.min}
                label={`Verso il Livello ${level.number + 1}`}
                track="bg-black/[.32]"
              />
              <span className="text-[13px] text-[#FFE9E4]">
                Mancano {level.toNext} {level.toNext === 1 ? 'visita' : 'visite'} a "{level.next.name}"
              </span>
            </div>
          ) : (
            <span className="text-[13px] text-[#FFE9E4]">Hai raggiunto l'ultimo livello: {level.level.name}!</span>
          )}
        </div>
      </section>

      <PrimaryButton onClick={() => setSelectedTab('list')} className="w-full">
        <Icon name="check" size={22} stroke={2.6} />
        Segna una visita
      </PrimaryButton>

      <InstallPrompt />

      {/* Ultima visita */}
      {latest && latestMc && (
        <button
          onClick={() => focusOnMap(latestMc.id)}
          className="flex items-center gap-3.5 rounded-card border border-mz-line bg-mz-surface p-3.5 text-left transition-transform active:scale-[0.98]"
        >
          <span className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-2xl bg-mz-surface-2">
            <FoodIcon name={level.level.icon} size={28} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Eyebrow className="text-mz-muted">Ultima visita</Eyebrow>
            <span className="truncate font-display text-base font-semibold text-mz-text">{shortMcName(latestMc.name)}</span>
            <span className="text-sm text-mz-muted">
              {new Date(latest.visitedAt).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}
            </span>
          </span>
          <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-mz-green text-white">
            <Icon name="check" size={16} stroke={3} />
          </span>
        </button>
      )}

      {/* Vicino a te */}
      <section aria-label="Vicino a te" className="flex flex-col gap-3">
        <div className="flex min-h-8 items-center justify-between">
          <h2 className="font-display text-[21px] font-semibold text-mz-text">Vicino a te</h2>
          {locationStatus === 'granted' && nearest.length > 0 && (
            <button
              onClick={findNearest}
              className="flex min-h-11 items-center gap-1.5 px-1 text-sm font-bold text-mz-red-light"
            >
              <Icon name="locate" size={18} />
              Il più vicino
            </button>
          )}
        </div>
        {locationStatus === 'granted' && nearest.length > 0 && (
          <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-1">
            {nearest.map(mc => (
              <McdonaldCard key={mc.id} mc={mc} distanceKm={mc.distanceKm} variant="compact" />
            ))}
          </div>
        )}
        {(locationStatus === 'loading' || locationStatus === 'idle') && <p className="text-sm text-mz-muted">Rilevamento posizione in corso…</p>}
        {(locationStatus === 'denied' || locationStatus === 'unsupported') && (
          <>
            <p className="text-sm text-mz-muted">
              La posizione è spenta. Attivala dalle impostazioni del browser per questo sito: poi torna qui e vedrai i McDonald's più
              vicini a te.
            </p>
            <SecondaryButton size="md" onClick={() => setSelectedTab('map')} className="w-fit">
              <Icon name="map" size={18} />
              Cerca sulla mappa
            </SecondaryButton>
          </>
        )}
      </section>

      {/* N nuovi McDonald's */}
      {newOnes.length > 0 && (
        <button
          onClick={() => setSelectedTab('map')}
          className="flex items-center gap-3.5 rounded-card border border-mz-yellow bg-mz-surface p-4 text-left transition-transform active:scale-[0.98]"
        >
          <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-mz-yellow text-[#2A1A00]">
            <Icon name="star" size={24} />
          </span>
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-display text-lg font-semibold text-mz-text">
              {newOnes.length} {newOnes.length === 1 ? 'nuovo McDonald\'s' : 'nuovi McDonald\'s'}
            </span>
            <span className="text-sm text-mz-muted">Da scoprire sulla mappa</span>
          </span>
        </button>
      )}

    </div>
  );
}
