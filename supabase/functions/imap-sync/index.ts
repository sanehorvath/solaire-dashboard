// supabase/functions/imap-sync/index.ts
// Fetch new IMAP mails for all connected accounts and insert into the `mails` table.
// Trigger: cron every 2-5 minutes via Supabase Scheduled Functions, OR call manually.
//
// DEPLOY:
//   supabase functions deploy imap-sync --no-verify-jwt
//   supabase secrets set SUPABASE_URL=https://ympdqinyeeaxibkeplbm.supabase.co
//   supabase secrets set SUPABASE_SERVICE_ROLE=<your_service_role_key>
//
// SCHEDULE (every 5 min):
//   supabase functions schedule imap-sync --cron "*/5 * * * *"

import { ImapFlow } from 'npm:imapflow@1.0.150';
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE')!,
);

interface Account {
  id: string;
  address: string;
  imap_host: string;
  imap_port: number;
  imap_ssl: boolean;
  username: string;
  password_secret: string;
}

async function syncAccount(acc: Account) {
  const client = new ImapFlow({
    host: acc.imap_host,
    port: acc.imap_port,
    secure: acc.imap_ssl,
    auth: { user: acc.username, pass: acc.password_secret },
    logger: false,
  });
  await client.connect();
  const lock = await client.getMailboxLock('INBOX');
  try {
    // Fetch the last 50 messages (or filter by UNSEEN)
    const messages: any[] = [];
    for await (const msg of client.fetch({ seen: false }, { envelope: true, source: true, uid: true })) {
      messages.push(msg);
    }
    for (const m of messages) {
      const uid = String(m.uid);
      // dedup
      const { data: exist } = await sb
        .from('mails')
        .select('id')
        .eq('account_id', acc.id)
        .eq('imap_uid', uid)
        .limit(1);
      if (exist && exist.length > 0) continue;

      const env = m.envelope;
      await sb.from('mails').insert({
        account_id: acc.id,
        imap_uid: uid,
        thread_id: env?.messageId || uid,
        folder: 'inbox',
        from_name: env?.from?.[0]?.name || '',
        from_email: env?.from?.[0]?.address || '',
        to_emails: (env?.to || []).map((t: any) => t.address),
        subject: env?.subject || '(sans objet)',
        preview: '',
        body: m.source ? new TextDecoder().decode(m.source).slice(0, 5000) : '',
        received_at: env?.date || new Date().toISOString(),
        read: false,
        starred: false,
        has_attachments: false,
      });
    }
  } finally {
    lock.release();
    await client.logout();
  }
}

Deno.serve(async () => {
  const { data: accounts, error } = await sb
    .from('mail_accounts')
    .select('id, address, imap_host, imap_port, imap_ssl, username, password_secret')
    .eq('connected', true)
    .not('password_secret', 'is', null);

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 });

  const results: any[] = [];
  for (const acc of accounts || []) {
    try {
      await syncAccount(acc as Account);
      results.push({ account: (acc as Account).address, status: 'ok' });
    } catch (e) {
      results.push({ account: (acc as Account).address, status: 'error', error: String(e) });
    }
  }
  return new Response(JSON.stringify({ ok: true, results }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
