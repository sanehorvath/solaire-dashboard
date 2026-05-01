// supabase/functions/whatsapp-webhook/index.ts
// Receives incoming WhatsApp messages from Meta Cloud API.
// Setup webhook URL in Meta App: https://<project>.supabase.co/functions/v1/whatsapp-webhook
//
// SECRETS NEEDED:
//   META_VERIFY_TOKEN  (string you choose, e.g. "solaire_wa_verify_2026")
//
// DEPLOY:
//   supabase functions deploy whatsapp-webhook --no-verify-jwt

import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE')!,
);

const VERIFY_TOKEN = Deno.env.get('META_VERIFY_TOKEN') || '';

Deno.serve(async (req) => {
  const url = new URL(req.url);

  // GET = Meta verification handshake
  if (req.method === 'GET') {
    const mode = url.searchParams.get('hub.mode');
    const token = url.searchParams.get('hub.verify_token');
    const challenge = url.searchParams.get('hub.challenge');
    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      return new Response(challenge, { status: 200 });
    }
    return new Response('Forbidden', { status: 403 });
  }

  // POST = incoming message event
  if (req.method === 'POST') {
    const body = await req.json();
    const entry = body.entry?.[0]?.changes?.[0]?.value;
    const messages = entry?.messages || [];
    const contacts = entry?.contacts || [];

    for (const msg of messages) {
      const from = msg.from; // sender phone
      const text = msg.text?.body || '[message non textuel]';
      const contactName = contacts.find((c: any) => c.wa_id === from)?.profile?.name || from;

      // Find or create conversation
      let convId: string;
      const { data: existConv } = await sb
        .from('wa_conversations')
        .select('id, unread, last_message_at')
        .eq('number', '+' + from)
        .limit(1);

      if (existConv && existConv.length > 0) {
        convId = existConv[0].id;
        await sb.from('wa_conversations').update({
          unread: (existConv[0].unread || 0) + 1,
          last_message_at: new Date().toISOString(),
          last_preview: text.slice(0, 100),
        }).eq('id', convId);
      } else {
        const initials = contactName.split(' ').map((s: string) => s[0]).join('').slice(0, 2).toUpperCase();
        const { data: newConv } = await sb.from('wa_conversations').insert({
          name: contactName,
          number: '+' + from,
          initials,
          unread: 1,
          last_preview: text.slice(0, 100),
          last_message_at: new Date().toISOString(),
        }).select('id').single();
        convId = newConv!.id;
      }

      await sb.from('wa_messages').insert({
        conv_id: convId,
        direction: 'in',
        text,
        sent_at: new Date().toISOString(),
        meta_message_id: msg.id,
      });
    }

    return new Response(JSON.stringify({ ok: true }));
  }

  return new Response('Method not allowed', { status: 405 });
});
