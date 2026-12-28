import type { VisitRating } from '@shared/types';
import { VisitRatingForm } from '@/components/VisitRatingForm';
import { Icon } from '@/components/ui/Icon';
import { PrimaryButton } from '@/components/ui/primitives';
import { useState } from 'react';

export { averageRating } from '@/components/VisitRatingForm';

interface Props {
  name: string;
  initial?: VisitRating;
  onSave: (rating: VisitRating) => void;
  onClose: () => void;
  /** True right after marking a visit: sits above a level/region/stamp celebration's veil, so both are usable at once */
  aboveCelebration?: boolean;
}

/** Bottom sheet to vote a visited restaurant, 1 to 5 stars on a few quick categories: inside, or only the McDrive */
export function VisitRatingSheet({ name, initial, onSave, onClose, aboveCelebration }: Props) {
  const [rating, setRating] = useState<VisitRating | null>(null);

  return (
    <div className={`fixed inset-0 ${aboveCelebration ? 'z-[2600]' : 'z-[2100]'} flex items-end justify-center bg-black/40`} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Come ti sei trovato?"
        className="w-full max-w-lg rounded-t-3xl border-t border-mz-line bg-mz-surface px-5 pt-4 pb-6 shadow-2xl animate-[toast-in_0.25s_ease-out]"
        style={{ paddingBottom: 'calc(1.5rem + var(--safe-bottom))' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-1">
          <h3 className="font-display font-bold text-mz-text">Come ti sei trovato?</h3>
          <button onClick={onClose} aria-label="Chiudi" className="flex h-11 w-11 items-center justify-center rounded-full bg-mz-surface-2 text-mz-muted">
            <Icon name="close" size={16} />
          </button>
        </div>
        <p className="mb-4 truncate text-sm text-mz-muted">{name}</p>

        <VisitRatingForm initial={initial} onChange={setRating} />

        <PrimaryButton
          disabled={!rating}
          onClick={() => {
            if (rating) onSave(rating);
            onClose();
          }}
          className="mt-5 w-full"
        >
          Salva la recensione
        </PrimaryButton>
      </div>
    </div>
  );
}
