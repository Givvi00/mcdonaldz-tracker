import { useEffect, useRef } from 'react';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { Icon } from '@/components/ui/Icon';
import { PrimaryButton, SecondaryButton, Eyebrow } from '@/components/ui/primitives';
import { VisitRatingForm, averageRating } from '@/components/VisitRatingForm';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { restaurantKind } from '@/utils/foodTheme';
import { openDirections } from '@/utils/navigation';
import { canOfferVerify } from '@/services/gpsCheck';
import { distanceKm, formatDistance } from '@/utils/geo';
import { visitCount } from '@/utils/checkins';

/**
 * DESIGN.md "Dettaglio ristorante" (tocco sul corpo di una card): da visitare → stato, Portami lì, spiegazione del
 * sigillo blu, CTA Segna visita. Visitato/verificato → sigillo grande con data (fissa se verificata), voto, numero
 * visite. Scheda in basso come quella sulla mappa, sopra uno sfondo scuro; sale dal basso. Se non c'è un bottone in fondo
 * (visitato o chiuso: sola consultazione) si chiude trascinandola in giù da qualsiasi punto o toccando lo sfondo; con
 * "Segna visita" si esce solo dalla X. "Togli visita" è il bidone in alto, uguale a card e mappa, e chiede di tenere premuto.
 */
