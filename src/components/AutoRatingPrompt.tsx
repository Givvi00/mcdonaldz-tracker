import { useEffect } from 'react';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { VisitaSegnataSheet } from '@/components/VisitaSegnataSheet';

/**
 * Right when a restaurant is marked visited, shows the "Visita segnata!" sheet (progress, voto facoltativo,
 * Cambia data, Fatto — DESIGN.md "Segna visita") together with (or a beat before) whatever celebration plays,
 * sitting above its veil so both are usable at once, rather than waiting for a long level/region/stamp show first.
 */
export function AutoRatingPrompt() {
  const { pendingRatingFor, clearPendingRating, visits, mcdonalds } = useMcdonaldStore();
  const mc = pendingRatingFor ? mcdonalds.find(m => m.id === pendingRatingFor) : undefined;
  const visit = pendingRatingFor ? visits.find(v => v.mcdonaldId === pendingRatingFor) : undefined;

  // The visit was undone before you got to it: nothing to ask about any more
  useEffect(() => {
    if (pendingRatingFor && (!mc || !visit)) clearPendingRating();
  }, [pendingRatingFor, mc, visit, clearPendingRating]);

  if (!pendingRatingFor || !mc || !visit) return null;

  return <VisitaSegnataSheet />;
}
