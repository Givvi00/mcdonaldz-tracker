import { useState } from 'react';
import { Receipt } from '@/components/Receipt';
import { Icon } from '@/components/ui/Icon';
import { PrimaryButton, SecondaryButton } from '@/components/ui/primitives';
import { saveCardImage, shareCard, type CardData, type CardRegion } from '@/services/shareCard';

interface Props {
  name?: string | null;
  data: CardData;
  rows: CardRegion[];
  onClose: () => void;
}

/** DESIGN.md "Condividi": anteprima dello scontrino, Condividi / Salva come immagine, nota privacy. Solo numeri. */
export function ShareSheet({ name, data, rows, onClose }: Props) {
  const [busy, setBusy] = useState<'share' | 'save' | null>(null);

  const doShare = async () => {
    setBusy('share');
    try {
      await shareCard(data);
    } catch {
      // nothing to tell: the share sheet could not open, the button can be tapped again
    } finally {
      setBusy(null);
    }
  };
  const doSave = async () => {
    setBusy('save');
    try {
      await saveCardImage(data);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[2200] flex items-end justify-center bg-black/50" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Condividi"
        className="flex max-h-[90vh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-t-[28px] border-t border-mz-line bg-mz-surface px-5 pt-4 pb-6"
        style={{ paddingBottom: 'calc(1.5rem + var(--safe-bottom))' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-mz-text">Condividi</h2>
          <button onClick={onClose} aria-label="Chiudi" className="flex h-11 w-11 items-center justify-center rounded-full bg-mz-surface-2 text-mz-muted">
            <Icon name="close" size={16} />
          </button>
        </div>

        <div className="overflow-hidden rounded-card border border-mz-line">
          <Receipt name={name} rows={rows} visited={data.visited} total={data.total} verified={data.verified} />
        </div>

        <div className="flex gap-2.5">
          <PrimaryButton onClick={() => void doShare()} disabled={busy !== null} className="flex-1">
            <Icon name="share" size={18} /> {busy === 'share' ? 'Un attimo…' : 'Condividi'}
          </PrimaryButton>
          <SecondaryButton onClick={() => void doSave()} disabled={busy !== null} className="flex-1">
            {busy === 'save' ? 'Un attimo…' : 'Salva come immagine'}
          </SecondaryButton>
        </div>
        <p className="text-center text-xs text-mz-muted">Solo numeri: niente posizione, niente nomi di amici.</p>
      </div>
    </div>
  );
}
