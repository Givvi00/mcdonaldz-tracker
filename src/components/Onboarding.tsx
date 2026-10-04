import { useRef, useState } from 'react';
import { useMcdonaldStore } from '@/store/mcdonaldStore';
import { FoodPattern } from '@/components/FoodPattern';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { Stamp } from '@/components/Stamp';
import { RegionSticker } from '@/components/RegionSticker';
import { ACHIEVEMENTS } from '@/services/achievements';
import { SignInForm } from '@/components/SignInForm';
import { GOOGLE_RETURN } from '@/services/account';
import { FoodIcon } from '@/components/FoodIcon';
import { levelInfo } from '@/utils/foodTheme';
import { Chip, Eyebrow } from '@/components/ui/primitives';
import { Icon } from '@/components/ui/Icon';

/** A restaurant card as it looks once visited, drawn for the guide (not a real, tappable one) */
function SampleCard() {
  return (
    <div className="w-64 rounded-2xl border border-mz-line bg-mz-surface p-4 text-left shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-mz-text">McDonald's Chieti</p>
          <p className="text-xs text-mz-muted">Chieti, Abruzzo</p>
          <div className="mt-2 flex gap-1.5">
            <Chip className="text-[11px]">
              <Icon name="calendar" size={12} stroke={2.4} /> Visitato oggi
            </Chip>
            <Chip className="text-[11px] text-mz-yellow">
              <Icon name="star" size={12} stroke={2.4} /> 4.5
            </Chip>
          </div>
        </div>
        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-mz-green text-white ring-2 ring-white">
          <Icon name="check" size={18} />
        </span>
      </div>
    </div>
  );
}

interface Slide {
  title: string;
  text: string;
  art: React.ReactNode;
}

/**
 * The guide to the app: on a first launch (before the browser asks for the position, which it explains), or again
 * from the Profile. A few slides over the red card background, swiped or stepped with the buttons; then signing in
 * (required: the app keeps everything in the account) and a username. When only signing in is missing (an install
 * from before accounts, or a session gone) it opens straight on that step.
 */
