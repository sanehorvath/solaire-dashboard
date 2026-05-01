/* Async data layer.
   Reads/writes to Supabase via REST. localStorage fallback only if Supabase down.
*/

import type { Contact, Task, Appointment, Invoice, Objective } from './types';
import type { MailAccount } from './mail';
import {
  sbSelect, sbInsert, sbUpdate, sbDelete, isSupabaseReady,
} from './supabase';
import {
  loadClients as lsLoadClients,
  saveClients as lsSaveClients,
  loadSuppliers as lsLoadSuppliers,
  saveSuppliers as lsSaveSuppliers,
} from './data';

/* ════════════════════ CONTACTS ════════════════════ */
export async function fetchContacts(kind: 'client' | 'supplier'): Promise<Contact[]> {
  if (await isSupabaseReady()) {
    try {
      const rows = await sbSelect<any>('contacts', `kind=eq.${kind}&order=created_at.desc`);
      return rows.map(rowToContact);
    } catch (e) { console.warn('[db] fetchContacts fallback:', e); }
  }
  return kind === 'client' ? lsLoadClients() : lsLoadSuppliers();
}

export async function upsertContact(c: Contact, kind: 'client' | 'supplier'): Promise<Contact> {
  if (await isSupabaseReady()) {
    try {
      const row: any = {
        kind,
        societe: c.societe || '',
        prenom: c.prenom || '', nom: c.nom || '', poste: c.poste || '',
        email: c.email || '', tel: c.tel || '', pays: c.pays || '', langue: c.langue || '',
        statut: c.statut || 'À qualifier', priorite: c.priorite || 'Normale',
        categorie: c.categorie || null, notes: c.notes || '',
        updated_at: new Date().toISOString(),
      };
      const isUuid = !!c.id && c.id.length === 36 && c.id.includes('-');
      const result = isUuid
        ? await sbUpdate<any>('contacts', `id=eq.${c.id}`, row)
        : await sbInsert<any>('contacts', row);
      if (!result?.length) throw new Error('No row returned');
      return rowToContact(result[0]);
    } catch (e) { console.warn('[db] upsertContact fallback:', e); }
  }
  const list = kind === 'client' ? lsLoadClients() : lsLoadSuppliers();
  const id = c.id || (kind === 'client' ? 'c' : 's') + Date.now();
  const next: Contact = { ...c, id };
  const updated = c.id ? list.map((x) => (x.id === c.id ? next : x)) : [next, ...list];
  if (kind === 'client') lsSaveClients(updated); else lsSaveSuppliers(updated);
  return next;
}

export async function deleteContact(id: string, kind: 'client' | 'supplier'): Promise<void> {
  if (await isSupabaseReady()) {
    try { await sbDelete('contacts', `id=eq.${id}`); return; }
    catch (e) { console.warn('[db] deleteContact fallback:', e); }
  }
  const list = kind === 'client' ? lsLoadClients() : lsLoadSuppliers();
  const next = list.filter((x) => x.id !== id);
  if (kind === 'client') lsSaveClients(next); else lsSaveSuppliers(next);
}

function rowToContact(r: any): Contact {
  return {
    id: r.id,
    societe: r.societe || '',
    prenom: r.prenom || '', nom: r.nom || '', poste: r.poste || '',
    email: r.email || '', tel: r.tel || '', pays: r.pays || '', langue: r.langue || '',
    statut: r.statut || 'À qualifier', priorite: r.priorite || 'Normale',
    categorie: r.categorie || undefined, notes: r.notes || '',
  };
}

/* ════════════════════ TASKS ════════════════════ */
export async function fetchTasks(): Promise<Task[]> {
  if (await isSupabaseReady()) {
    try {
      const rows = await sbSelect<any>('tasks', `order=due.asc`);
      return rows.map(rowToTask);
    } catch (e) { console.warn('[db] fetchTasks fallback:', e); }
  }
  return [];
}

export async function upsertTask(t: Task): Promise<Task> {
  const row: any = {
    titre: t.titre,
    assignee: t.assignee || null,
    statut: t.statut || 'à faire',
    priorite: t.priorite || 'normale',
    due: t.due || null,
  };
  if (await isSupabaseReady()) {
    try {
      const isUuid = !!t.id && t.id.length === 36 && t.id.includes('-');
      const result = isUuid
        ? await sbUpdate<any>('tasks', `id=eq.${t.id}`, row)
        : await sbInsert<any>('tasks', row);
      if (!result?.length) throw new Error('No row');
      return rowToTask(result[0]);
    } catch (e) { console.warn('[db] upsertTask fallback:', e); }
  }
  return { ...t, id: t.id || 't' + Date.now() } as Task;
}

