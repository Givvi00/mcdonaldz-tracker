import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { doneRegions, friendRegions, type Friend, type FriendNews } from '@/services/friends';
import { FoodIcon } from '@/components/FoodIcon';
import { RegionAlbum } from '@/components/RegionAlbum';
import { ItalyMap } from '@/components/ItalyMap';
import { Passport } from '@/components/Passport';
import { LEVELS } from '@/utils/foodTheme';
import { createInvite } from '@/services/account';
import { Icon } from '@/components/ui/Icon';
import { Chip, PrimaryButton, Segmented } from '@/components/ui/primitives';

type Order = 'visited' | 'verified' | 'regions';

const ORDERS: Array<{ value: Order; label: string }> = [
  { value: 'visited', label: 'Visitati' },
  { value: 'verified', label: 'Verificati' },
  { value: 'regions', label: 'Regioni finite' },
];

const levelOf = (n: number) => LEVELS[Math.min(LEVELS.length, Math.max(1, n)) - 1];

/** "oggi", "ieri", "3 giorni fa", then the date */
function ago(ms: number): string {
  const day = (t: number) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 86400000);
  const days = day(Date.now()) - day(ms);
  if (days <= 0) return 'oggi';
  if (days === 1) return 'ieri';
  if (days < 7) return `${days} giorni fa`;
  return new Date(ms).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
}

function score(f: Friend, order: Order): number[] {
  const { gold, diamond } = doneRegions(f);
  if (order === 'verified') return [f.verified, f.visited];
  if (order === 'regions') return [gold + diamond, diamond, f.visited];
  return [f.visited, f.verified];
}

function compare(a: Friend, b: Friend, order: Order): number {
  const sa = score(a, order);
  const sb = score(b, order);
  for (let i = 0; i < sa.length; i++) if (sa[i] !== sb[i]) return sb[i] - sa[i];
  return a.name.localeCompare(b.name);
}

// Medaglie disegnate, non emoji (DESIGN.md): una pillola numerata col colore del podio
const MEDAL_COLORS = ['bg-mz-yellow text-mz-on-yellow', 'bg-[#D5CBC6] text-[#2A1D1B]', 'bg-[#CD9966] text-[#2A1D1B]'];

const unit = (order: Order, n: number) =>
  order === 'visited' ? 'Mc' : order === 'verified' ? (n === 1 ? 'verificato' : 'verificati') : n === 1 ? 'regione' : 'regioni';

