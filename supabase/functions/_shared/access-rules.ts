// Rules against abuse of the "ask to join" flow. Pure functions (no Deno, no database): the server functions feed them
// the rows they read, and scripts/test-access-rules.ts checks them.

/** More open requests than this and nobody else can ask until the owner looks at them */
export const MAX_PENDING = 20;
/** At most this many new requests in a day, whoever asks: the owner never gets a flood of emails */
export const MAX_PER_DAY = 30;
/** A person who asked (or was refused) in the last day does not make a new request: no new email either */
export const COOLDOWN_HOURS = 24;
/** An open request older than this is closed: its link stops working */
export const EXPIRE_DAYS = 14;

const HOUR = 3600_000;
const DAY = 24 * HOUR;

export interface RequestRow {
  email: string;
  status: string;
  created_at: string;
}

export type Decision = 'ok' | 'pending' | 'busy';

/** What to do with a new request, given the open requests and those made in the last day */
export function decideRequest(email: string, rows: RequestRow[], now: number): Decision {
  const mine = rows.filter(r => r.email.toLowerCase() === email.toLowerCase());
  if (mine.some(r => r.status === 'pending')) return 'pending';
  if (mine.some(r => now - Date.parse(r.created_at) < COOLDOWN_HOURS * HOUR)) return 'pending';
  if (rows.filter(r => r.status === 'pending').length >= MAX_PENDING) return 'busy';
  if (rows.filter(r => now - Date.parse(r.created_at) < DAY).length >= MAX_PER_DAY) return 'busy';
  return 'ok';
}

/** Invite links not used yet (and not expired) that one person can have at once */
export const MAX_OPEN_INVITES = 10;
/** Invite links one person can create in a day: each used link creates an account and sends a code */
export const MAX_INVITES_PER_DAY = 10;

/** Whether a person may create another invite link, given their open links and those created in the last day */
export function inviteAllowed(openCount: number, createdToday: number): boolean {
  return openCount < MAX_OPEN_INVITES && createdToday < MAX_INVITES_PER_DAY;
}

/** True when an open request is too old for its link to still work */
export function isExpired(createdAt: string, now: number): boolean {
  return now - Date.parse(createdAt) > EXPIRE_DAYS * DAY;
}

/** ISO time before which an open request counts as expired */
export function expiryCutoff(now: number): string {
  return new Date(now - EXPIRE_DAYS * DAY).toISOString();
}

/** ISO time of the start of the last-day window */
export function dayCutoff(now: number): string {
  return new Date(now - DAY).toISOString();
}

/** Control characters and the Unicode line and paragraph separators (written by code, not typed) */
const CONTROL = new RegExp('[\\x00-\\x1f\\x7f' + String.fromCharCode(0x2028, 0x2029) + ']', 'g');

/** The name goes in the owner's email subject: no line breaks or control characters, a sensible length */
export function cleanName(name: string): string {
  return name.replace(CONTROL, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
}

/**
 * Best effort limit per caller (kept in the memory of one running instance, so it is not exact across instances):
 * stops a single script hammering the function. The real caps are the ones in decideRequest.
 */
export function makeLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string, now: number): boolean => {
    const recent = (hits.get(key) ?? []).filter(t => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    // keep the map from growing without end
    if (hits.size > 5000) for (const [k, v] of hits) if (v.every(t => now - t >= windowMs)) hits.delete(k);
    return true;
  };
}
