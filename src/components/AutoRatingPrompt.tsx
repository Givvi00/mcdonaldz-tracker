import { useEffect } from 'react';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { VisitaSegnataSheet } from '@/components/VisitaSegnataSheet';

/**
 * Right when a restaurant is marked visited, shows the "Visita segnata!" sheet (progress, voto facoltativo,
 * Cambia data, Fatto — DESIGN.md "Segna visita") together with (or a beat before) whatever celebration plays. The
 * sheet sits under the celebration's falling food (FoodRain, z-2700 vs the sheet's z-2600): the confetti is
 * decorative and `pointer-events-none`, so it rains over the sheet without blocking it.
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
