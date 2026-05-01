/* Mail data layer (mock for demo, ready to wire to IMAP/SMTP backend).
   Production integration will use IMAP for read + SMTP for send.
   All founders are admins and have access to ALL mailboxes (shared inbox).
*/

export type MailFolder = 'inbox' | 'sent' | 'archive';

/** A mailbox configuration (one per founder, owned by them but accessible to all admins). */
export interface MailAccount {
  id: string;
  ownerEmail: string;       // sane@solaire.com
  ownerName: string;
  ownerInitials: string;
  ownerColor: string;
  /** Display address (e.g. sane@solaire.com or contact@solaire.com if shared) */
  address: string;

  imapHost: string;
  imapPort: number;
  imapSsl: boolean;

  smtpHost: string;
  smtpPort: number;
  smtpSsl: boolean;

  username: string;
  /** Connection status — set after first successful auth */
  connected: boolean;
  connectedAt: string | null;
}

export interface Mail {
  id: string;
  accountId: string;
  threadId: string;
  folder: MailFolder;
  fromName: string;
  fromEmail: string;
  to: string[];
  subject: string;
  preview: string;
  body: string;
  receivedAt: string;
  read: boolean;
  starred: boolean;
  /** For sent/replied: which founder authored */
  authorEmail?: string;
  hasAttachments?: boolean;
}

const KEYS = {
  acc:  'solaire_mail_accounts_v2',
  list: 'solaire_mail_list_v2',
};

/* ─── Seed accounts ─────────────────────────────────
   Real Solaire Protection mailboxes (one.com hosting).
   Admin saisit le mot de passe à la première connexion — JAMAIS stocké en clair côté client.
   En production, les credentials seront chiffrés côté serveur.
*/
const ONE_COM = {
  imapHost: 'imap.one.com', imapPort: 993, imapSsl: true,
  smtpHost: 'send.one.com', smtpPort: 465, smtpSsl: true,
};

const SEED_ACCOUNTS: MailAccount[] = [
  {
    id: 'acc-sane',
    ownerEmail: 'sane@solaireprotection.com',
    ownerName: 'Sane',    ownerInitials: 'SA', ownerColor: '#C9A977',
    address: 'sane@solaireprotection.com',
    ...ONE_COM,
    username: 'sane@solaireprotection.com',
    connected: true, connectedAt: '2026-04-15',
  },
  {
    id: 'acc-matheo',
    ownerEmail: 'matheo@solaireprotection.com',
    ownerName: 'Mathéo', ownerInitials: 'MA', ownerColor: '#60a5fa',
    address: 'matheo@solaireprotection.com',
    ...ONE_COM,
    username: 'matheo@solaireprotection.com',
    connected: true, connectedAt: '2026-04-15',
  },
  {
    id: 'acc-clement',
    ownerEmail: 'clement@solaireprotection.com',
    ownerName: 'Clément', ownerInitials: 'CL', ownerColor: '#34d399',
    address: 'clement@solaireprotection.com',
    ...ONE_COM,
    username: 'clement@solaireprotection.com',
    connected: false, connectedAt: null,
  },
  {
    id: 'acc-hugo',
    ownerEmail: 'hugo@solaireprotection.com',
    ownerName: 'Hugo', ownerInitials: 'HU', ownerColor: '#f87171',
    address: 'hugo@solaireprotection.com',
    ...ONE_COM,
    username: 'hugo@solaireprotection.com',
    connected: false, connectedAt: null,
  },
  {
    id: 'acc-contact',
    ownerEmail: 'contact@solaireprotection.com',
    ownerName: 'Contact', ownerInitials: 'CO', ownerColor: '#fbbf24',
    address: 'contact@solaireprotection.com',
    ...ONE_COM,
    username: 'contact@solaireprotection.com',
    connected: false, connectedAt: null,
  },
  {
    id: 'acc-careers',
    ownerEmail: 'careers@solaireprotection.com',
    ownerName: 'Carrières', ownerInitials: 'CA', ownerColor: '#a78bfa',
    address: 'careers@solaireprotection.com',
    ...ONE_COM,
    username: 'careers@solaireprotection.com',
    connected: false, connectedAt: null,
  },
];

