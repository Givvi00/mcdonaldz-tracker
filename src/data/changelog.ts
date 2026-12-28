// What is new in each version, as the people using the app read it: in the popup after an update and in the Profile.
// Newest first. Every update that changes something people can see gets a new version here (and the same number in
// package.json: scripts/test-changelog.ts checks it). Only what matters to them, in a few words: no technical details.
// Updates with only fixes under the hood keep the version and show nothing.

import type { IconName } from '@/components/ui/Icon';

export interface ChangelogEntry {
  version: string;
  /** YYYY-MM-DD */
  date: string;
  items: Array<{ icon: IconName; text: string }>;
}

export const CHANGELOG: readonly ChangelogEntry[] = [
  {
    version: '2.0',
    date: '2026-12-28',
    items: [
      {
        icon: 'sparkles',
        text: 'McDonaldz 2.0: tutta rifatta, più semplice da usare, in chiaro e in scuro. Dalla Home segni una visita con il pulsante giallo.',
      },
      {
        icon: 'star',
        text: 'Passaporto più ricco, con le nuove pagine Visite e Verificate. I timbri di regioni, geografia e tipi di locale ora vogliono le visite col sigillo blu (segnate mentre eri lì). Quelli che hai già restano tuoi.',
      },
      {
        icon: 'check',
        text: 'Dopo una visita il voto è facoltativo: se vuoi, tocca "Dai un voto". E se una festa dura troppo, tocca lo schermo per saltarla.',
      },
    ],
  },
  {
    version: '1.4',
    date: '2026-10-04',
    items: [
      {
        icon: 'users',
        text: 'Invita i tuoi amici: nella voce Amici premi "Invita un amico" e mandagli il link. Lo apre, scrive la sua email ed è dentro, in classifica con te.',
      },
    ],
  },
  {
    version: '1.3',
    date: '2026-10-04',
    items: [{ icon: 'key', text: 'Puoi entrare con il tuo account Google: un tocco e sei dentro, senza password.' }],
  },
  {
    version: '1.2',
    date: '2026-10-04',
    items: [
      {
        icon: 'lock',
        text: "Si entra con email e password. Se non l'hai ancora scelta, l'app te la chiede una volta. Il codice via email serve solo la prima volta o se dimentichi la password.",
      },
    ],
  },
  {
    version: '1.1',
    date: '2026-10-04',
    items: [
      {
        icon: 'refresh',
        text: "Contatore delle visite: se apri l'app in un Mc dove sei già stato, conta da solo un'altra visita (al massimo una ogni 4 ore). Lo vedi sulla card del ristorante e in Stats.",
      },
      { icon: 'lock', text: 'Nel profilo puoi scegliere una password: poi entri con email e password, senza aspettare il codice.' },
    ],
  },
  {
    version: '1.0',
    date: '2026-10-03',
    items: [
      { icon: 'home', text: 'Benvenuto in McDonaldz! Segna i Mc che visiti, sblocca timbri e completa le regioni.' },
      { icon: 'users', text: 'Nella voce Amici trovi la classifica con i tuoi amici.' },
    ],
  },
];

export const APP_VERSION = CHANGELOG[0].version;

const SEEN_KEY = 'mcdz-seen-version';

/** Compares "1.10" and "1.9" as numbers, part by part */
export function newerThan(a: string, b: string): boolean {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d > 0;
  }
  return false;
}

/**
 * The versions to tell about at this opening (newest first), or none: every version between the one you had and this one, however many were skipped.
 * A brand-new install hears nothing (the guide explains the app). Someone who already used the app before versions were
 * counted hears about the current one.
 */
export function unseenChanges(seen: string | null, alreadyUsing: boolean): ChangelogEntry[] {
  if (seen === null) return alreadyUsing ? CHANGELOG.slice(0, 1) : [];
  return CHANGELOG.filter(e => newerThan(e.version, seen));
}

export function readSeenVersion(): string | null {
  try {
    return localStorage.getItem(SEEN_KEY);
  } catch {
    return APP_VERSION; // storage unavailable: better not to show the popup at every opening
  }
}

export function markVersionSeen(): void {
  try {
    localStorage.setItem(SEEN_KEY, APP_VERSION);
  } catch {
    // nothing to remember
  }
}
