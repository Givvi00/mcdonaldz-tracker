import { useEffect, useRef, useState } from 'react';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { setPassword } from '@/services/account';
import { Eyebrow, PrimaryButton, SecondaryButton } from '@/components/ui/primitives';

/**
 * Your account in the Profile: the email you sign in with, your username (unique among everyone), an optional password
 * (to sign in without the code), signing out and deleting the account.
 */
export function AccountSection() {
  const { account, user, renameUser, signOut, deleteAccount, profileFocus, clearProfileFocus } = useMcdonaldStore();
  const [draft, setDraft] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<'signout' | 'delete' | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // Arrived from "Ciao! Come ti chiami?": bring the field into view and start typing
  useEffect(() => {
    if (profileFocus !== 'name') return;
    const t = setTimeout(() => {
      input.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input.current?.focus({ preventScroll: true });
      clearProfileFocus();
    }, 250);
    return () => clearTimeout(t);
  }, [profileFocus, clearProfileFocus]);

  const signedIn = account && account.status !== 'signed-out' ? account : null;
  const shown = draft ?? user?.name ?? '';
  const problem = nameError ?? (signedIn?.nameTaken ? `«${signedIn.nameTaken}» è già di un altro: scegline un altro` : null);

  const save = async () => {
    setSaving(true);
    try {
      await renameUser(shown);
      setDraft(null);
      setNameError(null);
    } catch (error) {
      setNameError((error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-[21px] font-semibold text-mz-text">Il tuo account</h2>
      <div className="flex flex-col gap-3.5 rounded-card border border-mz-line bg-mz-surface p-4">
        {signedIn && (
          <div className="flex flex-col gap-1">
            <Eyebrow className="text-mz-muted">Email</Eyebrow>
            <p className="truncate text-[15px] text-mz-text">{signedIn.account.email}</p>
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="username" className="text-xs font-bold uppercase tracking-[0.1em] text-mz-muted">
            Username
          </label>
          <form
            className="flex gap-2.5"
            onSubmit={e => {
              e.preventDefault();
              void save();
            }}
          >
            <input
              id="username"
              ref={input}
              value={shown}
              onChange={e => {
                setDraft(e.target.value);
                setNameError(null);
              }}
              maxLength={16}
              placeholder="Il tuo username"
              className="min-h-12 min-w-0 flex-1 rounded-btn border border-mz-line bg-mz-bg px-3.5 text-[16px] text-mz-text outline-none focus-visible:border-mz-yellow"
            />
            <SecondaryButton type="submit" size="md" disabled={draft === null || saving || !shown.trim()}>
              {saving ? '…' : 'Salva'}
            </SecondaryButton>
          </form>
          {problem && <p role="status" className="rounded-btn bg-mz-red/10 px-3 py-2 text-xs font-semibold text-mz-red-light">{problem}</p>}
        </div>
        {signedIn && <PasswordField />}
      </div>

      <SecondaryButton
        onClick={() => {
          setActionError(null);
          setConfirm('signout');
        }}
        disabled={leaving}
        className="w-full"
      >
        {leaving ? 'Un momento…' : 'Esci'}
      </SecondaryButton>
      <button
        onClick={() => {
          setActionError(null);
          setConfirm('delete');
        }}
        className="w-full py-2 text-center text-xs font-semibold text-mz-red-light underline"
      >
        Elimina account
      </button>
      {actionError && <p role="status" className="rounded-btn bg-mz-red/10 px-3 py-2 text-xs font-semibold text-mz-red-light">{actionError}</p>}

      {confirm === 'signout' && (
        <ConfirmSheet
          title="Uscire dall'account?"
          body="Per rientrare ti basteranno la tua email e la password."
          confirmLabel="Esci"
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            setConfirm(null);
            setLeaving(true);
            void signOut().catch(error => {
              setLeaving(false);
              setActionError((error as Error).message);
            });
          }}
        />
      )}
      {confirm === 'delete' && (
        <ConfirmSheet
          title="Eliminare l'account?"
          body="Perdi tutto, per sempre: visite, voti, timbri, regioni e username. Non si può annullare."
          confirmLabel="Elimina account"
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            setConfirm(null);
            void deleteAccount().catch(error => setActionError((error as Error).message));
          }}
        />
      )}
    </section>
  );
}

/** Optional: with a password you can sign in with email and password instead of waiting for the code */
function PasswordField() {
  const passwordChosen = useMcdonaldStore(state => state.passwordChosen);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  if (!open) {
    return (
      <div className="flex flex-col gap-1">
        <Eyebrow className="text-mz-muted">Password</Eyebrow>
        <button onClick={() => setOpen(true)} className="w-fit text-sm font-bold text-mz-red-light underline">
          Cambia password
        </button>
        {message?.ok && <p role="status" className="text-xs font-semibold text-mz-green">{message.text}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="new-password" className="text-xs font-bold uppercase tracking-[0.1em] text-mz-muted">
        Nuova password
      </label>
      <form
        className="flex gap-2.5"
        onSubmit={e => {
          e.preventDefault();
          setBusy(true);
          setMessage(null);
          setPassword(value)
            .then(() => {
              passwordChosen();
              setValue('');
              setOpen(false);
              setMessage({ ok: true, text: 'Password cambiata.' });
            })
            .catch(error => setMessage({ ok: false, text: (error as Error).message }))
            .finally(() => setBusy(false));
        }}
      >
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          value={value}
          onChange={e => setValue(e.target.value)}
          placeholder="Almeno 8 caratteri"
          className="min-h-12 min-w-0 flex-1 rounded-btn border border-mz-line bg-mz-bg px-3.5 text-[16px] text-mz-text outline-none focus-visible:border-mz-yellow"
        />
        <PrimaryButton type="submit" size="md" disabled={busy || value.length < 8}>
          {busy ? '…' : 'Salva'}
        </PrimaryButton>
      </form>
      {message && !message.ok && <p role="status" className="rounded-btn bg-mz-red/10 px-3 py-2 text-xs font-semibold text-mz-red-light">{message.text}</p>}
    </div>
  );
}
