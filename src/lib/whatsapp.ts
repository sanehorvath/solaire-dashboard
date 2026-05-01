/* WhatsApp data layer (mock for demo, ready to wire to real API).
   In production, replace storage with calls to WhatsApp Business API:
   - Receive: webhook → POST /api/whatsapp/incoming → push to a queue + DB
   - Send: POST graph.facebook.com/v17.0/<PHONE_ID>/messages
   - Auth: Meta App + Permanent Access Token
   - Or use Twilio / 360dialog as a wrapper (simpler onboarding)
*/

export type ContactKind = 'client' | 'supplier';

export interface WaConversation {
  id: string;
  name: string;
  number: string;        // +66...
  initials: string;
  lastMessageAt: string; // ISO
  unread: number;
  lastPreview: string;
  /** Id of the linked CRM contact (Client or Supplier). */
  linkedContactId?: string;
  linkedContactKind?: ContactKind;
}

export type AutomationTrigger = 'contains' | 'starts_with' | 'exact' | 'first_message';

export interface WaAutomation {
  id: string;
  name: string;
  enabled: boolean;
  trigger: AutomationTrigger;
  pattern: string;            // ignored when trigger='first_message'
  caseSensitive: boolean;
  response: string;
  delaySec: number;
  createdAt: string;
  triggeredCount: number;
}

export interface WaMessage {
  id: string;
  convId: string;
  direction: 'in' | 'out';
  text: string;
  sentAt: string;        // ISO
  authorEmail?: string;  // for 'out' messages — who replied
}

export interface WaSettings {
  connectedNumber: string | null;
  connectedAt: string | null;
}

const KEYS = {
  conv: 'solaire_wa_conversations',
  msg:  'solaire_wa_messages',
  set:  'solaire_wa_settings',
  auto: 'solaire_wa_automations',
};

const SEED_CONVS: WaConversation[] = [
  { id: 'wa1', name: 'Paul Ashburn — HLB Thailand',     number: '+66 81 499 5707',  initials: 'PA', lastMessageAt: '2025-04-22T11:32:00', unread: 2, lastPreview: 'Confirmons pour mardi 14h, voulez-vous que…' },
  { id: 'wa2', name: 'Sittidej — B.T. Spaceship',       number: '+66 82 229 4646',  initials: 'SS', lastMessageAt: '2025-04-21T09:14:00', unread: 0, lastPreview: 'OK, devis ajusté envoyé sur ton mail.' },
  { id: 'wa3', name: 'Antoine Marchal (Candidat)',      number: '+66 89 123 4567',  initials: 'AM', lastMessageAt: '2025-04-20T18:42:00', unread: 1, lastPreview: 'Disponible jeudi en visio à 11h ?' },
  { id: 'wa4', name: 'Lewis — Un Hour',                 number: '+44 7402 262171',  initials: 'LH', lastMessageAt: '2025-04-19T15:00:00', unread: 0, lastPreview: 'Cool, on se cale au workshop alors.' },
];

const SEED_MSGS: WaMessage[] = [
  // wa1
  { id: 'm1',  convId: 'wa1', direction: 'in',  text: 'Bonjour, on confirme la réunion BOI pour mardi ?',                     sentAt: '2025-04-22T10:58:00' },
  { id: 'm2',  convId: 'wa1', direction: 'out', text: 'Oui, on est OK pour 14h dans vos bureaux.',                            sentAt: '2025-04-22T11:02:00', authorEmail: 'clement@solaire.com' },
  { id: 'm3',  convId: 'wa1', direction: 'in',  text: 'Confirmons pour mardi 14h, voulez-vous que je prépare la salle de réunion principale ou la petite ?', sentAt: '2025-04-22T11:32:00' },
  { id: 'm4',  convId: 'wa1', direction: 'in',  text: 'On aura un projecteur, donc dites-moi.',                               sentAt: '2025-04-22T11:33:00' },

  // wa2
  { id: 'm5',  convId: 'wa2', direction: 'in',  text: 'Sane, on a finalisé le devis avec packaging premium.',                 sentAt: '2025-04-21T08:50:00' },
  { id: 'm6',  convId: 'wa2', direction: 'out', text: 'Top. Tu peux me l\'envoyer en PDF ?',                                   sentAt: '2025-04-21T08:55:00', authorEmail: 'sane@solaire.com' },
  { id: 'm7',  convId: 'wa2', direction: 'in',  text: 'Envoyé sur ton email il y a 5 min.',                                   sentAt: '2025-04-21T09:00:00' },
  { id: 'm8',  convId: 'wa2', direction: 'out', text: 'Reçu, je regarde et reviens vers toi avant la fin de la semaine.',     sentAt: '2025-04-21T09:08:00', authorEmail: 'sane@solaire.com' },
  { id: 'm9',  convId: 'wa2', direction: 'in',  text: 'OK, devis ajusté envoyé sur ton mail.',                                sentAt: '2025-04-21T09:14:00' },

  // wa3
  { id: 'm10', convId: 'wa3', direction: 'in',  text: 'Bonjour, je viens de soumettre ma candidature.',                       sentAt: '2025-04-20T17:20:00' },
  { id: 'm11', convId: 'wa3', direction: 'out', text: 'Bonjour Antoine, profil intéressant. On peut prévoir un échange ?',    sentAt: '2025-04-20T18:10:00', authorEmail: 'matheo@solaire.com' },
  { id: 'm12', convId: 'wa3', direction: 'in',  text: 'Disponible jeudi en visio à 11h ?',                                    sentAt: '2025-04-20T18:42:00' },

  // wa4
  { id: 'm13', convId: 'wa4', direction: 'in',  text: 'Hugo, j\'aimerais qu\'on cale un workshop chez Un Hour.',                sentAt: '2025-04-19T14:30:00' },
  { id: 'm14', convId: 'wa4', direction: 'out', text: 'Avec plaisir. Je te propose deux dates par mail.',                     sentAt: '2025-04-19T14:50:00', authorEmail: 'hugo@solaire.com' },
  { id: 'm15', convId: 'wa4', direction: 'in',  text: 'Cool, on se cale au workshop alors.',                                  sentAt: '2025-04-19T15:00:00' },
];