export function Friends() {
  const { account, mcdonalds, friendsBoard: friends, checkFriends, markFriendsSeen } = useMcdonaldStore();
  const myId = account && account.status !== 'signed-out' ? account.account.id : null;
  // What was new when you opened the page: marked on the rows for as long as you stay here
  const [news, setNews] = useState<FriendNews[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order>('visited');
  const [open, setOpen] = useState<Friend | null>(null);

  const load = useCallback(async () => {
    if (navigator.onLine === false) {
      setError('Sei offline: collegati a internet per vedere gli amici.');
      return;
    }
    try {
      const fresh = await checkFriends();
      setNews(before => [...before.filter(n => !fresh.some(f => f.userId === n.userId)), ...fresh]);
      markFriendsSeen();
      setError(null);
    } catch {
      setError('Non riesco a caricare gli amici. Riprova tra poco.');
    }
  }, [checkFriends, markFriendsSeen]);

  useEffect(() => {
    void load();
    const again = () => document.visibilityState === 'visible' && void load();
    document.addEventListener('visibilitychange', again);
    window.addEventListener('online', again);
    return () => {
      document.removeEventListener('visibilitychange', again);
      window.removeEventListener('online', again);
    };
  }, [load]);

  const ranked = useMemo(() => (friends ?? []).slice().sort((a, b) => compare(a, b, order)), [friends, order]);

  return (
    <div className="flex flex-col gap-4 px-5 pb-8 pt-5">
      <h1 className="font-display text-[21px] font-semibold text-mz-text">Classifica</h1>

      <Segmented
        label="Ordina per"
        value={order}
        onChange={setOrder}
        options={ORDERS.map(o => ({ value: o.value, label: o.label }))}
      />

      {error && (
        <div className="rounded-card border border-mz-line bg-mz-surface p-4 text-center text-sm text-mz-muted">
          <p>{error}</p>
          <PrimaryButton size="md" onClick={() => void load()} className="mt-3">
            Riprova
          </PrimaryButton>
        </div>
      )}

      {!error && friends === null && <p className="py-8 text-center text-sm text-mz-muted">Un attimo…</p>}

      {!error && friends !== null && ranked.length <= 1 && (
        <p className="rounded-card bg-mz-chosen-bg p-4 text-center text-sm text-mz-text">
          Per ora ci sei solo tu. Invita i tuoi amici qui sotto: li trovi in classifica con te.
        </p>
      )}

      <ol className="flex flex-col gap-2.5">
        {ranked.map((f, i) => {
          const me = f.userId === myId;
          const level = levelOf(f.level);
          const { gold, diamond } = doneRegions(f);
          const value = order === 'verified' ? f.verified : order === 'regions' ? gold + diamond : f.visited;
          const what = news.find(n => n.userId === f.userId)?.kind;
          return (
            <li key={f.userId}>
              <button
                onClick={() => setOpen(f)}
                className={`flex w-full items-center gap-3 rounded-card border p-3.5 text-left transition-transform active:scale-[0.98] ${what ? 'ring-2 ring-mz-red ring-offset-2 ring-offset-mz-bg' : ''} ${
                  me ? 'border-mz-yellow bg-mz-chosen-bg' : 'border-mz-line bg-mz-surface'
                }`}
              >
                <span className={`flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full font-display text-[15px] font-bold ${MEDAL_COLORS[i] ?? 'bg-mz-surface-2 text-mz-muted'}`}>
                  {i + 1}
                </span>
                <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-mz-surface-2">
                  <FoodIcon name={level.icon} size={30} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-display text-[19px] font-semibold text-mz-text">{f.name}</span>
                    {me && <Chip className="bg-mz-yellow px-2.5 py-0.5 text-[11px] uppercase text-mz-on-yellow">Tu</Chip>}
                    {what && (
                      <Chip className="bg-mz-red px-2.5 py-0.5 text-[11px] uppercase text-white">
                        {what === 'joined' ? 'Nuovo' : what === 'passedYou' ? 'Ti ha superato' : 'Superato!'}
                      </Chip>
                    )}
                  </span>
                </span>
                {/* One number only, the one the list is ordered by: the rest is in the sheet */}
                <span className="flex-none text-right leading-tight">
                  <span className="block font-display text-[28px] font-bold text-mz-text">{value}</span>
                  <span className="block text-xs font-bold text-mz-muted">{unit(order, value)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {myId && <InviteButton />}

      {open && <FriendSheet friend={open} me={open.userId === myId} mcdonalds={mcdonalds} onClose={() => setOpen(null)} />}
    </div>
  );
}

/**
 * A link for one friend, sent with the phone's share sheet (WhatsApp, Messaggi…): whoever opens it writes their email
 * and is in. Where the share sheet is missing (a computer) the link is copied, or shown to copy by hand.
 */
function InviteButton() {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [manual, setManual] = useState<string | null>(null);

  const invite = async () => {
    setBusy(true);
    setNote(null);
    setManual(null);
    try {
      const link = await createInvite();
      const text = 'Entra in McDonaldz con me! 🍟 Apri il link, scrivi la tua email e sei dentro.';
      if (navigator.share) {
        try {
          await navigator.share({ title: 'McDonaldz', text, url: link });
          setNote('Invito pronto: il link vale per una persona e scade tra 7 giorni.');
        } catch (e) {
          // Closed without sending: the link stays unused and expires by itself
          if ((e as Error).name !== 'AbortError') setManual(link);
        }
      } else {
        try {
          await navigator.clipboard.writeText(`${text} ${link}`);
          setNote('Link copiato: incollalo nella chat con il tuo amico. Vale per una persona e scade tra 7 giorni.');
        } catch {
          setManual(link);
        }
      }
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 rounded-hero border-[1.5px] border-dashed border-mz-line p-[22px] text-center">
      <span className="flex h-16 w-16 flex-none rotate-[6deg] items-center justify-center rounded-[19px] bg-mz-surface-2 shadow-[0_4px_0_rgba(0,0,0,.28)]">
        <Icon name="users" size={32} className="text-mz-red-light" />
      </span>
      <h3 className="font-display text-xl font-semibold text-mz-text">Sfida un amico</h3>
      <p className="max-w-[270px] text-[15px] leading-snug text-mz-muted">La classifica è più bella in compagnia: invita qualcuno e confrontate i McDonald's visitati.</p>
      <PrimaryButton onClick={() => void invite()} disabled={busy}>
        <Icon name="share" size={18} /> {busy ? 'Un attimo…' : 'Invita un amico'}
      </PrimaryButton>
      <p className="text-xs text-mz-muted">{note ?? 'Gli mandi un link: lo apre, scrive la sua email ed è dentro, in classifica con te.'}</p>
      {manual && (
        <input
          readOnly
          value={manual}
          onFocus={e => e.currentTarget.select()}
          aria-label="Link dell'invito"
          className="w-full rounded-btn border border-mz-line bg-mz-surface-2 px-2.5 py-1.5 text-xs text-mz-text"
        />
      )}
    </div>
  );
}

function FriendSheet({
  friend,
  me,
  mcdonalds,
  onClose,
}: {
  friend: Friend;
  me: boolean;
  mcdonalds: Parameters<typeof friendRegions>[1];
  onClose: () => void;
}) {
  const level = levelOf(friend.level);
  const { summaries, wasComplete, tiers } = useMemo(() => friendRegions(friend, mcdonalds), [friend, mcdonalds]);
  const unlocked = useMemo(() => new Set(friend.stamps), [friend.stamps]);
  // Out of the restaurants open today, as on everybody's Home
  const total = useMemo(() => mcdonalds.filter(mc => mc.opened).length, [mcdonalds]);

  const [view, setView] = useState<'passaporto' | 'album'>('passaporto');

  return (
    <div className="fixed inset-0 z-[2100] flex items-end justify-center bg-black/50" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={friend.name}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-t border-mz-line bg-mz-bg animate-[toast-in_0.25s_ease-out]"
        style={{ paddingBottom: 'calc(1.5rem + var(--safe-bottom))' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="relative flex flex-col gap-4 overflow-hidden rounded-t-3xl bg-mz-red px-5 pb-5 pt-4 text-white">
          <button onClick={onClose} aria-label="Chiudi" className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-black/25 text-white">
            <Icon name="close" size={16} />
          </button>
          <div className="flex items-center gap-3.5">
            <span className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-mz-yellow text-mz-on-yellow">
              <FoodIcon name={level.icon} size={36} />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-2xl font-bold leading-tight">
                {friend.name}
                {me && <Chip className="ml-2 bg-mz-yellow px-2 py-0.5 align-middle text-[11px] uppercase text-mz-on-yellow">Tu</Chip>}
              </p>
              <p className="text-sm text-[#FFE9E4]">
                Livello {friend.level} · {level.name}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-card bg-black/20 py-2">
              <p className="font-display text-2xl font-bold">{friend.visited}</p>
              <p className="text-[0.7rem] text-[#FFE9E4]">di {total} Mc</p>
            </div>
            <div className="rounded-card bg-black/20 py-2">
              <p className="font-display text-2xl font-bold">{friend.verified}</p>
              <p className="text-[0.7rem] text-[#FFE9E4]">{friend.verified === 1 ? 'verificato' : 'verificati'}</p>
            </div>
            <div className="rounded-card bg-black/20 py-2">
              <p className="font-display text-2xl font-bold">{friend.stamps.length}</p>
              <p className="text-[0.7rem] text-[#FFE9E4]">{friend.stamps.length === 1 ? 'timbro' : 'timbri'}</p>
            </div>
          </div>
          {friend.visits_total > friend.visited && <p className="text-sm text-[#FFE9E4]">{friend.visits_total} visite in tutto, ritorni compresi</p>}
          {friend.last_visit && (
            <p className="text-sm text-[#FFE9E4]">
              Ultimo Mc: <span className="font-semibold text-white">{friend.last_visit.name.replace("McDonald's ", '')}</span> ({friend.last_visit.city}), {ago(friend.last_visit.at)}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-4 px-5 pt-5">
          <Segmented
            label="Passaporto o Album"
            value={view}
            onChange={setView}
            stretch
            options={[
              { value: 'passaporto', label: 'Passaporto' },
              { value: 'album', label: 'Album' },
            ]}
          />
          {view === 'passaporto' ? (
            <Passport unlocked={unlocked} unlockedAt={{}} progress={{}} focused={[]} />
          ) : (
            <div className="flex flex-col gap-4">
              <ItalyMap tiers={tiers} className="mx-auto w-full max-w-[15rem]" />
              <RegionAlbum summaries={summaries} wasComplete={wasComplete} completedAt={{}} diamondAt={{}} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