export function Onboarding() {
  const { onboarding, finishOnboarding, mcdonalds, user, renameUser, account, getVisitedCount } = useMcdonaldStore();
  const [index, setIndex] = useState(0);
  const [name, setName] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const touchX = useRef<number | null>(null);

  if (onboarding !== 'first' && onboarding !== 'again' && onboarding !== 'signin') return null;
  const openCount = mcdonalds.filter(m => m.opened).length;

  const slides: Slide[] = [
    {
      title: 'Benvenuto su McDonaldz',
      text: `Tutti i ${openCount} McDonald's d'Italia, da collezionare uno per uno.`,
      art: (
        <img
          src={`${import.meta.env.BASE_URL}icons/icon-192.png`}
          alt=""
          width={120}
          height={120}
          className="rounded-[28px] border-4 border-white/80 shadow-2xl"
        />
      ),
    },
    {
      title: 'Segna i Mc che visiti',
      text: 'Tocca un ristorante, vicino a te, nella lista o sulla mappa: diventa verde. Poi puoi votarlo e, se serve, cambiarne la data.',
      art: <SampleCard />,
    },
    {
      title: 'Se sei lì, vale di più',
      text: 'Segna la visita mentre sei al ristorante: il telefono controlla dove sei e la visita diventa verificata, con il sigillo blu. Alcuni timbri valgono solo così.',
      art: <VerifiedBadge size={110} />,
    },
    {
      title: 'Timbri, regioni e livelli',
      text: "Ogni visita ti fa salire di livello e riempie il passaporto di timbri. Completa una regione per la figurina d'oro, verificala tutta per quella di diamante.",
      art: (
        <div className="flex items-end gap-3">
          <div className="rounded-2xl bg-[#FBF4E2] p-2 shadow-lg">
            <Stamp def={ACHIEVEMENTS.FIRST_STAMP} state="got" size={64} />
          </div>
          <div className="w-20 -rotate-6 drop-shadow-lg">
            <RegionSticker summary={{ region: 'Abruzzo', total: 18, visited: 18, complete: true }} tier="gold" />
          </div>
          <div className="w-20 rotate-6 drop-shadow-lg">
            <RegionSticker summary={{ region: 'Molise', total: 4, visited: 4, complete: true }} tier="diamond" />
          </div>
        </div>
      ),
    },
  ];
  const accountStep = slides.length; // after the slides: signing in
  const last = slides.length + 1; // then the username
  // Back from Google in the middle of the guide: straight to signing in, where it finishes
  const first = onboarding === 'signin' || GOOGLE_RETURN ? accountStep : 0;
  const total = last + 1 - first;
  const current = Math.max(index, first);
  const shownName = name ?? user?.name ?? '';
  const signedIn = account && account.status !== 'signed-out' ? account.account : null;
  // Forward only once signed in, and with a username
  const blocked = (current === accountStep && !signedIn) || (current === last && (!shownName.trim() || saving));

  const go = (to: number) => setIndex(Math.max(first, Math.min(signedIn ? last : accountStep, to)));
  // Back on an account that already has a username (it has just arrived with the rest): nothing left to ask
  const afterSignIn = () => {
    if (useMcdonaldStore.getState().user?.name) {
      setIndex(0);
      setName(null);
      finishOnboarding();
    } else {
      setIndex(last);
    }
  };

  const finish = async () => {
    if (shownName.trim() && shownName.trim() !== (user?.name ?? '')) {
      setSaving(true);
      try {
        await renameUser(shownName);
      } catch (error) {
        // With an account the name must be free
        setNameError((error as Error).message);
        return;
      } finally {
        setSaving(false);
      }
    }
    setIndex(0);
    setName(null);
    setNameError(null);
    finishOnboarding();
  };

  return (
    <div
      role="dialog"
        aria-modal="true"
      aria-label="Guida a McDonaldz"
      className="fixed inset-0 z-[2900] flex flex-col overflow-hidden text-white"
      style={{ background: 'linear-gradient(to bottom right, #D42A1C, #A81C14)', paddingTop: 'var(--safe-top)', paddingBottom: 'var(--safe-bottom)' }}
      onTouchStart={e => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={e => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50 && !(dx < 0 && blocked)) go(current + (dx < 0 ? 1 : -1));
      }}
    >
      <FoodPattern opacity={0.15} />

      <div className="relative flex h-14 items-center justify-end px-4">
        {current < accountStep && (
          <button onClick={() => go(accountStep)} className="rounded-full bg-black/25 px-3.5 py-1.5 text-sm font-bold text-white active:scale-95">
            Salta
          </button>
        )}
      </div>

      <div key={current} className="relative mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-8 text-center animate-[toast-in_0.35s_ease-out]">
        {current < accountStep ? (
          <>
            <div className="flex min-h-[150px] items-center justify-center">{slides[current].art}</div>
            <h2 className="mt-8 font-display text-2xl font-bold">{slides[current].title}</h2>
            <p className="mt-3 text-base leading-relaxed text-white/90">{slides[current].text}</p>
          </>
        ) : current === accountStep ? (
          <>
            <img
              src={`${import.meta.env.BASE_URL}icons/icon-192.png`}
              alt=""
              width={88}
              height={88}
              className="rounded-[22px] border-4 border-white/80 shadow-2xl"
            />
            <h2 className="mt-6 font-display text-2xl font-bold">{onboarding === 'signin' ? 'Entra in McDonaldz' : 'Il tuo account'}</h2>
            {signedIn ? (
              <p className="mt-3 flex items-center gap-2 rounded-2xl bg-black/20 px-4 py-3 text-base text-white/90">
                <Icon name="check" size={18} className="flex-none" /> Sei dentro come <span className="font-semibold">{signedIn.email}</span>
              </p>
            ) : (
              <div className="mt-3 w-full">
                <SignInForm onSignedIn={afterSignIn} />
              </div>
            )}
          </>
        ) : (
          <>
            {signedIn && signedIn.hasPassword === false && (
              <Eyebrow className="mb-2 text-white/80">Passo 1 di 2</Eyebrow>
            )}
            <h2 className="font-display text-2xl font-bold">{onboarding === 'again' ? 'Il tuo username' : 'Come ti chiamiamo?'}</h2>
            <p className="mt-3 text-base text-white/90">Gli amici ti vedranno in classifica con questo nome. Potrai cambiarlo quando vuoi dal profilo.</p>
            <label htmlFor="onboarding-name" className="sr-only">
              Nome utente
            </label>
            <input
              id="onboarding-name"
              value={shownName}
              onChange={e => {
                setName(e.target.value);
                setNameError(null);
              }}
              maxLength={16}
              placeholder="Il tuo username"
              className="mt-5 w-full rounded-2xl border-2 border-white/40 bg-white px-4 py-3 text-center text-lg font-semibold text-gray-800 outline-none focus:border-mc-yellow"
            />
            {nameError && <p className="mt-3 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-red-700">{nameError}</p>}
            {shownName.trim() && (
              <div className="mt-5 flex w-full flex-col items-center gap-2">
                <Eyebrow className="text-white/70">Così ti vedono</Eyebrow>
                <div className="flex items-center gap-2.5 rounded-full bg-black/25 py-1.5 pl-1.5 pr-4">
                  <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-mz-yellow text-mz-on-yellow">
                    <FoodIcon name={levelInfo(getVisitedCount()).level.icon} size={18} />
                  </span>
                  <span className="flex flex-col text-left leading-tight">
                    <span className="truncate text-sm font-bold text-white">{shownName.trim()}</span>
                    <span className="text-xs text-white/70">Livello {levelInfo(getVisitedCount()).number}</span>
                  </span>
                </div>
              </div>
            )}
            {onboarding === 'first' && (
              <p className="mt-6 flex gap-2 rounded-2xl bg-black/20 px-4 py-3 text-sm leading-relaxed text-white/90">
                <Icon name="pin" size={18} className="mt-0.5 flex-none" />
                <span>Subito dopo il telefono ti chiederà la posizione: serve per mostrarti i Mc vicini e per verificare le visite. Resta sul tuo telefono.</span>
              </p>
            )}
          </>
        )}
      </div>

      <div className="relative mx-auto w-full max-w-md px-6 pb-6">
        <div className="mb-5 flex justify-center gap-2" aria-label={`Pagina ${current - first + 1} di ${total}`}>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-2 rounded-full transition-all ${i === current - first ? 'w-6 bg-mc-yellow' : 'w-2 bg-white/40'}`} />
          ))}
        </div>
        <div className="flex gap-3">
          {current > first && (
            <button onClick={() => go(current - 1)} className="flex-1 rounded-2xl border-2 border-white/60 bg-black/20 py-3.5 font-bold text-white active:scale-[0.98]">
              Indietro
            </button>
          )}
          {!(current === accountStep && !signedIn) && (
            <button
              onClick={() => (current < last ? go(current + 1) : void finish())}
              disabled={blocked}
              className="flex-[2] rounded-2xl bg-mz-yellow py-3.5 font-bold text-mz-on-yellow active:scale-[0.98] disabled:opacity-40"
              style={{ boxShadow: '0 6px 0 #B8860B' }}
            >
              {current < last ? 'Avanti' : onboarding === 'again' ? 'Fatto' : 'Inizia'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