export async function deleteTask(id: string): Promise<void> {
  if (await isSupabaseReady()) {
    try { await sbDelete('tasks', `id=eq.${id}`); } catch (e) { console.warn(e); }
  }
}

/* ════════════════════ CANDIDATES ════════════════════ */
import type { Candidate } from './types';
import { loadCandidates as lsLoadCandidates, saveCandidates as lsSaveCandidates } from './data';

export async function fetchCandidates(): Promise<Candidate[]> {
  if (await isSupabaseReady()) {
    try {
      const rows = await sbSelect<any>('candidates', `order=created_at.desc`);
      return rows.map(rowToCandidate);
    } catch (e) { console.warn('[db] fetchCandidates fallback:', e); }
  }
  return lsLoadCandidates();
}

export async function upsertCandidate(c: Candidate): Promise<Candidate> {
  const row: any = {
    name: c.name,
    email: c.email,
    whatsapp: c.whatsapp || null,
    source: c.source || null,
    zones: c.zones && c.zones.length > 0 ? c.zones : null,
    reseau: c.reseau || null,
    dispo: c.dispo || null,
    commission: c.commission || null,
    message: c.message || null,
    cv_name: c.fileName || null,
    stage: c.stage,
  };
  if (await isSupabaseReady()) {
    try {
      const isExisting = isUuid(c.id);
      const result = isExisting
        ? await sbUpdate<any>('candidates', `id=eq.${c.id}`, row)
        : await sbInsert<any>('candidates', row);
      if (!result?.length) throw new Error('No row');
      return rowToCandidate(result[0]);
    } catch (e) { console.warn('[db] upsertCandidate fallback:', e); }
  }
  // localStorage fallback
  const list = lsLoadCandidates();
  const id = c.id || 'k' + Date.now();
  const next = { ...c, id };
  const updated = c.id ? list.map((x) => (x.id === c.id ? next : x)) : [next, ...list];
  lsSaveCandidates(updated);
  return next;
}

export async function deleteCandidate(id: string): Promise<void> {
  if (await isSupabaseReady()) {
    try { await sbDelete('candidates', `id=eq.${id}`); return; } catch (e) { console.warn(e); }
  }
  const list = lsLoadCandidates();
  lsSaveCandidates(list.filter((c) => c.id !== id));
}

function rowToCandidate(r: any): Candidate {
  return {
    id: r.id,
    name: r.name || '',
    email: r.email || '',
    whatsapp: r.whatsapp || '',
    source: r.source || '',
    zones: r.zones || [],
    reseau: r.reseau || '',
    dispo: r.dispo || '',
    commission: r.commission || '',
    message: r.message || '',
    fileName: r.cv_name || undefined,
    stage: r.stage || 'nouveau',
    createdAt: (r.created_at || '').slice(0, 10),
  };
}

function rowToTask(r: any): Task {
  return {
    id: r.id,
    titre: r.titre || '',
    assignee: r.assignee || '',
    statut: r.statut || 'à faire',
    priorite: r.priorite || 'normale',
    due: r.due || '',
  };
}

/* ════════════════════ APPOINTMENTS ════════════════════ */
export async function fetchAppointments(): Promise<Appointment[]> {
  if (await isSupabaseReady()) {
    try {
      const rows = await sbSelect<any>('appointments', `order=date.asc`);
      return rows.map(rowToAppointment);
    } catch (e) { console.warn('[db] fetchAppointments fallback:', e); }
  }
  return [];
}

export async function upsertAppointment(a: Appointment): Promise<Appointment> {
  const row: any = {
    titre: a.titre,
    date: a.date,
    heure: a.heure,
    lieu: a.lieu || '',
    assignee: a.assignee || null,
  };
  if (await isSupabaseReady()) {
    try {
      const isUuid = !!a.id && a.id.length === 36 && a.id.includes('-');
      const result = isUuid
        ? await sbUpdate<any>('appointments', `id=eq.${a.id}`, row)
        : await sbInsert<any>('appointments', row);
      if (!result?.length) throw new Error('No row');
      return rowToAppointment(result[0]);
    } catch (e) { console.warn('[db] upsertAppointment fallback:', e); }
  }
  return { ...a, id: a.id || 'a' + Date.now() };
}

export async function deleteAppointment(id: string): Promise<void> {
  if (await isSupabaseReady()) {
    try { await sbDelete('appointments', `id=eq.${id}`); } catch (e) { console.warn(e); }
  }
}

function rowToAppointment(r: any): Appointment {
  return {
    id: r.id,
    titre: r.titre || '',
    date: r.date || '',
    heure: r.heure || '',
    lieu: r.lieu || '',
    assignee: r.assignee || '',
  };
}

