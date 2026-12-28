// Checks the rules against abuse of the "ask to join" flow (supabase/functions/_shared/access-rules.ts).
import assert from 'node:assert/strict';
import {
  COOLDOWN_HOURS,
  EXPIRE_DAYS,
  MAX_PENDING,
  MAX_PER_DAY,
  cleanName,
  dayCutoff,
  decideRequest,
  expiryCutoff,
  inviteAllowed,
  isExpired,
  makeLimiter,
  type RequestRow,
} from '../supabase/functions/_shared/access-rules';

const NOW = Date.parse('2026-12-20T12:00:00Z');
const ago = (hours: number) => new Date(NOW - hours * 3600_000).toISOString();
const row = (email: string, status: string, hoursAgo: number): RequestRow => ({ email, status, created_at: ago(hoursAgo) });

// A first request
assert.equal(decideRequest('a@x.it', [], NOW), 'ok');

// Already open: the same answer as before, no second email
assert.equal(decideRequest('a@x.it', [row('a@x.it', 'pending', 2)], NOW), 'pending');
assert.equal(decideRequest('A@X.IT', [row('a@x.it', 'pending', 2)], NOW), 'pending');

// Refused (or approved) within the last day: no new request, so no new email to the owner
assert.equal(decideRequest('a@x.it', [row('a@x.it', 'rejected', COOLDOWN_HOURS - 1)], NOW), 'pending');
// ... after a day it can ask again
assert.equal(decideRequest('a@x.it', [row('a@x.it', 'rejected', COOLDOWN_HOURS + 1)], NOW), 'ok');
// ... other people are not affected
assert.equal(decideRequest('b@x.it', [row('a@x.it', 'rejected', 1)], NOW), 'ok');

// Too many open at once
const open = Array.from({ length: MAX_PENDING }, (_, i) => row(`p${i}@x.it`, 'pending', 30 + i));
assert.equal(decideRequest('new@x.it', open, NOW), 'busy');
assert.equal(decideRequest('new@x.it', open.slice(1), NOW), 'ok');
// ... but an email already waiting keeps getting "pending"
assert.equal(decideRequest('p0@x.it', open, NOW), 'pending');

// Daily cap overall (requests already answered count too)
const day = Array.from({ length: MAX_PER_DAY }, (_, i) => row(`d${i}@x.it`, 'rejected', 1 + (i % 20)));
assert.equal(decideRequest('new@x.it', day, NOW), 'busy');
assert.equal(decideRequest('new@x.it', day.slice(1), NOW), 'ok');

// Links expire after two weeks
assert.equal(isExpired(ago(24 * EXPIRE_DAYS - 1), NOW), false);
assert.equal(isExpired(ago(24 * EXPIRE_DAYS + 1), NOW), true);
assert.equal(isExpired(ago(0), NOW), false);
assert.equal(expiryCutoff(NOW), '2026-12-06T12:00:00.000Z');
assert.equal(dayCutoff(NOW), '2026-12-19T12:00:00.000Z');

// The name goes in the email subject
assert.equal(cleanName('  Mario   Rossi '), 'Mario Rossi');
assert.equal(cleanName('Mario\r\nBcc: evil@x.it'), 'Mario Bcc: evil@x.it');
assert.equal(cleanName('a\u0000b' + String.fromCharCode(0x2028) + 'c'), 'a b c');
assert.equal(cleanName('x'.repeat(100)).length, 40);
assert.equal(cleanName('\n\t '), '');

// Limit per caller: 3 in a window, then no, then yes again once the window has passed; callers are separate
const allow = makeLimiter(3, 60_000);
assert.equal(allow('ip1', 0), true);
assert.equal(allow('ip1', 1000), true);
assert.equal(allow('ip1', 2000), true);
assert.equal(allow('ip1', 3000), false);
assert.equal(allow('ip2', 3000), true);
assert.equal(allow('ip1', 61_000), true);
for (let i = 0; i < 6000; i++) allow(`bulk${i}`, 100_000);
assert.equal(allow('ip1', 400_000), true);

// Invites: 10 open at once and 10 created a day
assert.equal(inviteAllowed(0, 0), true);
assert.equal(inviteAllowed(9, 9), true);
assert.equal(inviteAllowed(10, 0), false);
assert.equal(inviteAllowed(0, 10), false);
assert.equal(inviteAllowed(3, 12), false);

console.log('access rules: ok');