export function Dettaglio() {
  const { detailId, closeDetail, mcdonalds, visits, requestToggle, verifyVisit, rateVisit, userPosition, verifying } = useMcdonaldStore();
  const mc = detailId ? mcdonalds.find(m => m.id === detailId) : undefined;
  const visit = detailId ? visits.find(v => v.mcdonaldId === detailId) : undefined;

  const card = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLElement>(null);
  const canSwipeRef = useRef(false);
  const closeRef = useRef(closeDetail);
  closeRef.current = closeDetail;
  const open = !!detailId && !!mc;

  // Trascinamento verso il basso da qualsiasi punto della scheda (solo consultazione). Con il dito servono i
  // listener nativi non passivi: per bloccare lo scorrimento della pagina serve preventDefault.
  useEffect(() => {
    const el = card.current;
    if (!el) return;
    let startY = 0;
    let dy = 0;
    let active = false;
    const setY = (y: number, animate: boolean) => {
      el.style.transition = animate ? 'transform 0.2s ease-out' : 'none';
      el.style.transform = y ? `translateY(${y}px)` : '';
    };
    const start = (y: number, target: EventTarget | null) => {
      active = false;
      dy = 0;
      if (!canSwipeRef.current || (target as HTMLElement | null)?.closest('button, input, textarea, a')) return;
      startY = y;
      active = true;
    };
    const move = (y: number, e: Event) => {
      if (!active) return;
      const d = y - startY;
      if (d <= 0 || (body.current && body.current.scrollTop > 0 && dy === 0)) return;
      dy = d;
      if (e.cancelable) e.preventDefault();
      setY(d, false);
    };
    const end = () => {
      if (!active) return;
      active = false;
      if (dy > 120) closeRef.current();
      else setY(0, true);
      dy = 0;
    };
    const ts = (e: TouchEvent) => start(e.touches[0].clientY, e.target);
    const tm = (e: TouchEvent) => move(e.touches[0].clientY, e);
    const ps = (e: PointerEvent) => e.pointerType === 'mouse' && start(e.clientY, e.target);
    const pm = (e: PointerEvent) => e.pointerType === 'mouse' && move(e.clientY, e);
    const pu = (e: PointerEvent) => e.pointerType === 'mouse' && end();
    el.addEventListener('touchstart', ts, { passive: true });
    el.addEventListener('touchmove', tm, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    el.addEventListener('pointerdown', ps);
    window.addEventListener('pointermove', pm);
    window.addEventListener('pointerup', pu);
    return () => {
      el.removeEventListener('touchstart', ts);
      el.removeEventListener('touchmove', tm);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
      el.removeEventListener('pointerdown', ps);
      window.removeEventListener('pointermove', pm);
      window.removeEventListener('pointerup', pu);
    };
  }, [open]);

  if (!detailId || !mc) return null;

  const visited = !!visit;
  const kind = restaurantKind(mc);
  const offerVerify = canOfferVerify(visit, mc, userPosition);
  const checking = verifying.includes(mc.id);
  const distance = userPosition ? distanceKm(userPosition.lat, userPosition.lon, mc.lat, mc.lon) : undefined;

  const hasFooterAction = mc.opened && !visited;
  canSwipeRef.current = !hasFooterAction;

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-end justify-center bg-black/60"
      onClick={() => canSwipeRef.current && closeDetail()}
    >
    <div
      ref={card}
      role="dialog"
      aria-modal="true"
      aria-label={mc.name}
      onClick={e => e.stopPropagation()}
      className="mx-3 mb-3 flex w-full max-w-lg flex-col overflow-hidden rounded-hero border border-mz-line bg-mz-surface text-mz-text shadow-[0_14px_36px_rgba(0,0,0,.5)] animate-[sheet-up_0.3s_ease-out]"
      style={{ maxHeight: 'calc(100dvh - max(var(--safe-top), 24px))', marginBottom: 'calc(12px + var(--safe-bottom))' }}
    >
      <header className="flex flex-none flex-col pt-2">
        <span className="mx-auto h-[5px] w-11 rounded-full bg-mz-surface-2" />
        <div className="flex items-center gap-2 px-5 pb-1 pt-1">
          <span className="flex-1 font-display text-[19px] font-semibold">Dettaglio</span>
          {visited && (
            <SecondaryButton onClick={() => requestToggle(mc.id)} aria-label="Togli visita" className="w-[52px] flex-none px-0">
              <Icon name="trash" size={20} />
            </SecondaryButton>
          )}
          <button onClick={closeDetail} aria-label="Chiudi" className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-mz-surface-2 text-mz-muted">
            <Icon name="close" size={16} />
          </button>
        </div>
      </header>

      <main ref={body} className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-2">
        <section className="flex flex-col gap-2">
          <h1 className="font-display text-[30px] font-bold leading-tight">
            {kind && (
              <span title={kind.label} className="mr-1.5 inline-flex align-middle text-mz-muted">
                <Icon name={kind.icon} size={24} />
              </span>
            )}
            {mc.name}
          </h1>
          <span className="text-[15px] text-mz-muted">
            {mc.city}, {mc.region}
            {distance !== undefined && ` · ${formatDistance(distance)} da te`}
          </span>
          {!mc.opened && (
            <span className="inline-flex w-fit items-center gap-1.5 text-xs font-bold text-mz-muted">
              <span className="h-2 w-2 flex-none rounded-full bg-current" /> Chiuso{mc.closedAt && ` dal ${mc.closedAt}`}
            </span>
          )}
          {mc.opened && !visited && (
            <span className="inline-flex w-fit items-center gap-1.5 text-xs font-bold text-mz-red-light">
              <span className="h-2 w-2 flex-none rounded-full bg-current" /> Da visitare
            </span>
          )}
        </section>

        {!visited && mc.opened && (
          <>
            <button
              onClick={() => openDirections(mc)}
              className="mt-5 flex min-h-14 w-full items-center justify-between rounded-btn border border-mz-line bg-mz-surface px-4 text-base font-bold text-mz-text"
            >
              <span className="flex items-center gap-3">
                <Icon name="navigation" size={22} className="text-mz-red-light" /> Portami lì
              </span>
              <Icon name="chevronRight" size={18} className="text-mz-muted" />
            </button>

            <section className="mt-5 flex items-start gap-3.5 rounded-card border border-mz-line bg-mz-surface p-4">
              <VerifiedBadge size={30} />
              <div className="flex flex-col gap-1">
                <span className="font-display text-[17px] font-semibold">Il sigillo blu arriva da solo</span>
                <span className="text-sm leading-snug text-mz-muted">Se sei al ristorante quando segni la visita, il telefono la verifica in automatico.</span>
              </div>
            </section>
          </>
        )}

        {visited && visit && (
          <>
            <section
              className="mt-5 flex items-center gap-4 rounded-hero border p-[18px]"
              style={visit.verified ? { background: 'rgb(var(--mz-blue) / 0.12)', borderColor: 'rgb(var(--mz-blue) / 0.4)' } : { background: 'rgb(var(--mz-green) / 0.1)', borderColor: 'rgb(var(--mz-green) / 0.35)' }}
            >
              {visit.verified ? (
                <VerifiedBadge size={56} />
              ) : (
                <span className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-mz-green text-white">
                  <Icon name="check" size={28} stroke={3} />
                </span>
              )}
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="font-display text-[21px] font-bold">{visit.verified ? 'Visita verificata' : 'Visitato'}</span>
                <span className="text-[15px] font-bold">
                  {new Date(visit.visitedAt).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
                {visit.verified ? (
                  <span className="text-[13px] leading-snug text-mz-muted">La data delle visite verificate non si cambia.</span>
                ) : offerVerify ? (
                  <button disabled={checking} onClick={() => void verifyVisit(mc.id)} className="mt-1 flex w-fit items-center gap-1.5 text-[13px] font-bold text-mz-blue disabled:opacity-60">
                    <Icon name="locate" size={14} /> {checking ? 'Verifica…' : 'Verifica ora'}
                  </button>
                ) : null}
              </div>
            </section>

            <section className="mt-5 flex flex-col gap-3">
              <Eyebrow className="text-mz-muted">Il tuo voto</Eyebrow>
              <VisitRatingForm initial={visit.rating} onChange={rating => rating && void rateVisit(mc.id, rating)} />
              {visit.rating && (
                <p className="flex items-center gap-1 text-sm text-mz-muted">
                  Media: {averageRating(visit.rating).toFixed(1)} <Icon name="star" size={13} />
                </p>
              )}
            </section>

            <section className="mt-5 flex flex-col gap-3">
              <Eyebrow className="text-mz-muted">Visite</Eyebrow>
              <div className="flex items-center justify-between rounded-card border border-mz-line bg-mz-surface px-4 py-3.5">
                <span className="font-display text-lg font-semibold">{visitCount(visit) === 1 ? '1 visita' : `${visitCount(visit)} visite`}</span>
                <span className="font-display text-[22px] font-bold text-mz-muted">×{visitCount(visit)}</span>
              </div>
            </section>
          </>
        )}
      </main>

      {hasFooterAction && (
        <footer className="flex-none px-5 pb-5 pt-1">
          <PrimaryButton onClick={() => requestToggle(mc.id)} className="w-full">
            <Icon name="check" size={20} stroke={2.6} /> Segna visita
          </PrimaryButton>
        </footer>
      )}
    </div>
    </div>
  );
}
