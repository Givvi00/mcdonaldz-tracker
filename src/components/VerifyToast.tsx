import { useEffect } from 'react';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { GPS_VERIFY_RADIUS_KM, type VerifyOutcome } from '@/services/gpsCheck';
import { formatDistance } from '@/utils/geo';
import { shortMcName } from '@/utils/format';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { Icon } from '@/components/ui/Icon';

const SHOW_MS = 4500;

function message(outcome: VerifyOutcome, name: string): { title: string; hint?: string } {
  switch (outcome.result) {
    case 'ok':
      return { title: 'Visita verificata', hint: `Eri davvero da ${name}` };
    case 'far':
      return {
        title: `Sei a ${formatDistance(outcome.distanceM / 1000)} da ${name}`,
        hint: `Per verificarla devi essere entro ${GPS_VERIFY_RADIUS_KM * 1000} m`,
      };
    case 'imprecise':
      return { title: 'Non riesco a capire bene dove sei', hint: `Riprova all'aperto, lontano dai muri (margine di ${outcome.accuracyM} m)` };
    case 'unavailable':
      return { title: 'Posizione non disponibile', hint: 'Controlla che la posizione sia attiva e permessa per l’app' };
  }
}

/** How a GPS check went, for a few seconds at the top of the screen */
export function VerifyToast() {
  const notice = useMcdonaldStore(state => state.verifyNotice);
  const clear = useMcdonaldStore(state => state.clearVerifyNotice);
  const mcdonalds = useMcdonaldStore(state => state.mcdonalds);
  // The stamp toast sits in the same place: when a verification unlocks a stamp, that one matters more (and the seal on
  // the card already says the visit is verified), so this one steps aside instead of lying under it
  const stampToast = useMcdonaldStore(state => state.newlyUnlocked.length > 0 && state.celebration?.kind !== 'stamp');

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(clear, SHOW_MS);
    return () => clearTimeout(t);
  }, [notice, clear]);

  useEffect(() => {
    if (notice && stampToast) clear();
  }, [notice, stampToast, clear]);

  if (!notice || stampToast) return null;
  const mc = mcdonalds.find(m => m.id === notice.mcdonaldId);
  const ok = notice.outcome.result === 'ok';
  const { title, hint } = message(notice.outcome, mc ? shortMcName(mc.name) : 'il ristorante');

  return (
    <div
      key={notice.id}
      role="status"
      onClick={clear}
      className={`fixed inset-x-3 z-[2800] mx-auto flex max-w-md items-center gap-3 rounded-2xl px-4 py-3 shadow-lg shadow-black/25 animate-[toast-in_0.35s_ease-out] ${
        ok ? 'bg-blue-600 text-white' : 'bg-gray-800 text-white dark:bg-gray-700'
      }`}
      // At the top, like the stamp toasts: at the bottom it would cover the rating sheet that opens at the same moment
      style={{ top: 'calc(0.75rem + var(--safe-top))' }}
    >
      {ok ? (
        <VerifiedBadge size={34} />
      ) : (
        <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full bg-white/15">
          <Icon name="pin" size={18} className="text-white" />
        </span>
      )}
      <div className="min-w-0">
        <p className="font-display text-sm font-bold leading-tight">{title}</p>
        {hint && <p className="mt-0.5 truncate text-xs opacity-85">{hint}</p>}
      </div>
    </div>
  );
}
