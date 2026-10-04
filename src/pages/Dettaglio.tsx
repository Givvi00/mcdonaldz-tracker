import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { Icon } from '@/components/ui/Icon';
import { PrimaryButton, Eyebrow } from '@/components/ui/primitives';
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
 * visite. "Segna un'altra visita" non c'è: richiederebbe una nuova azione manuale di check-in (regole di visite),
 * fuori dai limiti di questo passo — annotato in CHECK-2.0.md. "Togli visita" invece c'era già prima della 2.0
 * (requestToggle/UnmarkConfirm) e va tenuto: un bottone discreto in fondo, non la CTA gialla principale.
 */
export function Dettaglio() {
  const { detailId, closeDetail, mcdonalds, visits, requestToggle, verifyVisit, rateVisit, userPosition, verifying } = useMcdonaldStore();
  const mc = detailId ? mcdonalds.find(m => m.id === detailId) : undefined;
  const visit = detailId ? visits.find(v => v.mcdonaldId === detailId) : undefined;

  if (!detailId || !mc) return null;

  const visited = !!visit;
  const kind = restaurantKind(mc);
  const offerVerify = canOfferVerify(visit, mc, userPosition);
  const checking = verifying.includes(mc.id);
  const distance = userPosition ? distanceKm(userPosition.lat, userPosition.lon, mc.lat, mc.lon) : undefined;

  return (
    <div className="fixed inset-0 z-[2000] flex flex-col bg-mz-bg text-mz-text">
      <header className="flex flex-none items-center gap-1 px-3 pb-2" style={{ paddingTop: 'max(var(--safe-top), 16px)' }}>
        <button onClick={closeDetail} aria-label="Indietro" className="flex h-12 w-12 items-center justify-center rounded-full text-mz-text">
          <Icon name="chevronLeft" size={26} />
        </button>
        <span className="font-display text-[19px] font-semibold">Dettaglio</span>
      </header>

      <main className="flex-1 overflow-y-auto px-5 pb-6 pt-2">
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

      {mc.opened && (
        <footer className="flex-none border-t border-mz-line bg-mz-nav px-5 pt-3.5" style={{ paddingBottom: 'calc(14px + var(--safe-bottom))' }}>
          {!visited ? (
            <PrimaryButton onClick={() => requestToggle(mc.id)} className="w-full">
              <Icon name="check" size={20} stroke={2.6} /> Segna visita
            </PrimaryButton>
          ) : (
            <button onClick={() => requestToggle(mc.id)} className="mx-auto flex min-h-11 items-center gap-1.5 px-2 text-[13px] font-bold text-mz-muted">
              <Icon name="close" size={15} /> Togli visita
            </button>
          )}
        </footer>
      )}
    </div>
  );
}