const SEED_SETTINGS: WaSettings = { connectedNumber: null, connectedAt: null };

const SEED_AUTOMATIONS: WaAutomation[] = [
  {
    id: 'auto1',
    name: 'Accusé de réception (1er contact)',
    enabled: true,
    trigger: 'first_message',
    pattern: '',
    caseSensitive: false,
    response: "Bonjour, merci pour votre message. L'équipe Solaire revient vers vous sous 24h ouvrées.",
    delaySec: 0,
    createdAt: '2025-04-15',
    triggeredCount: 12,
  },
  {
    id: 'auto2',
    name: 'Demande de devis',
    enabled: true,
    trigger: 'contains',
    pattern: 'devis',
    caseSensitive: false,
    response: "Pour un devis, merci de nous transmettre : 1) le nombre d'unités souhaité, 2) le délai cible, 3) l'adresse de livraison. Notre équipe vous répond sous 24h.",
    delaySec: 30,
    createdAt: '2025-04-16',
    triggeredCount: 5,
  },
  {
    id: 'auto3',
    name: 'Hors heures de bureau',
    enabled: false,
    trigger: 'first_message',
    pattern: '',
    caseSensitive: false,
    response: "Bonjour, nos bureaux sont ouverts 9h-18h (GMT+7). Nous vous répondrons dès demain matin.",
    delaySec: 0,
    createdAt: '2025-04-12',
    triggeredCount: 0,
  },
];

export function loadConvs(): WaConversation[] {
  try { const raw = localStorage.getItem(KEYS.conv); if (raw) return JSON.parse(raw); } catch {}
  return SEED_CONVS;
}
export function saveConvs(list: WaConversation[]) { localStorage.setItem(KEYS.conv, JSON.stringify(list)); }

export function loadMsgs(): WaMessage[] {
  try { const raw = localStorage.getItem(KEYS.msg); if (raw) return JSON.parse(raw); } catch {}
  return SEED_MSGS;
}
export function saveMsgs(list: WaMessage[]) { localStorage.setItem(KEYS.msg, JSON.stringify(list)); }

export function loadSettings(): WaSettings {
  try { const raw = localStorage.getItem(KEYS.set); if (raw) return JSON.parse(raw); } catch {}
  return SEED_SETTINGS;
}
export function saveSettings(s: WaSettings) { localStorage.setItem(KEYS.set, JSON.stringify(s)); }

export function loadAutomations(): WaAutomation[] {
  try { const raw = localStorage.getItem(KEYS.auto); if (raw) return JSON.parse(raw); } catch {}
  return SEED_AUTOMATIONS;
}
export function saveAutomations(list: WaAutomation[]) { localStorage.setItem(KEYS.auto, JSON.stringify(list)); }

/* ─────────── Phone normalization & matching ─────────── */
export function normalizePhone(p: string): string {
  if (!p) return '';
  const trimmed = p.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  return hasPlus ? '+' + digits : digits;
}

export function findConvByPhone(phone: string, convs: WaConversation[]): WaConversation | undefined {
  const norm = normalizePhone(phone);
  if (!norm) return undefined;
  return convs.find((c) => normalizePhone(c.number) === norm);
}

/* ─────────── Automation matcher ─────────── */
export function matchAutomation(text: string, isFirstMessage: boolean, rules: WaAutomation[]): WaAutomation | null {
  for (const r of rules) {
    if (!r.enabled) continue;
    const t  = r.caseSensitive ? text     : text.toLowerCase();
    const p  = r.caseSensitive ? r.pattern : r.pattern.toLowerCase();
    if (r.trigger === 'first_message') {
      if (isFirstMessage) return r;
    } else if (r.trigger === 'exact') {
      if (t.trim() === p.trim()) return r;
    } else if (r.trigger === 'starts_with') {
      if (t.trim().startsWith(p.trim())) return r;
    } else if (r.trigger === 'contains') {
      if (t.includes(p)) return r;
    }
  }
  return null;
}

export const TRIGGER_LABELS: Record<AutomationTrigger, string> = {
  contains:        'Le message contient',
  starts_with:     'Le message commence par',
  exact:           'Le message est exactement',
  first_message:   'Premier message d\'un nouveau contact',
};

/* Author helpers */
const FOUNDERS: Record<string, { name: string; initials: string; color: string }> = {
  'sane@solaire.com':    { name: 'Sane',    initials: 'SA', color: '#C9A977' },
  'matheo@solaire.com':  { name: 'Mathéo',  initials: 'MA', color: '#60a5fa' },
  'clement@solaire.com': { name: 'Clément', initials: 'CL', color: '#34d399' },
  'hugo@solaire.com':    { name: 'Hugo',    initials: 'HU', color: '#f87171' },
};

export function authorOf(email?: string) {
  if (!email) return { name: 'Vous', initials: '··', color: '#9ca3b3' };
  return FOUNDERS[email] || { name: email.split('@')[0], initials: email.slice(0, 2).toUpperCase(), color: '#9ca3b3' };
}
