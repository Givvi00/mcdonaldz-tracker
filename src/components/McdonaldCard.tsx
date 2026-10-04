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
import { PrimaryButton, SecondaryButton } from '@/components/ui/primitives';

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
  const { isVisited, requestToggle, focusOnMap, visits, changeVisitDate, rateVisit, userPosition, verifying, verifyVisit } =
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
        <>📍 Verifica ora</>
      )}
    </button>
  );

  if (variant === 'compact') {
    // DESIGN.md "Card ristorante": state (icon + label), distance chip, one yellow tap to mark, or "Sulla mappa"
    const stateTone = visit?.verified ? 'text-mz-blue' : visited ? 'text-mz-green' : 'text-mz-red-light';
    const stateLabel = visit?.verified ? 'Verificato' : visited ? 'Visitato' : 'Da visitare';
    return (
      <div className={`flex w-56 flex-shrink-0 flex-col gap-3 rounded-card border bg-mz-surface p-4 text-left ${tone.replace(/bg-S+/g, '').replace(/dark:bg-S+/g, '')}`}>
        <div className="flex items-center justify-between gap-2">
          {visit?.verified ? (
            <VerifiedBadge size={28} />
          ) : (
            <Icon name="check" size={14} stroke={3} className={visited ? 'rounded-full bg-mz-green p-1.5 text-white' : 'rounded-full border-2 border-mz-line p-1.5 text-transparent'} />
          )}
          {distanceKm !== undefined && (
            <span className="rounded-full bg-mz-surface-2 px-2.5 py-1 text-xs font-bold text-mz-text">{formatDistance(distanceKm)}</span>
          )}
        </div>
        <div className="flex flex-col gap-0.5">
          <p className="truncate font-display text-[19px] font-semibold leading-tight text-mz-text">
            {kind && <span title={kind.label} className="mr-1">{kind.emoji}</span>}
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
          <SecondaryButton size="md" onClick={() => focusOnMap(mc.id)} className="text-sm">
            <Icon name="map" size={16} /> Sulla mappa
          </SecondaryButton>
        ) : (
          <PrimaryButton size="md" onClick={() => requestToggle(mc.id)} className="text-sm">
            <Icon name="check" size={16} stroke={2.6} /> Segna visita
          </PrimaryButton>
        )}
      </div>
    );
  }

  return (
    <>
      <div
        className={`p-4 rounded-2xl border transition-all cursor-pointer shadow-sm active:scale-[0.98] ${tone} ${visited ? '' : 'hover:shadow-md'}`}
        onClick={() => requestToggle(mc.id)}
      >
        <div className="flex justify-between items-start gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-sm text-gray-800 dark:text-gray-100 truncate">
              {kind && <span title={kind.label} className="mr-1">{kind.emoji}</span>}
              {mc.name}
              {!mc.opened && (
                <span className="ml-2 align-middle text-[0.6rem] font-bold uppercase tracking-wide text-white bg-stone-500 rounded-full px-2 py-0.5">
                  Chiuso
                </span>
              )}
              {isNewlyAdded(mc) && (
                <span className="ml-2 align-middle text-[0.6rem] font-bold uppercase tracking-wide text-gray-800 bg-mc-yellow rounded-full px-2 py-0.5">
                  Nuovo
                </span>
              )}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">{mc.city}, {mc.region}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{mc.address}</p>
            {visit && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {visit.verified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-[0.7rem] font-semibold text-blue-800 dark:bg-blue-900/50 dark:text-blue-200">
                    📅 Visitato il {formatVisitDate(visit.visitedAt)}
                  </span>
                ) : (
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      setEditingDate(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-[0.7rem] font-semibold text-green-800 active:scale-95 dark:bg-green-900/40 dark:text-green-300"
                  >
                    📅 Visitato il {formatVisitDate(visit.visitedAt)}
                    <span className="opacity-60">· Cambia</span>
                  </button>
                )}
                <button
                  onClick={e => {
                    e.stopPropagation();
                    setEditingRating(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-mc-yellow/25 px-2.5 py-1 text-[0.7rem] font-semibold text-yellow-800 active:scale-95 dark:bg-mc-yellow/15 dark:text-mc-yellow"
                >
                  {visit.rating ? <>{visit.rating.drive && '🚗 '}★ {averageRating(visit.rating).toFixed(1)}</> : <>☆ Vota</>}
                </button>
                {visitCount(visit) > 1 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 text-[0.7rem] font-semibold text-orange-800 dark:bg-orange-900/40 dark:text-orange-200">
                    🔁 {visitCount(visit)} volte
                  </span>
                )}
                {offerVerify && verifyButton('inline-flex px-2.5 py-1 text-[0.7rem]')}
              </div>
            )}
          </div>
          <div className="flex flex-col items-end gap-2 flex-shrink-0">
            {visit?.verified ? (
              <div title="Visita verificata: eri lì">
                <VerifiedBadge size={38} />
              </div>
            ) : (
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white shadow-sm ring-2 ring-white dark:ring-gray-900 ${
                  visited ? 'bg-gradient-to-br from-green-400 to-green-600' : 'bg-gray-300 dark:bg-gray-700'
                } ${checking ? 'animate-pulse' : ''}`}
              >
                {visited ? '✓' : '○'}
              </div>
            )}
            {distanceKm !== undefined && (
              <span className="text-[0.65rem] font-bold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full whitespace-nowrap">
                {formatDistance(distanceKm)}
              </span>
            )}
          </div>
        </div>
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
