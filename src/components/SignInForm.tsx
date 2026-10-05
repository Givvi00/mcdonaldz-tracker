import { useEffect, useRef, useState } from 'react';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { forgetInvite, pendingInvite } from '@/services/inviteLink';
import { Icon } from '@/components/ui/Icon';
import {
  GOOGLE_RETURN,
  acceptInvite,
  viewInvite,
  type InviteInfo,
  NotInvitedError,
  confirmCode,
  finishGoogle,
  googleEnabled,
  requestAccess,
  sendCode,
  showGoogleButton,
  signInWithGoogle,
  signInWithPassword,
} from '@/services/account';

const INPUT = 'h-14 rounded-2xl border-0 bg-white px-4 text-base font-semibold text-[#2A1D1B] outline-none focus-visible:ring-2 focus-visible:ring-mz-yellow';
const LABEL = 'text-sm font-bold text-white';
const BUTTON = 'rounded-2xl bg-mz-yellow px-4 py-3 text-base font-bold text-mz-on-yellow transition-transform active:scale-95 disabled:opacity-40';
const BUTTON_SHADOW = { boxShadow: '0 6px 0 #B8860B' };
const LINK = 'text-sm font-semibold text-white/80 underline';
const NOT_IN_WITH_GOOGLE = 'Questo account Google non è ancora dentro McDonaldz. Scrivi qui la tua email e chiedi di entrare.';

type Step =
  /** Opened from a friend's invite: your email, and you are in */
  | 'invite'
  /** Email and password (or Google): how you sign in */
  | 'password'
  /** Your email, for a code: the first time, or a forgotten password */
  | 'email'
  /** Back from Google: finishing */
  | 'google'
  /** The email has no account yet: your name, to ask to join */
  | 'request'
  /** Asked: waiting for the owner to accept, then an email says so */
  | 'waiting'
  /** The code was sent */
  | 'code';

/**
 * Signing in, on the red background of the guide: email and password (or Google). The code sent by email is only for
 * the first time and for a forgotten password; after it the app asks for a password (PasswordGate). An email with no account can
 * ask to join: the owner accepts from their email, and an email tells the person they are in (no code on the way). Each step says in its own words
 * what is happening and what comes next. Once in, the sync starts by itself.
 */
