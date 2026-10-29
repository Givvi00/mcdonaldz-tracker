import { useState } from 'react';
import type { VisitRating } from '@shared/types';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Segmented } from '@/components/ui/primitives';

type Category = { key: 'cleanliness' | 'staff' | 'outdoorSpace' | 'speed' | 'order'; label: string; icon: IconName };

const INSIDE: Category[] = [
  { key: 'cleanliness', label: 'Pulizia', icon: 'sparkles' },
  { key: 'staff', label: 'Personale', icon: 'smile' },
  { key: 'outdoorSpace', label: 'Spazi esterni', icon: 'trees' },
  { key: 'speed', label: 'Velocità', icon: 'zap' },
];
/** Only the McDrive: what you can judge from the car window */
const DRIVE: Category[] = [
  { key: 'staff', label: 'Personale', icon: 'smile' },
  { key: 'speed', label: 'Velocità', icon: 'zap' },
  { key: 'order', label: 'Ordine giusto', icon: 'receipt' },
];

const categoriesOf = (drive: boolean | undefined) => (drive ? DRIVE : INSIDE);

/** The single number shown on the card: the mean of the categories voted (four inside, three at the McDrive) */
export const averageRating = (r: VisitRating): number => {
  const values = categoriesOf(r.drive).map(c => r[c.key] ?? 0);
  return values.reduce((sum, v) => sum + v, 0) / values.length;
};

function StarRow({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="flex" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={n === value}
          aria-label={`${n} stelle`}
          onClick={() => onChange(n)}
          className="px-1 py-2 active:scale-90 transition-transform"
        >
          <Icon name="star" size={26} stroke={0} className={n <= value ? 'fill-mz-yellow text-mz-yellow' : 'fill-mz-muted/40 text-mz-muted/40'} />
        </button>
      ))}
    </div>
  );
}

/**
 * Dentro/McDrive + stelle per categoria (DESIGN.md: "categorie di voto già presenti nell'app"), senza involucro
 * proprio: la usa VisitRatingSheet (foglio a sé, "Vota"/"Cambia voto") e la incorpora la VisitaSegnata e il
 * Dettaglio di un visitato. Chiama onChange con il voto completo appena è valido, null quando non lo è ancora.
 */
export function VisitRatingForm({ initial, onChange }: { initial?: VisitRating; onChange: (rating: VisitRating | null) => void }) {
  // Both sets of stars are kept while switching, so going back and forth loses nothing; only the shown set counts
  const [stars, setStars] = useState<Partial<Record<Category['key'], number>>>(() => ({ ...initial }));
  const [drive, setDrive] = useState(initial?.drive ?? false);
  const categories = categoriesOf(drive);
  const valid = categories.every(c => (stars[c.key] ?? 0) > 0);

  const set = (key: Category['key'], v: number) => {
    const next = { ...stars, [key]: v };
    setStars(next);
    if (categories.every(c => (next[c.key] ?? 0) > 0)) {
      const rating = { staff: next.staff!, speed: next.speed! } as VisitRating;
      for (const c of categories) rating[c.key] = next[c.key]!;
      if (drive) rating.drive = true;
      onChange(rating);
    } else {
      onChange(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label="Com'era la visita"
        value={drive}
        onChange={v => {
          setDrive(v);
          onChange(null);
        }}
        stretch
        options={[
          { value: false, label: 'Dentro il locale' },
          { value: true, label: 'Al McDrive' },
        ]}
      />
      <div className="flex flex-col gap-3.5">
        {categories.map(c => (
          <div key={c.key} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-mz-text">
              <Icon name={c.icon} size={16} className="text-mz-muted" /> {c.label}
            </span>
            <StarRow value={stars[c.key] ?? 0} label={c.label} onChange={v => set(c.key, v)} />
          </div>
        ))}
      </div>
      {!valid && <p className="text-xs text-mz-muted">Tocca le stelle di ogni riga per dare il voto.</p>}
    </div>
  );
}
