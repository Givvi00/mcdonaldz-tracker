import { Icon } from '@/components/ui/Icon';

interface RegionStat {
  region: string;
  total: number;
  visited: number;
}

interface Props {
  open: boolean;
  regions: RegionStat[];
  selected: string | null;
  onSelect: (region: string | null) => void;
  onClose: () => void;
}

export function RegionSheet({ open, regions, selected, onSelect, onClose }: Props) {
  if (!open) return null;

  const pick = (region: string | null) => {
    onSelect(region);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[2100] flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Scegli una regione"
        className="w-full max-w-lg max-h-[75vh] flex flex-col bg-mz-surface rounded-t-3xl shadow-2xl border-t border-mz-line animate-[toast-in_0.25s_ease-out]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <h3 className="font-display font-bold text-mz-text">Scegli una regione</h3>
          <button
            onClick={onClose}
            aria-label="Chiudi"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-mz-surface-2 text-mz-muted"
          >
            <Icon name="close" size={16} />
          </button>
        </div>

        <div className="overflow-y-auto px-4 pb-6" style={{ paddingBottom: 'calc(1.5rem + var(--safe-bottom))' }}>
          <button
            onClick={() => pick(null)}
            className={`w-full mb-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              selected === null ? 'bg-mz-red text-white' : 'bg-mz-surface-2 text-mz-text'
            }`}
          >
            Tutte le regioni
          </button>

          <div className="grid grid-cols-2 gap-2">
            {regions.map(({ region }) => {
              const active = selected === region;
              return (
                <button
                  key={region}
                  onClick={() => pick(active ? null : region)}
                  className={`text-left px-3 py-3 rounded-2xl border transition-colors ${
                    active ? 'border-mz-red bg-mz-chosen-bg' : 'border-mz-line bg-mz-surface'
                  }`}
                >
                  <p className="font-semibold text-sm text-mz-text truncate">{region}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
