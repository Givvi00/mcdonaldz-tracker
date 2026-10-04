// Fake data for the ?demo preview (src/store/mcdonaldStore.ts, `demoMode`). Dev-only: reached only through a
// dynamic import() inside an `if (import.meta.env.DEV && demoMode)` branch, so the published build never includes
// this file (verified by grepping dist/ after a build — see the Lista/demo step commit message).
import bundled from '@shared/data/mcdonalds.json';
import type { McDonald, User, Visit } from '@shared/types';
import type { Account } from '@/services/account';
import type { Friend } from '@/services/friends';

const RAW = bundled as unknown as McDonald[];

function daysAgo(n: number): number {
  return Date.now() - n * 24 * 60 * 60 * 1000;
}

export const DEMO_USER: User = {
  id: 'demo-user',
  name: 'Prova',
  createdAt: daysAgo(90),
  totalVisits: 0,
  totalPoints: 0,
};

export const DEMO_ACCOUNT: Account = {
  id: 'demo-account',
  email: 'prova@esempio.it',
  hasPassword: true,
};

/** A fresh set of fake restaurants/visits, rebuilt every time the demo starts (nothing persists between reloads) */
export function bootDemo(): { user: User; mcdonalds: McDonald[]; visits: Visit[] } {
  const opened = RAW.filter(mc => mc.opened);

  // A few restaurants dressed up as newly added, so the "Nuovi" filter and the Home card have something to show
  const newIds = new Set(opened.slice(0, 4).map(mc => mc.id));
  const mcdonalds = RAW.map(mc => (newIds.has(mc.id) ? { ...mc, addedAt: new Date(daysAgo(5)).toISOString().slice(0, 10) } : mc));

  // ~40 visits spread out in time, a few verified and rated, landing the demo account a few levels in
  const picks = opened.slice(60, 100);
  const visits: Visit[] = picks.map((mc, i) => {
    const verified = i % 5 === 0;
    const visitedAt = daysAgo(120 - i * 2);
    return {
      id: `demo-visit-${mc.id}`,
      mcdonaldId: mc.id,
      visitedAt,
      verified,
      verifiedAt: verified ? visitedAt : undefined,
      rating: i % 3 === 0 ? { staff: 4, speed: 4, cleanliness: 5, outdoorSpace: 4 } : undefined,
      checkins: i % 7 === 0 ? [daysAgo(10)] : undefined,
    };
  });

  return { user: DEMO_USER, mcdonalds, visits };
}

/**
 * A small fake leaderboard. Friends.tsx tags the row whose userId matches the signed-in account as "TU"
 * (src/pages/Friends.tsx: `me = f.userId === myId`) — the real board includes your own row the same way, so this
 * one does too, with numbers roughly matching bootDemo()'s 40 visits / 8 verified / livello 4.
 */
export const DEMO_FRIENDS: Friend[] = [
  {
    userId: DEMO_ACCOUNT.id,
    name: DEMO_USER.name!,
    updatedAt: new Date().toISOString(),
    visited: 40,
    visits_total: 46,
    verified: 8,
    level: 4,
    regions: {},
    stamps: [],
    last_visit: { name: 'McDonald\'s Bologna CAAB', city: 'Bologna', at: daysAgo(42) },
  },
  {
    userId: 'demo-friend-1',
    name: 'Marco',
    updatedAt: new Date().toISOString(),
    visited: 120,
    visits_total: 140,
    verified: 90,
    level: 7,
    regions: {},
    stamps: [],
    last_visit: { name: "McDonald's Bergamo", city: 'Bergamo', at: daysAgo(2) },
  },
  {
    userId: 'demo-friend-2',
    name: 'Giulia',
    updatedAt: new Date().toISOString(),
    visited: 60,
    visits_total: 65,
    verified: 30,
    level: 5,
    regions: {},
    stamps: [],
    last_visit: { name: "McDonald's Rimini", city: 'Rimini', at: daysAgo(9) },
  },
  {
    userId: 'demo-friend-3',
    name: 'Luca',
    updatedAt: new Date().toISOString(),
    visited: 8,
    visits_total: 8,
    verified: 2,
    level: 1,
    regions: {},
    stamps: [],
    last_visit: null,
  },
];
