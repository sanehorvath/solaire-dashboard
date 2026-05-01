// supabase/functions/whatsapp-send/index.ts
// Send a WhatsApp message via Meta Cloud API on behalf of the configured business number.
//
// SECRETS NEEDED:
//   META_PHONE_ID        (your WhatsApp phone number ID from Meta)
//   META_ACCESS_TOKEN    (permanent access token from Meta Business)
//
// DEPLOY:
//   supabase functions deploy whatsapp-send

import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE')!,
);

const PHONE_ID = Deno.env.get('META_PHONE_ID')!;
const TOKEN    = Deno.env.get('META_ACCESS_TOKEN')!;

interface Body {
  conv_id: string;
  text: string;
  author_email?: string;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const payload = (await req.json()) as Body;

  const { data: conv, error } = await sb
    .from('wa_conversations')
    .select('id, number')
    .eq('id', payload.conv_id)
    .single();
  if (error || !conv) return new Response('Conversation not found', { status: 404 });

  // Strip + and spaces from number
  const to = conv.number.replace(/\D/g, '');

  const res = await fetch(`https://graph.facebook.com/v18.0/${PHONE_ID}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to,
      type: 'text',
      text: { body: payload.text },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    return new Response(JSON.stringify({ error: err }), { status: res.status });
  }
  const data = await res.json();
  const metaMsgId = data.messages?.[0]?.id;

  await sb.from('wa_messages').insert({
    conv_id: conv.id,
    direction: 'out',
    text: payload.text,
    sent_at: new Date().toISOString(),
    author_email: payload.author_email,
    meta_message_id: metaMsgId,
  });

  await sb.from('wa_conversations').update({
    last_message_at: new Date().toISOString(),
    last_preview: payload.text.slice(0, 100),
    unread: 0,
  }).eq('id', conv.id);

  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
