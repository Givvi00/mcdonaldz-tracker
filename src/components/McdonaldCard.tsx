import { useState } from 'react';
import type { McDonald } from '@shared/types';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { formatDistance } from '@/utils/geo';
import { isNewlyAdded } from '@/utils/catalog';
import { shortMcName } from '@/utils/format';
import { restaurantKind } from '@/utils/foodTheme';
import { canOfferVerify } from '@/services/gpsCheck';
import { VisitDateSheet, formatVisitDate } from '@/components/VisitDateSheet';
import { VisitRatingSheet, averageRating } from '@/components/VisitRatingSheet';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { visitCount } from '@/utils/checkins';
import { Icon } from '@/components/ui/Icon';
import { Chip, PrimaryButton, SecondaryButton } from '@/components/ui/primitives';

interface Props {
  mc: McDonald;
  distanceKm?: number;
  variant?: 'list' | 'compact';
}

// Card colours by state: to visit, visited, visited and confirmed by the GPS
const CARD_TONE = {
  none: 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 hover:border-mc-red dark:hover:border-mc-red',
  visited: 'bg-green-50 dark:bg-green-950/40 border-green-300 dark:border-green-800',
  verified: 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800',
};

export function McdonaldCard({ mc, distanceKm, variant = 'list' }: Props) {
  const { isVisited, requestToggle, focusOnMap, openDetail, visits, changeVisitDate, rateVisit, userPosition, verifying, verifyVisit } =
    useMcdonaldStore();
  const [editingDate, setEditingDate] = useState(false);
  const [editingRating, setEditingRating] = useState(false);
  const visited = isVisited(mc.id);
  const visit = visited ? visits.find(v => v.mcdonaldId === mc.id) : undefined;
  const kind = restaurantKind(mc);
  const tone = visit?.verified ? CARD_TONE.verified : visited ? CARD_TONE.visited : CARD_TONE.none;
  const offerVerify = canOfferVerify(visit, mc, userPosition);
  const checking = verifying.includes(mc.id);

  const verifyButton = (className: string) => (
    <button
      disabled={checking}
      onClick={e => {
        e.stopPropagation();
        void verifyVisit(mc.id);
      }}
      className={`items-center justify-center gap-1 rounded-full border border-blue-400 bg-white font-semibold text-blue-700 active:scale-95 disabled:opacity-60 dark:border-blue-700 dark:bg-blue-950/40 dark:text-blue-300 ${className}`}
    >
      {checking ? (
        <>
          <span className="h-3 w-3 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" /> Verifica…
        </>
      ) : (
        <>
          <Icon name="pin" size={14} /> Verifica ora
        </>
      )}
    </button>
  );

  if (variant === 'compact') {
    // DESIGN.md "Card ristorante": state (icon + label), distance chip, one yellow tap to mark, or "Sulla mappa"
    const stateTone = visit?.verified ? 'text-mz-blue' : visited ? 'text-mz-green' : 'text-mz-red-light';
    const stateLabel = visit?.verified ? 'Verificato' : visited ? 'Visitato' : 'Da visitare';
    return (
      <div
        onClick={() => openDetail(mc.id)}
        className={`flex w-56 flex-shrink-0 cursor-pointer flex-col gap-3 rounded-card border bg-mz-surface p-4 text-left ${tone.replace(/bg-S+/g, '').replace(/dark:bg-S+/g, '')}`}
      >
        <div className="flex items-center justify-between gap-2">
          {visit?.verified ? (
            <VerifiedBadge size={28} />
          ) : visited ? (
            <span className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full bg-mz-green text-white">
              <Icon name="check" size={14} stroke={3} />
            </span>
          ) : (
            <span className="block h-[26px] w-[26px] flex-none rounded-full border-2 border-mz-line" />
          )}
          {distanceKm !== undefined && (
            <span className="rounded-full bg-mz-surface-2 px-2.5 py-1 text-xs font-bold text-mz-text">{formatDistance(distanceKm)}</span>
          )}
        </div>
        <div className="flex flex-col gap-0.5">
          <p className="truncate font-display text-[19px] font-semibold leading-tight text-mz-text">
            {kind && (
              <span title={kind.label} className="mr-1 inline-flex align-middle text-mz-muted">
                <Icon name={kind.icon} size={15} />
              </span>
            )}
            {shortMcName(mc.name)}
          </p>
          <p className="truncate text-sm text-mz-muted">{mc.city}</p>
        </div>
        <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${stateTone}`}>
          <span className="h-2 w-2 flex-none rounded-full bg-current" />
          {stateLabel}
        </span>
        {offerVerify && verifyButton('flex py-1.5 text-xs rounded-full')}
        {visited ? (
          <div className="flex gap-2">
            <SecondaryButton size="md" onClick={e => { e.stopPropagation(); focusOnMap(mc.id); }} className="flex-1 text-sm">
              <Icon name="map" size={16} /> Sulla mappa
            </SecondaryButton>
            <SecondaryButton size="md" aria-label="Togli visita" onClick={e => { e.stopPropagation(); requestToggle(mc.id); }} className="flex-none px-3 text-sm">
              <Icon name="trash" size={16} />
            </SecondaryButton>
          </div>
        ) : (
          <PrimaryButton size="md" onClick={e => { e.stopPropagation(); requestToggle(mc.id); }} className="text-sm">
            <Icon name="check" size={16} stroke={2.6} /> Segna visita
          </PrimaryButton>
        )}
      </div>
    );
  }

  return (
    <>
      {/* DESIGN.md "Card ristorante": il corpo apre il Dettaglio; il bottone è l'unico gesto per segnare/andare
          sulla mappa, un tocco solo come nella compatta — ferma la propagazione per non aprire anche il Dettaglio. */}
      <div
        onClick={() => openDetail(mc.id)}
        className="cursor-pointer rounded-card border border-mz-line bg-mz-surface p-4 text-left"
        style={visit?.verified ? { borderColor: 'rgb(var(--mz-blue) / 0.5)' } : visited ? { borderColor: 'rgb(var(--mz-green) / 0.4)' } : undefined}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-display text-[18px] font-semibold leading-tight text-mz-text">
              {kind && (
                <span title={kind.label} className="mr-1 inline-flex align-middle text-mz-muted">
                  <Icon name={kind.icon} size={16} />
                </span>
              )}
              {mc.name}
            </h3>
            <p className="text-sm text-mz-muted">{mc.city}, {mc.region}</p>
            <p className="text-sm text-mz-muted">{mc.address}</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {!mc.opened && <Chip className="text-mz-muted">Chiuso</Chip>}
              {isNewlyAdded(mc) && (
                <Chip className="bg-mz-yellow text-mz-on-yellow">
                  <Icon name="star" size={13} stroke={2.4} /> Nuovo
                </Chip>
              )}
              {visit &&
                (visit.verified ? (
                  <Chip>
                    <Icon name="calendar" size={13} stroke={2.4} /> Visitato il {formatVisitDate(visit.visitedAt)}
                  </Chip>
                ) : (
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      setEditingDate(true);
                    }}
                    className="active:scale-95"
                  >
                    <Chip>
                      <Icon name="calendar" size={13} stroke={2.4} /> Visitato il {formatVisitDate(visit.visitedAt)}
                      <span className="opacity-60">· Cambia</span>
                    </Chip>
                  </button>
                ))}
              {visit && (
                <button
                  onClick={e => {
                    e.stopPropagation();
                    setEditingRating(true);
                  }}
                  className="active:scale-95"
                >
                  <Chip className="text-mz-yellow">
                    <Icon name="star" size={13} stroke={2.4} />
                    {visit.rating ? `${visit.rating.drive ? 'McDrive · ' : ''}${averageRating(visit.rating).toFixed(1)}` : 'Vota'}
                  </Chip>
                </button>
              )}
              {visit && visitCount(visit) > 1 && <Chip>×{visitCount(visit)} visite</Chip>}
              {offerVerify && verifyButton('inline-flex px-2.5 py-1 text-[0.7rem]')}
            </div>
          </div>
          <div className="flex flex-shrink-0 flex-col items-end gap-2.5">
            {visit?.verified ? (
              <div title="Visita verificata: eri lì">
                <VerifiedBadge size={26} />
              </div>
            ) : visited ? (
              <span className={`flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full bg-mz-green text-white ${checking ? 'animate-pulse' : ''}`}>
                <Icon name="check" size={14} stroke={3} />
              </span>
            ) : (
              <span className="block h-[26px] w-[26px] rounded-full border-2 border-mz-red-light" />
            )}
            {distanceKm !== undefined && <Chip className="whitespace-nowrap">{formatDistance(distanceKm)}</Chip>}
          </div>
        </div>
        {visited ? (
          <div className="mt-3 flex gap-2">
            <SecondaryButton size="md" onClick={e => { e.stopPropagation(); focusOnMap(mc.id); }} className="flex-1 text-sm">
              <Icon name="map" size={16} /> Sulla mappa
            </SecondaryButton>
            <SecondaryButton size="md" aria-label="Togli visita" onClick={e => { e.stopPropagation(); requestToggle(mc.id); }} className="flex-none px-3 text-sm">
              <Icon name="trash" size={16} />
            </SecondaryButton>
          </div>
        ) : (
          <PrimaryButton size="md" onClick={e => { e.stopPropagation(); requestToggle(mc.id); }} className="mt-3 w-full text-sm">
            <Icon name="check" size={16} stroke={2.6} /> Segna visita
          </PrimaryButton>
        )}
      </div>
      {editingDate && visit && (
        <VisitDateSheet
          name={mc.name}
          visitedAt={visit.visitedAt}
          onSave={ms => void changeVisitDate(mc.id, ms)}
          onClose={() => setEditingDate(false)}
        />
      )}
      {editingRating && visit && (
        <VisitRatingSheet
          name={mc.name}
          initial={visit.rating}
          onSave={rating => void rateVisit(mc.id, rating)}
          onClose={() => setEditingRating(false)}
        />
      )}
    </>
  );
}