/* ════════════════════ INVOICES ════════════════════ */
export async function fetchInvoices(): Promise<Invoice[]> {
  if (await isSupabaseReady()) {
    try {
      const rows = await sbSelect<any>('invoices', `archived=eq.false&order=date.desc`);
      return rows.map(rowToInvoice);
    } catch (e) { console.warn('[db] fetchInvoices fallback:', e); }
  }
  return [];
}

export async function upsertInvoice(inv: Invoice): Promise<Invoice> {
  const row: any = {
    ref: inv.ref,
    supplier_id: isUuid(inv.sid) ? inv.sid : null,
    fournisseur: inv.fournisseur,
    poste: inv.poste,
    montant: inv.montant,
    date: inv.date,
    echeance: inv.echeance,
    statut: inv.statut,
    description: inv.description || '',
    archived: inv.archived || false,
    file_name: inv.fileName || null,
    file_size: inv.fileSize || null,
    updated_at: new Date().toISOString(),
  };
  if (await isSupabaseReady()) {
    try {
      const isExisting = isUuid(inv.id);
      const result = isExisting
        ? await sbUpdate<any>('invoices', `id=eq.${inv.id}`, row)
        : await sbInsert<any>('invoices', row);
      if (!result?.length) throw new Error('No row');
      return rowToInvoice(result[0]);
    } catch (e) { console.warn('[db] upsertInvoice fallback:', e); }
  }
  return { ...inv, id: inv.id || 'inv' + Date.now() };
}

export async function archiveInvoice(id: string): Promise<void> {
  if (await isSupabaseReady()) {
    try { await sbUpdate('invoices', `id=eq.${id}`, { archived: true }); } catch (e) { console.warn(e); }
  }
}

function rowToInvoice(r: any): Invoice {
  return {
    id: r.id,
    ref: r.ref || '',
    sid: r.supplier_id || '',
    fournisseur: r.fournisseur || '',
    pid: r.poste_id || '',
    poste: r.poste || '',
    montant: parseFloat(r.montant) || 0,
    date: r.date || '',
    echeance: r.echeance || '',
    statut: r.statut || 'en cours',
    description: r.description || '',
    archived: r.archived || false,
    fileName: r.file_name || undefined,
    fileSize: r.file_size ? Number(r.file_size) : undefined,
  };
}

/* ════════════════════ OBJECTIVES ════════════════════ */
export async function fetchObjectives(): Promise<Objective[]> {
  if (await isSupabaseReady()) {
    try {
      const rows = await sbSelect<any>('objectives', `order=tranche.asc`);
      return rows.map((r) => ({
        id: r.id, label: r.label || '', progress: r.progress || 0,
        tranche: r.tranche || '', owner: r.owner || '',
      }));
    } catch (e) { console.warn('[db] fetchObjectives fallback:', e); }
  }
  return [];
}

/* ════════════════════ MAIL ACCOUNTS ════════════════════ */
export async function fetchMailAccounts(): Promise<MailAccount[]> {
  if (await isSupabaseReady()) {
    try {
      const rows = await sbSelect<any>('mail_accounts', `order=created_at.asc`);
      return rows.map(rowToMailAccount);
    } catch (e) { console.warn('[db] fetchMailAccounts fallback:', e); }
  }
  return [];
}

export async function updateMailAccount(a: MailAccount, password?: string): Promise<MailAccount> {
  const row: any = {
    address: a.address,
    imap_host: a.imapHost, imap_port: a.imapPort, imap_ssl: a.imapSsl,
    smtp_host: a.smtpHost, smtp_port: a.smtpPort, smtp_ssl: a.smtpSsl,
    username: a.username,
    connected: a.connected,
    connected_at: a.connectedAt,
  };
  if (password) row.password_secret = password;
  if (await isSupabaseReady()) {
    try {
      const result = await sbUpdate<any>('mail_accounts', `id=eq.${a.id}`, row);
      if (!result?.length) throw new Error('No row');
      return rowToMailAccount(result[0]);
    } catch (e) { console.warn('[db] updateMailAccount fallback:', e); }
  }
  return a;
}

function rowToMailAccount(r: any): MailAccount {
  return {
    id: r.id,
    ownerEmail: r.owner_email || '',
    ownerName: r.owner_name || '',
    ownerInitials: r.owner_initials || '',
    ownerColor: r.owner_color || '#C9A977',
    address: r.address,
    imapHost: r.imap_host, imapPort: r.imap_port || 993, imapSsl: r.imap_ssl !== false,
    smtpHost: r.smtp_host, smtpPort: r.smtp_port || 465, smtpSsl: r.smtp_ssl !== false,
    username: r.username,
    connected: r.connected || false,
    connectedAt: r.connected_at || null,
  };
}

/* ─── helpers ─── */
function isUuid(s?: string): boolean {
  return !!s && s.length === 36 && s.includes('-');
}
