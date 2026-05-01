// supabase/functions/smtp-send/index.ts
// Sends an email via SMTP using the credentials of the chosen account.
// Called from the dashboard when a user clicks "Send".
//
// DEPLOY:
//   supabase functions deploy smtp-send

import { SmtpClient } from 'https://deno.land/x/smtp@v0.7.0/mod.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE')!,
);

interface Body {
  account_id: string;
  to: string[];
  subject: string;
  body: string;
  author_email?: string;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const payload = (await req.json()) as Body;

  const { data: acc, error } = await sb
    .from('mail_accounts')
    .select('*')
    .eq('id', payload.account_id)
    .single();
  if (error || !acc) return new Response('Account not found', { status: 404 });

  const client = new SmtpClient();
  await client.connectTLS({
    hostname: acc.smtp_host,
    port: acc.smtp_port,
    username: acc.username,
    password: acc.password_secret,
  });

  await client.send({
    from: acc.address,
    to: payload.to.join(', '),
    subject: payload.subject,
    content: payload.body,
  });
  await client.close();

  // Log to mails table as 'sent'
  await sb.from('mails').insert({
    account_id: acc.id,
    folder: 'sent',
    from_name: acc.owner_name,
    from_email: acc.address,
    to_emails: payload.to,
    subject: payload.subject,
    preview: payload.body.slice(0, 100),
    body: payload.body,
    received_at: new Date().toISOString(),
    read: true,
    author_email: payload.author_email,
  });

  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