export function SignInForm({ onSignedIn }: { onSignedIn?: () => void }) {
  const { accountSignedIn } = useMcdonaldStore();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [passwordShown, setPasswordShown] = useState(false);
  const [google, setGoogle] = useState(false);
  /** Google's own button could not load: our button, which leaves for Google and comes back */
  const [googleRedirect, setGoogleRedirect] = useState(false);
  const googleBox = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<Step>(GOOGLE_RETURN ? 'google' : pendingInvite() ? 'invite' : 'password');
  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shownEmail = email.trim();

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void googleEnabled().then(setGoogle);
  }, []);

  // Google's button, drawn by Google in its box (again whenever the sign-in step comes back)
  useEffect(() => {
    if (!google || step !== 'password' || !googleBox.current) return;
    showGoogleButton(
      googleBox.current,
      signed =>
        void run(async () => {
          await accountSignedIn(signed);
          onSignedIn?.();
        }),
      e => {
        if (e instanceof NotInvitedError && e.email) {
          // Google already told us the email: straight to asking to join
          setEmail(e.email);
          setStep('request');
        } else if (e instanceof NotInvitedError) {
          setStep('email');
          setError(NOT_IN_WITH_GOOGLE);
        } else setError(e.message);
      },
    ).catch(() => setGoogleRedirect(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [google, step]);

  // Who sent the invite; one that can no longer be used is forgotten, and signing in goes on as usual
  useEffect(() => {
    const link = pendingInvite();
    if (step !== 'invite' || !link) return;
    viewInvite(link.id, link.token)
      .then(info => {
        if (info.status === 'open') return setInvite(info);
        forgetInvite();
        setStep('password');
        setError(
          info.status === 'used'
            ? "L'invito che hai aperto è già stato usato: entra con il tuo account o chiedine uno nuovo."
            : "L'invito che hai aperto è scaduto: chiedine uno nuovo a chi te l'ha mandato.",
        );
      })
      .catch(e => {
        forgetInvite();
        setStep('password');
        setError((e as Error).message);
      });
    // once, when the guide reaches signing in
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const joinWithInvite = async () => {
    const link = pendingInvite();
    if (!link) return setStep('password');
    const result = await acceptInvite(link.id, link.token, email);
    if (result === 'exists') {
      // Already in: the invite stays unused, signing in is enough
      forgetInvite();
      setStep('password');
      setError('Hai già un account con questa email: entra con la tua password, o ricevi un codice.');
      return;
    }
    forgetInvite();
    setStep('code');
  };

  // Opened again by Google: finish there, or say why not
  useEffect(() => {
    if (step !== 'google') return;
    finishGoogle()
      .then(async signed => {
        await accountSignedIn(signed);
        onSignedIn?.();
      })
      .catch(e => {
        setStep('email');
        setError(e instanceof NotInvitedError ? NOT_IN_WITH_GOOGLE : (e as Error).message);
      });
    // once, on the way back
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const restart = () => {
    setStep('email');
    setCode('');
    setError(null);
  };

  const sendTheCode = async () => {
    try {
      await sendCode(email);
      setStep('code');
    } catch (e) {
      if (!(e instanceof NotInvitedError)) throw e;
      setStep('request');
    }
  };

  const codeForm = (
    <form
      className="flex gap-2"
      onSubmit={e => {
        e.preventDefault();
        void run(async () => {
          const signed = await confirmCode(email, code);
          await accountSignedIn(signed);
          onSignedIn?.();
        });
      }}
    >
      <input
        inputMode="numeric"
        autoComplete="one-time-code"
        required
        value={code}
        onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
        placeholder="Codice"
        className={`${INPUT} min-w-0 flex-1 text-center tracking-[0.3em]`}
      />
      <button type="submit" disabled={busy || code.length < 6} className={BUTTON} style={BUTTON_SHADOW}>
        {busy ? '…' : 'Entra'}
      </button>
    </form>
  );

  return (
    <div className="w-full">
      {step === 'invite' && (
        <>
          {invite ? (
            <>
              <p className="mb-1 flex items-center gap-2 text-lg font-bold">
                <Icon name="users" size={20} /> {invite.inviter ?? 'Un amico'} ti ha invitato!
              </p>
              <p className="mb-5 text-base leading-relaxed text-white/90">
                Scrivi la tua email: ti mandiamo un codice e sei dentro. Poi sceglierai una password per le prossime volte.
              </p>
              <form
                className="flex gap-2"
                onSubmit={e => {
                  e.preventDefault();
                  void run(joinWithInvite);
                }}
              >
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="La tua email"
                  className={`${INPUT} min-w-0 flex-1`}
                />
                <button type="submit" disabled={busy || !email.includes('@')} className={BUTTON} style={BUTTON_SHADOW}>
                  {busy ? '…' : 'Entra'}
                </button>
              </form>
              <button type="button" onClick={() => setStep('password')} className={`${LINK} mt-4`}>
                Ho già un account
              </button>
            </>
          ) : (
            !error && <p className="py-6 text-base font-semibold text-white/90">Apro l'invito…</p>
          )}
        </>
      )}

      {step === 'google' && <p className="py-6 text-base font-semibold text-white/90">Sto entrando con Google…</p>}

      {step === 'password' && (
        <>
          {google && (
            <>
              {!googleRedirect && <div ref={googleBox} className="flex min-h-[44px] w-full justify-center" />}
              {googleRedirect && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(signInWithGoogle)}
                  className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-white text-base font-bold text-[#2A1D1B] transition-transform active:scale-95 disabled:opacity-60"
                >
                  <GoogleLogo />
                  Accedi con Google
                </button>
              )}
              <div className="my-5 flex items-center gap-3 text-sm text-white/70">
                <span className="h-px flex-1 bg-white/30" />
                oppure
                <span className="h-px flex-1 bg-white/30" />
              </div>
            </>
          )}
          <form
            className="space-y-3"
            onSubmit={e => {
              e.preventDefault();
              void run(async () => {
                const signed = await signInWithPassword(email, password);
                await accountSignedIn(signed);
                onSignedIn?.();
              });
            }}
          >
            <div className="flex flex-col gap-2">
              <label htmlFor="signin-email" className={LABEL}>
                Email
              </label>
              <input
                id="signin-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="nome@email.it"
                className={`${INPUT} w-full`}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="signin-password" className={LABEL}>
                Password
              </label>
              <div className="relative flex">
                <input
                  id="signin-password"
                  type={passwordShown ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="La tua password"
                  className={`${INPUT} w-full pr-14`}
                />
                <button
                  type="button"
                  onClick={() => setPasswordShown(s => !s)}
                  aria-label={passwordShown ? 'Nascondi la password' : 'Mostra la password'}
                  className="absolute right-1 top-1 flex h-12 w-12 items-center justify-center text-[#6A5750]"
                >
                  <Icon name="eye" size={22} />
                </button>
              </div>
            </div>
            <button type="submit" disabled={busy || !email.includes('@') || !password} className={`${BUTTON} w-full`} style={BUTTON_SHADOW}>
              {busy ? '…' : 'Entra'}
            </button>
          </form>
          <button type="button" onClick={restart} className={`${LINK} mt-5`}>
            Prima volta o password dimenticata? Ricevi un codice
          </button>
          <p className="mt-5 text-xs leading-snug text-white/70">La tua posizione non viene mai mostrata né agli amici né a nessun altro.</p>
        </>
      )}

      {step === 'email' && (
        <>
          <p className="mb-5 text-base leading-relaxed text-white/90">
            Scrivi la tua email: ti mandiamo un codice per entrare. Poi sceglierai una password per le prossime volte.
          </p>
          <form
            className="flex gap-2"
            onSubmit={e => {
              e.preventDefault();
              void run(sendTheCode);
            }}
          >
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="La tua email"
              className={`${INPUT} min-w-0 flex-1`}
            />
            <button type="submit" disabled={busy || !email.includes('@')} className={BUTTON} style={BUTTON_SHADOW}>
              {busy ? '…' : 'Avanti'}
            </button>
          </form>
          <button type="button" onClick={() => setStep('password')} className={`${LINK} mt-4`}>
            Ho già una password
          </button>
        </>
      )}

      {step === 'request' && (
        <>
          <p className="mb-1 text-base leading-relaxed text-white/90">
            <span className="font-semibold">{shownEmail}</span> non ha ancora un account.
          </p>
          <p className="mb-5 text-base leading-relaxed text-white/90">
            McDonaldz per ora è solo su invito: scrivi come ti chiami e chiedi di entrare.
          </p>
          <form
            className="space-y-3"
            onSubmit={e => {
              e.preventDefault();
              void run(async () => {
                const result = await requestAccess(email, name);
                if (result === 'busy') throw new Error('Troppe richieste in attesa: riprova più tardi.');
                // Accepted in the meantime: signing in is enough
                if (result === 'exists') {
                  setStep('password');
                  setError('Sei già dentro: entra con Google, oppure con la tua email.');
                } else setStep('waiting');
              });
            }}
          >
            <input
              autoComplete="name"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              maxLength={40}
              placeholder="Nome e cognome"
              className={`${INPUT} w-full`}
            />
            <button type="submit" disabled={busy || !name.trim()} className={`${BUTTON} w-full`} style={BUTTON_SHADOW}>
              {busy ? '…' : 'Chiedi di entrare'}
            </button>
          </form>
          <button type="button" onClick={restart} className={`${LINK} mt-4`}>
            Ho sbagliato email
          </button>
        </>
      )}

      {step === 'waiting' && (
        <>
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-500 text-white shadow-lg">
            <Icon name="check" size={26} />
          </div>
          <p className="text-lg font-bold">Richiesta inviata</p>
          <p className="mt-2 mb-5 text-base leading-relaxed text-white/90">
            Appena viene accettata ti arriva un'email a <span className="font-semibold">{shownEmail}</span>: a quel punto puoi chiudere
            questa pagina e tornare a entrare.
          </p>
          <button type="button" onClick={() => setStep('password')} className={`${BUTTON} w-full`} style={BUTTON_SHADOW}>
            Ho capito
          </button>
          <button type="button" onClick={restart} className={`${LINK} mt-4`}>
            Ho sbagliato email
          </button>
        </>
      )}

      {step === 'code' && (
        <>
          <p className="mb-5 text-base leading-relaxed text-white/90">
            Ti abbiamo mandato un codice a <span className="font-semibold">{shownEmail}</span>. Scrivilo qui (se non lo trovi, guarda nello
            spam).
          </p>
          {codeForm}
          <button type="button" onClick={restart} className={`${LINK} mt-4`}>
            Cambia email o chiedi un codice nuovo
          </button>
        </>
      )}

      {error && (
        <p role="status" className="mt-3 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/** Google's "G", in its four colours */
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