/* ─── Seed mails (split across accounts) ─────────── */
const SEED_MAILS: Mail[] = [
  {
    id: 'em1', accountId: 'acc-sane',
    threadId: 'th1', folder: 'inbox',
    fromName: 'Paul Ashburn',
    fromEmail: 'paul.a@hlbthailand.com',
    to: ['sane@solaire.com'],
    subject: 'Confirmation réunion BOI mardi 14h',
    preview: 'Bonjour, je vous confirme la réunion BOI mardi 5 mai à 14h dans nos bureaux...',
    body: `Bonjour,\n\nJe vous confirme la réunion BOI prévue mardi 5 mai à 14h dans nos bureaux à Sathorn.\n\nOrdre du jour :\n- Revue des documents constitutifs\n- Validation du dossier d'incentive BOI\n- Calendrier de soumission\n\nL'équipe est prête à recevoir Sane et Clément. Pourriez-vous m'envoyer la dernière version du business plan avant lundi 17h ?\n\nCordialement,\nPaul Ashburn\nPartner — HLB Thailand`,
    receivedAt: '2026-04-29T09:14:00', read: false, starred: true, hasAttachments: true,
  },
  {
    id: 'em2', accountId: 'acc-sane',
    threadId: 'th2', folder: 'inbox',
    fromName: 'Sittidej (B.T. Spaceship)',
    fromEmail: 'sittidej@btspaceship.co.th',
    to: ['sane@solaire.com'],
    subject: 'Devis ajusté Sun Water SPF50 — packaging premium',
    preview: 'Sane, voici le devis finalisé avec le packaging premium et la formulation revue...',
    body: `Sane,\n\nComme convenu, voici le devis ajusté pour la formulation Sun Water SPF50 avec le packaging premium :\n\n- Formulation : 9 500 USD (déjà payé)\n- Packaging premium : 4 200 USD additionnel\n- MOQ : 10 000 unités\n- Délai : 8 semaines à partir du PO\n\nDevis officiel en pièce jointe. Validez avant vendredi pour démarrer la production sur le créneau prévu.\n\nBest,\nSittidej`,
    receivedAt: '2026-04-28T16:42:00', read: false, starred: false, hasAttachments: true,
  },
  {
    id: 'em6', accountId: 'acc-sane',
    threadId: 'th2', folder: 'sent',
    fromName: 'Sane', fromEmail: 'sane@solaire.com',
    to: ['sittidej@btspaceship.co.th'],
    subject: 'Re: Devis ajusté Sun Water SPF50 — packaging premium',
    preview: 'Reçu, je regarde et reviens vers toi avant la fin de la semaine.',
    body: `Sittidej,\n\nReçu, je regarde le devis avec l'équipe et reviens vers toi avant la fin de la semaine.\n\nQuestion rapide : est-ce qu'il y a une flexibilité sur le MOQ pour la première commande ? On préférerait démarrer à 5 000 unités si possible.\n\nSane`,
    receivedAt: '2026-04-29T08:55:00', read: true, starred: false, authorEmail: 'sane@solaire.com',
  },
  {
    id: 'em3', accountId: 'acc-matheo',
    threadId: 'th3', folder: 'inbox',
    fromName: 'Meng Wang (TCN)',
    fromEmail: 'meng.wang@czg-tcn.com',
    to: ['matheo@solaire.com'],
    subject: 'Update prototype machine Helios — semaine 18',
    preview: 'Mathéo, prototype assemblé, on lance les tests cette semaine. Photos ci-jointes...',
    body: `Mathéo,\n\nLe prototype est assemblé. On lance la phase de tests cette semaine :\n\n- Test étanchéité (lundi-mardi)\n- Test pression buses (mercredi)\n- Test endurance 1000 cycles (jeudi-vendredi)\n\nPhotos de l'assemblage en pièce jointe. Vidéo des premières mistings dispo demain.\n\nMeng`,
    receivedAt: '2026-04-29T11:00:00', read: false, starred: true, hasAttachments: true,
  },
  {
    id: 'em4', accountId: 'acc-matheo',
    threadId: 'th4', folder: 'inbox',
    fromName: 'Renna A.', fromEmail: 'sales@aquatonale.ae',
    to: ['matheo@solaire.com'],
    subject: 'Quote SCL091025 — Sun Water SPF50 120ml',
    preview: 'Hi team, please find attached our updated quote for the Sun Water SPF50...',
    body: `Hi Solaire team,\n\nPlease find attached our updated quote SCL091025 for the Sun Water SPF50 120ml.\n\n- Unit price: 9.38 AED\n- MOQ: 1,250 units\n- Lead time: 6 weeks\n- INCOTERM: FOB Sharjah\n\nLet me know if you need any clarification. Quote valid until May 15.\n\nBest regards,\nRenna A.\nSales Manager — Aquatonale FZC`,
    receivedAt: '2026-04-26T08:00:00', read: true, starred: false, hasAttachments: true,
  },
  {
    id: 'em5', accountId: 'acc-clement',
    threadId: 'th5', folder: 'inbox',
    fromName: 'Wimontri Kaewprachum',
    fromEmail: 'porramutt@franklegaltax.com',
    to: ['clement@solaire.com'],
    subject: 'Documents BOI à signer avant lundi',
    preview: 'Clément, voici les 3 documents BOI à signer avant la réunion de lundi...',
    body: `Clément,\n\nVoici les 3 documents BOI à signer avant la réunion de lundi :\n\n1. Application form (BOI Form 1)\n2. Project description\n3. Power of Attorney\n\nVeuillez les signer électroniquement via DocuSign (lien envoyé séparément).\n\nMerci,\nWimontri`,
    receivedAt: '2026-04-28T15:30:00', read: false, starred: false, hasAttachments: true,
  },
  {
    id: 'em7', accountId: 'acc-clement',
    threadId: 'th6', folder: 'inbox',
    fromName: 'Hôtel Pouquet Paris',
    fromEmail: 'spa@hotel-pouquet.com',
    to: ['clement@solaire.com'],
    subject: 'Programme pilote Helios — confirmation Q2 2026',
    preview: 'Bonjour, le directeur a validé le déploiement Helios sur les deux sites pilotes...',
    body: `Bonjour Clément,\n\nBonne nouvelle : le directeur a validé le déploiement Helios sur les deux sites pilotes (Pouquet Paris + Pouquet Saint-Tropez) pour Q2 2026.\n\nProchaines étapes :\n1. Signature du contrat partenariat (semaine prochaine)\n2. Visite technique des sites (mi-mai)\n3. Installation prévue 1ère semaine de juin\n\nAu plaisir d'avancer ensemble.\n\nCamille Lefebvre\nDirectrice Spa — Hôtel Pouquet`,
    receivedAt: '2026-04-25T14:30:00', read: true, starred: true, hasAttachments: false,
  },
];

export function loadAccounts(): MailAccount[] {
  try { const raw = localStorage.getItem(KEYS.acc); if (raw) return JSON.parse(raw); } catch {}
  return SEED_ACCOUNTS;
}
export function saveAccounts(list: MailAccount[]) { localStorage.setItem(KEYS.acc, JSON.stringify(list)); }

export function loadMails(): Mail[] {
  try { const raw = localStorage.getItem(KEYS.list); if (raw) return JSON.parse(raw); } catch {}
  return SEED_MAILS;
}
export function saveMails(list: Mail[]) { localStorage.setItem(KEYS.list, JSON.stringify(list)); }

/** Total unread count across all accessible accounts */
export function totalUnread(mails: Mail[]): number {
  return mails.filter((m) => m.folder === 'inbox' && !m.read).length;
}
export function unreadByAccount(accountId: string, mails: Mail[]): number {
  return mails.filter((m) => m.accountId === accountId && m.folder === 'inbox' && !m.read).length;
}
