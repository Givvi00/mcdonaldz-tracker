import { useState } from 'react';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { setPassword } from '@/services/account';
import { FoodPattern } from '@/components/FoodPattern';
import { Icon } from '@/components/ui/Icon';
import { Eyebrow } from '@/components/ui/primitives';

/**
 * Signed in without a password (with the code sent by email): the app asks for one before going on, once. From then on
 * you sign in with email and password; the code stays only for the first time and for a forgotten password.
 * Not shown offline (it could not be saved): it comes back with the connection.
 */
export function PasswordGate() {
  const { account, onboarding, passwordChosen } = useMcdonaldStore();
  const [value, setValue] = useState('');
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signedIn = account && account.status !== 'signed-out' ? account.account : null;
  if (!signedIn || signedIn.hasPassword !== false || onboarding !== 'done' || account?.status === 'offline') return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Scegli una password"
      className="fixed inset-0 z-[3050] flex flex-col items-center justify-center overflow-hidden px-6 text-center text-white"
      style={{ background: 'linear-gradient(to bottom right, #D42A1C, #A81C14)', paddingTop: 'var(--safe-top)', paddingBottom: 'var(--safe-bottom)' }}
    >
      <FoodPattern opacity={0.15} />
      <div className="relative w-full max-w-sm">
        <Eyebrow className="mb-2 block text-white/80">Passo 2 di 2</Eyebrow>
        <h2 className="font-display text-2xl font-bold">Scegli una password</h2>
        <p className="mt-2 mb-6 text-base leading-relaxed text-white/90">Ti serve per rientrare con email e password, senza aspettare il codice.</p>
        <form
          className="space-y-3"
          onSubmit={e => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            setPassword(value)
              .then(passwordChosen)
              .catch(err => setError((err as Error).message))
              .finally(() => setBusy(false));
          }}
        >
          <div className="flex flex-col gap-2 text-left">
            <label htmlFor="new-pw" className="text-sm font-bold text-white">
              Password
            </label>
            <div className="relative flex">
              <input
                id="new-pw"
                type={shown ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={8}
                required
                value={value}
                onChange={e => setValue(e.target.value)}
                placeholder="Almeno 8 caratteri"
                className="h-14 w-full rounded-2xl border-0 bg-white px-4 pr-14 text-base font-semibold text-[#2A1D1B] outline-none focus-visible:ring-2 focus-visible:ring-mz-yellow"
              />
              <button
                type="button"
                onClick={() => setShown(s => !s)}
                aria-label={shown ? 'Nascondi la password' : 'Mostra la password'}
                className="absolute right-1 top-1 flex h-12 w-12 items-center justify-center text-[#6A5750]"
              >
                <Icon name="eye" size={22} />
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={busy || value.length < 8}
            className="w-full rounded-2xl bg-mz-yellow px-4 py-3 text-base font-bold text-mz-on-yellow transition-transform active:scale-95 disabled:opacity-40"
            style={{ boxShadow: '0 6px 0 #B8860B' }}
          >
            {busy ? '…' : 'Salva e inizia'}
          </button>
        </form>
        {error && <p role="status" className="mt-3 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}
      </div>
    </div>
  );
}
