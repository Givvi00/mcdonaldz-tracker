// The owner's answer to a request to join (from the link in the email, opened in the app: see AccessReview.tsx).
// The secret in the link is the only key: checked against its hash, valid for that request only, and only while open.
//
// POST { id, token, action: 'view' | 'approve' | 'reject' }
//   view    → { email, name, status, createdAt }
//   approve → creates the account and emails the person that they are in → { status: 'approved', notified }
//   reject  → { status: 'rejected' }
// Secrets: RESEND_API_KEY, APP_URL
import { CORS, adminClient, env, escapeHtml, json, sha256 } from '../_shared/common.ts';
import { isExpired } from '../_shared/access-rules.ts';

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  let body: { id?: unknown; token?: unknown; action?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'body' }, 400);
  }
  const { id, token, action } = body;
  if (typeof id !== 'string' || typeof token !== 'string' || !['view', 'approve', 'reject'].includes(action as string)) {
    return json({ error: 'body' }, 400);
  }

  const admin = adminClient();
  const { data: request } = await admin
    .from('access_requests')
    .select('id, email, name, status, created_at, token_hash')
    .eq('id', id)
    .maybeSingle();
  // The same answer for a wrong id and a wrong secret: nothing to learn by trying
  if (!request || request.token_hash !== (await sha256(token))) return json({ error: 'not-found' }, 404);

  // An open request left for more than two weeks is closed: its link no longer works (same answer as a wrong link)
  if (request.status === 'pending' && isExpired(request.created_at, Date.now())) {
    await admin.from('access_requests').update({ status: 'rejected', decided_at: new Date().toISOString() }).eq('id', id);
    return json({ error: 'not-found' }, 404);
  }

  const summary = { email: request.email, name: request.name, status: request.status, createdAt: request.created_at };
  if (action === 'view' || request.status !== 'pending') return json(summary);

  if (action === 'reject') {
    await admin.from('access_requests').update({ status: 'rejected', decided_at: new Date().toISOString() }).eq('id', id);
    return json({ ...summary, status: 'rejected' });
  }

  // Approve: the account (confirmed), then an email saying they are in: no code, they sign in as usual (Google, or the
  // code from "Prima volta" which they ask for themselves)
  const { error: createError } = await admin.auth.admin.createUser({ email: request.email, email_confirm: true });
  if (createError && !/already|registered|exists/i.test(createError.message)) {
    console.error('createUser', createError.message);
    return json({ error: 'server' }, 500);
  }
  await admin.from('access_requests').update({ status: 'approved', decided_at: new Date().toISOString() }).eq('id', id);
  const notified = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'McDonaldz <onboarding@resend.dev>',
      to: [request.email],
      subject: 'Sei dentro McDonaldz!',
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:420px">
          <h2 style="margin:0 0 8px">🍔 Sei dentro!</h2>
          <p style="margin:0 0 20px">${request.name ? `Ciao ${escapeHtml(request.name)}, la` : 'La'} tua richiesta è stata accettata. Apri McDonaldz ed entra con Google, oppure con questa email (prima volta: "Ricevi un codice").</p>
          <a href="${env('APP_URL')}" style="display:inline-block;background:#DA291C;color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:12px">Apri McDonaldz</a>
        </div>`,
    }),
  })
    .then(async r => {
      if (!r.ok) console.error('resend', r.status, await r.text());
      return r.ok;
    })
    .catch(() => false);
  // The account is there anyway: if the email did not leave, the owner lets the person know
  return json({ ...summary, status: 'approved', notified });
});
