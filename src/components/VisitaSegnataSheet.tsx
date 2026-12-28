import { useState } from 'react';
import type { VisitRating } from '@shared/types';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { VisitRatingForm } from '@/components/VisitRatingForm';
import { VisitDateSheet } from '@/components/VisitDateSheet';
import { Icon } from '@/components/ui/Icon';
import { PrimaryButton, ProgressBar, SecondaryButton } from '@/components/ui/primitives';
import { levelInfo } from '@/utils/foodTheme';
import { shortMcName } from '@/utils/format';

/**
 * DESIGN.md "Segna visita": il foglio che compare appena segnata una visita (al posto del solo foglio di voto di
 * prima). Progresso verso il livello, voto facoltativo, "Cambia data" (non per le verificate), "Fatto". Sostituisce
 * la vecchia chiamata diretta a VisitRatingSheet dentro AutoRatingPrompt.tsx, sopra la veletta di un'eventuale
 * festa di livello/regione/timbro (stessa z, stesso motivo: restano usabili insieme).
 */
export function VisitaSegnataSheet() {
  const { pendingRatingFor, clearPendingRating, visits, mcdonalds, rateVisit, changeVisitDate, getVisitedCount } = useMcdonaldStore();
  const [rating, setRating] = useState<VisitRating | null>(null);
  const [editingDate, setEditingDate] = useState(false);
  const [voting, setVoting] = useState(false);

  const mc = pendingRatingFor ? mcdonalds.find(m => m.id === pendingRatingFor) : undefined;
  const visit = pendingRatingFor ? visits.find(v => v.mcdonaldId === pendingRatingFor) : undefined;
  if (!pendingRatingFor || !mc || !visit) return null;

  const level = levelInfo(getVisitedCount());
  const done = () => {
    if (rating) void rateVisit(mc.id, rating);
    clearPendingRating();
  };

  return (
    <div className="fixed inset-0 z-[2600] flex items-end justify-center bg-black/60" onClick={done}>
      <section
        aria-label="Visita segnata"
        className="flex w-full max-w-lg flex-col gap-[18px] rounded-t-[28px] border-t border-mz-line bg-mz-surface px-5 pt-3 pb-[30px]"
        style={{ paddingBottom: 'calc(30px + var(--safe-bottom))' }}
        onClick={e => e.stopPropagation()}
      >
        <span className="mx-auto h-[5px] w-11 rounded-full bg-mz-surface-2" />
        <div className="flex items-center gap-3.5">
          <span className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-full bg-mz-green text-white">
            <Icon name="check" size={28} stroke={3} />
          </span>
          <div className="flex flex-col gap-0.5">
            <h1 className="font-display text-[26px] font-bold leading-tight text-mz-text">Visita segnata!</h1>
            <span className="text-sm text-mz-muted">
              {shortMcName(mc.name)} · {new Date(visit.visitedAt).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded-[18px] bg-mz-bg p-3.5">
          {level.next ? (
            <>
              <div className="flex items-center justify-between text-sm font-bold text-mz-text">
                <span>Verso il Livello {level.number + 1}</span>
                <span>
                  {getVisitedCount() - level.level.min} / {level.next.min - level.level.min} visite
                </span>
              </div>
              <ProgressBar value={getVisitedCount() - level.level.min} max={level.next.min - level.level.min} label={`Verso il Livello ${level.number + 1}`} />
            </>
          ) : (
            <span className="text-sm font-bold text-mz-text">Hai raggiunto l'ultimo livello: {level.level.name}!</span>
          )}
        </div>

        <div className="flex flex-col gap-3">
          {voting ? (
            <>
              <div className="flex items-baseline justify-between">
                <span className="font-display text-base font-semibold text-mz-text">Com'è andata?</span>
                <span className="text-[13px] text-mz-muted">Facoltativo</span>
              </div>
              <VisitRatingForm onChange={setRating} />
            </>
          ) : (
            <SecondaryButton size="md" onClick={() => setVoting(true)} className="w-full">
              <Icon name="star" size={18} />
              Com'è andata? Dai un voto
            </SecondaryButton>
          )}
          {!visit.verified && (
            <button onClick={() => setEditingDate(true)} className="flex w-fit items-center gap-2 py-1 text-[15px] font-bold text-mz-red-light">
              <Icon name="calendar" size={18} /> Cambia data
            </button>
          )}
        </div>

        <PrimaryButton onClick={done} className="w-full">
          <Icon name="check" size={20} stroke={2.6} /> Fatto
        </PrimaryButton>
      </section>
      {editingDate && (
        <VisitDateSheet
          name={mc.name}
          visitedAt={visit.visitedAt}
          onSave={ms => void changeVisitDate(mc.id, ms)}
          onClose={() => setEditingDate(false)}
        />
      )}
    </div>
  );
}
